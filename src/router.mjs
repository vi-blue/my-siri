import { resolveConfig } from "./config.mjs";
import { rawStorage } from "./platform.mjs";
import { buildRequest, sendRequestParts } from "./request.mjs";
import { loadArgs, createLogger, SESSIONS_KEY, IMAGE_KEY_PREFIX } from "./settings.mjs";
import { headerOf } from "./host.mjs";
import {
  detectScene, parseNativeRequest, stripImages, sessionIdOf, newSessionId,
  lastUserText, deriveSummary, visionSummary, buildNativeTextBody,
  buildNativeComposeBody, buildNativeImageBody, splitCompose, toAnnotations,
  DEFAULT_COMPOSE_PROMPT, COMPOSE_FORMAT, DEFAULT_VISION_PROMPT,
  NATIVE_VISION_MODEL_ID, IMAGE_HOST, IMAGE_PATH, IMAGE_GONE,
} from "./native.mjs";

/**
 * 场景路由 + 放行/回退闸门。
 *
 * 返回 { action: "passthrough", reason } 表示原样交给千问；
 * 返回 { action: "respond", response: {status, headers, body} } 表示本地响应。
 *
 * 闸门规则：
 * - 请求格式看不懂 / 对应场景开关关闭 / 能力不支持 → 放行；
 * - 配置缺失 → 原生格式报错（让用户知道去哪填，不静默放行）；
 * - 上游出错或首字超时（流式输出开始前）→ 回退放行并通知；
 *   本实现上游为非流式整段返回，响应交出前都可回退；
 * - 已决定本地响应后出错 → 原生格式报错文本。
 */

const SSE_HEADERS = { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" };
const KEEP_MS = 60 * 60 * 1000;
const KEEP_SESSIONS = 6;
const IMAGE_INTENT = /(画|生成|做|来).{0,16}(图|图片|壁纸|头像|插画|海报)|改图|修图|draw|generate (an? )?image|create (an? )?image/i;

function readSessions(storage) {
  try {
    const raw = storage.get(SESSIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function recallSession(storage, id, now = Date.now()) {
  const entry = readSessions(storage)[id];
  return Array.isArray(entry?.messages) && now - entry.t < KEEP_MS ? entry.messages : [];
}

export function rememberSession(storage, id, messages, now = Date.now()) {
  try {
    const sessions = readSessions(storage);
    const kept = Object.entries(sessions)
      .filter(([key, entry]) => key !== id && now - entry?.t < KEEP_MS && Array.isArray(entry.messages))
      .slice(-(KEEP_SESSIONS - 1));
    kept.push([id, { t: now, messages: messages.slice(-24) }]);
    storage.set(SESSIONS_KEY, JSON.stringify(Object.fromEntries(kept)));
    return true;
  } catch {
    return false;
  }
}

function hashText(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** 把生成的图片存本地，返回 Siri 能打开的本地图片 URL。 */
export function publishImage(storage, image) {
  const ext = image.mimeType?.includes("jpeg") ? "jpg" : image.mimeType?.includes("webp") ? "webp" : "png";
  const name = hashText(image.data.slice(0, 4096) + image.data.length);
  storage.set(IMAGE_KEY_PREFIX + name, JSON.stringify(image));
  return { url: `https://${IMAGE_HOST}${IMAGE_PATH}${name}.${ext}`, width: 1024, height: 1024 };
}

export function readPublishedImage(storage, url) {
  const name = /\/([0-9a-f]+)\.(?:png|jpg|webp)(?:\?|$)/i.exec(String(url ?? ""))?.[1];
  if (!name) return null;
  try {
    const raw = storage.get(IMAGE_KEY_PREFIX + name);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function toModelMessages(messages, { vision }) {
  const source = vision ? messages : stripImages(messages);
  return source.map(message => {
    const images = message.parts.filter(part => part.type === "image")
      .map(part => ({ mimeType: part.mime, data: part.data }));
    const text = message.parts.filter(part => part.type === "text").map(part => part.text).join("\n");
    return { role: message.role, content: text, images };
  });
}

export async function handleNativeRequest(request, deps = {}) {
  const storage = deps.storage ?? rawStorage();
  const args = deps.args ?? loadArgs({ argument: deps.argument, storage });
  const log = deps.log ?? createLogger(args.LogLevel);
  const notifyFn = deps.notify ?? (() => {});
  const now = deps.now ?? Date.now;

  let body;
  try {
    body = typeof request?.body === "string" ? JSON.parse(request.body) : request?.body;
  } catch {
    body = null;
  }
  if (!body || typeof body !== "object") {
    log.warn("请求体不是预期格式，原样放行");
    return { action: "passthrough", reason: "unrecognized" };
  }

  const { scene, contentKey } = detectScene(body, headerOf(request.headers, "user-agent"));
  const asked = parseNativeRequest(body, { clean: scene === "chat" });
  if (!asked.length) return { action: "passthrough", reason: "empty" };

  const config = resolveConfig(args);
  const toggles = config.ok ? config.toggles : {
    enableChat: args.EnableChat !== "0",
    enableCompose: args.EnableCompose !== "0",
    enableVision: args.EnableVision !== "0",
    enableImage: args.EnableImage !== "0",
  };
  const toggleOf = { chat: toggles.enableChat, compose: toggles.enableCompose, vision: toggles.enableVision };
  if (toggleOf[scene] === false) {
    log.info(`${scene} 已关闭，原样放行`);
    return { action: "passthrough", reason: "disabled", scene };
  }

  const incomingId = sessionIdOf(request.url);
  const session = incomingId ? { id: incomingId, resumed: true } : { id: newSessionId(), resumed: false };
  const before = incomingId && !asked.some(message => message.role === "assistant")
    ? recallSession(storage, incomingId, now())
    : [];
  const messages = [...before, ...asked];
  const continueUrl = "https://m.qianwen.com/";
  const respond = responseBody => ({
    action: "respond",
    scene,
    response: { status: 200, headers: SSE_HEADERS, body: responseBody },
  });
  const errorBody = text => scene === "compose"
    ? buildNativeComposeBody({ text, refinements: ["", "", ""], contentKey, continueUrl, session })
    : buildNativeTextBody({
        text, continueUrl, session,
        summary: scene === "vision" ? "视觉智能" : deriveSummary(messages),
        model: scene === "vision" ? NATIVE_VISION_MODEL_ID : undefined,
      });

  if (!config.ok) {
    return respond(errorBody(`还没配置好\n原因：${config.error}\n处理：${config.fixHint}`));
  }

  const hasImage = messages.at(-1)?.parts.some(part => part.type === "image");
  const userText = lastUserText(messages);
  const wantsImage = scene === "chat" && toggles.enableImage && IMAGE_INTENT.test(userText);
  if (wantsImage && !config.capabilities.imageGen) {
    return respond(errorBody(`当前模型不能画图\n服务商：${config.provider} · ${config.model}\n画图需要 Gemini 等支持图片生成的模型，或在设置面板关掉「画图」交给千问。`));
  }
  if ((scene === "vision" || hasImage) && !config.capabilities.vision && scene === "vision") {
    return respond(errorBody(`当前模型不能识图\n服务商：${config.provider} · ${config.model}\n视觉智能需要能识图的模型，或在设置面板关掉「视觉智能」交给千问。`));
  }

  const modelMessages = toModelMessages(messages, { vision: config.capabilities.vision });
  const history = modelMessages.slice(0, -1).map(({ role, content }) => ({ role, content }));
  const last = modelMessages.at(-1);
  const system = scene === "compose"
    ? `${config.composePrompt ?? DEFAULT_COMPOSE_PROMPT}\n\n${COMPOSE_FORMAT}`
    : scene === "vision"
      ? (config.visionPrompt ?? DEFAULT_VISION_PROMPT)
      : config.system;

  let result;
  try {
    const upstream = buildRequest(config, last.content || "请看这张图片。", history, {
      system,
      images: last.images,
      imageOutput: wantsImage,
      webSearch: config.webSearch && config.capabilities.webSearch,
    });
    result = await sendRequestParts(upstream, deps.fetchImpl, { maxRetries: deps.maxRetries ?? 0 });
  } catch (error) {
    // 流式输出开始前出错：回退原生并通知，避免 Siri 直接报错。
    log.warn("上游失败，回退千问", error?.message ?? String(error));
    notifyFn("my-siri", "模型请求失败，已交给千问", String(error?.message ?? error).slice(0, 80));
    if (deps.fallback === false) return respond(errorBody(`请求失败\n原因：${error?.message ?? error}`));
    return { action: "passthrough", reason: "upstream-error", scene, error };
  }

  const remember = replyText => {
    const talk = config.capabilities.vision ? messages : stripImages(messages, IMAGE_GONE);
    rememberSession(storage, session.id, [...talk, { role: "assistant", parts: [{ type: "text", text: replyText }] }], now());
  };

  if (wantsImage && result.images.length) {
    const published = publishImage(storage, result.images[0]);
    const caption = result.text.trim() || `已按「${userText}」生成图片。`;
    remember(caption);
    return respond(buildNativeImageBody({
      ...published, prompt: userText, caption,
      summary: deriveSummary(messages), continueUrl, session,
    }));
  }

  const text = result.text.trim();
  if (!text) return respond(errorBody("模型没有返回内容，请换个问法再试。"));

  if (scene === "compose") {
    const { body: composed, refinements } = splitCompose(text);
    if (!composed) return respond(errorBody("模型没有返回内容，请换个问法再试。"));
    remember(composed);
    return respond(buildNativeComposeBody({ text: composed, refinements, contentKey, continueUrl, session }));
  }

  remember(text);
  return respond(buildNativeTextBody({
    text,
    continueUrl,
    session,
    summary: scene === "vision" ? visionSummary(text) : deriveSummary(messages),
    model: scene === "vision" ? NATIVE_VISION_MODEL_ID : undefined,
    annotations: toAnnotations(result.sources),
  }));
}
