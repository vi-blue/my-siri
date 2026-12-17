/**
* Siri 原生（千问）协议编解码层。
*
* 协议事实依据参考项目 SirilLM/siri-llm（MIT）公开源码与测试样本中记录的
* 2026-11-05 真实抓包结构，本文件为独立实现，未复制其代码。
*
* 入口：POST https://prod-yabuli.qianwen.com/v1/sessions[/<会话号>]/responses
* 请求体 input: [{type:"message", message:{role, content:[{type:"text",text} |
* {type:"image_url", image_url:{url:"data:image/jpeg;base64,..."}}]}}]
* 场景区分：User-Agent 前缀（Siri / WritingTools / VisualIntelligence），
* 或 configuration.response_configuration_group_id（siri.* / compose_* /
* siri.visualIntelligence*），或 response_format.json_schema.content_property
* （Siri 为 "content"，写作工具为 "body"）。
* 响应：SSE 事件流，事件名形如 session.response.choices[].items[].added，
* 每帧 data 为 {"<事件名>": 载荷, "type": "<事件名>"} 双重包装；
* 正文以 JSON 文本片段经...text.value.delta 事件流出，拼起来是
* {"content":"…","suggestions":["","",""],"summary":"…"}（写作工具为
* {"body":"…","refinements":[…]}）。
*/

export const SIRI_HOST = "prod-yabuli.qianwen.com";
export const OAUTH_HOST = "oauth2-open.qianwen.com";
export const IMAGE_HOST = "yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com";
export const IMAGE_PATH = "/yabuli/image-generation/prod/final/my-siri/";
export const ENTRY_PATH = "/gateway/oauth/banned";
export const PANEL_PATH = "/my-siri/";
export const MITM_HOSTS = [SIRI_HOST, OAUTH_HOST, IMAGE_HOST];

const esc = text => text.replaceAll(".", String.raw`\.`).replaceAll("/", String.raw`\/`);
export const PATTERNS = {
request: String.raw`^https:\/\/${esc(SIRI_HOST)}\/v1\/sessions\/(?:[\w-]+\/)?responses(?:\?.*)?$`,
account: String.raw`^https:\/\/${esc(OAUTH_HOST)}\/gateway\/oauth2\/me(?:\?.*)?$`,
web: String.raw`^https:\/\/${esc(OAUTH_HOST)}(?:${esc(ENTRY_PATH)}(?:\?.*)?|${esc(PANEL_PATH)}.*)$`,
image: String.raw`^https:\/\/${esc(IMAGE_HOST)}${esc(IMAGE_PATH)}[0-9a-f]+\.(?:png|jpg|webp)(?:\?.*)?$`,
};

export const NATIVE_MODEL_ID = "qwenapp-apple-tqa";
export const NATIVE_IMAGE_MODEL_ID = "zaodian";
export const NATIVE_VISION_MODEL_ID = "qwenapp-apple-vqa-siri";
export const IMAGE_NOTICE = "[图片：当前模型不支持识图，看不到图片内容]";
export const IMAGE_GONE = "[图片：之前发送过一张图片，现在没有保留]";

/** 判断场景：chat（Siri 对话）/ compose（写作工具）/ vision（视觉智能）。 */
export function detectScene(body, userAgent = "") {
const agent = String(userAgent?? "").trim();
const group = String(body?.configuration?.response_configuration_group_id?? "");
const key = body?.response_format?.json_schema?.content_property;
let scene = "chat";
if (/^VisualIntelligence\b/i.test(agent) || /visualintelligence/i.test(group)) scene = "vision";
else if (/^WritingTools\b/i.test(agent) || /^compose/i.test(group)
|| (typeof key === "string" && key!== "" && key!== "content")) scene = "compose";
const contentKey = typeof key === "string" && key? key: scene === "compose"? "body": "content";
return { scene, contentKey};
}

/** 去掉语音转写开头的「嘿 Siri」「问千问」等唤起说法，只处理开头。 */
export function cleanSpeech(text) {
const original = String(text?? "");
let value = original.replace(/^\s*(?:嘿|hey|hi)\s*siri[,，、\s]*/i, "");
value = value.replace(
/^(?:(?:帮我|帮忙|麻烦|请|替我|给我|你)?(?:去|来)?(?:问问|问一下|问下|问|请教|询问|告诉|让|叫|请|用|找|跟|对)\s*(?:通义千问|千问|Qwen)(?:大模型)?(?:一下|下|吧|呀|啊)?[,，、:：\s]*(?:帮我|给我|替我|来|去)?\s*|(?:通义千问|千问|Qwen)(?:大模型)?(?:[,，、:：]\s*|(?:帮我|帮忙|给我|替我)\s*[,，、:：]?\s*))/i,
"",
);
return value.trim() || original.trim();
}

/** 客户端带回的旧回答若是我们返回过的 JSON，还原成正文，避免模型续写出 JSON。 */
function unwrapReply(text) {
if (!text.trimStart().startsWith("{")) return text;
try {
const json = JSON.parse(text);
const ours = typeof json?.body === "string"
? Array.isArray(json.refinements)
: typeof json?.content === "string" && (Array.isArray(json.suggestions) || typeof json.summary === "string");
return ours? (json.body?? json.content): text;
} catch {
return text;
}
}

function parseDataUrl(url) {
const match = /^data:([^;,]+);base64,([\s\S]*)$/.exec(url);
return match? { type: "image", mime: match[1], data: match[2]}: null;
}

/**
* 解析原生请求体为内部消息：[{role, parts:[{type:"text",text}|{type:"image",mime,data}]}]
* 无法识别时返回空数组。
*/
export function parseNativeRequest(body, { clean = true} = {}) {
const messages = [];
for (const item of Array.isArray(body?.input)? body.input: []) {
if (item?.type!== "message" ||!item.message) continue;
const { role, content} = item.message;
const parts = [];
for (const part of typeof content === "string"? [{ text: content}]: Array.isArray(content)? content: []) {
if (part?.type === "image_url" && typeof part.image_url?.url === "string") {
const image = parseDataUrl(part.image_url.url);
if (image) parts.push(image);
} else if (typeof part?.text === "string" && part.text.trim()) {
const value = role === "assistant"? unwrapReply(part.text): clean? cleanSpeech(part.text): part.text;
if (value.trim()) parts.push({ type: "text", text: value});
}
}
if (parts.length) messages.push({ role: role === "assistant"? "assistant": "user", parts});
}
return messages;
}

export function stripImages(messages, notice = IMAGE_NOTICE) {
return messages.map(message => ({
...message,
parts: message.parts.map(part => (part.type === "image"? { type: "text", text: notice}: part)),
}));
}

export function sessionIdOf(url) {
return /\/v1\/sessions\/([^/?#]+)\/responses(?:[?#]|$)/.exec(String(url?? ""))?.[1]?? "";
}

export function lastUserText(messages) {
const last = [...messages].reverse().find(message => message.role === "user");
const spoken = last?.parts.find(part => part.type === "text" &&!part.text.startsWith("[图片："))?.text?? "";
return cleanSpeech(spoken).split("\n")[0].trim();
}

export function deriveSummary(messages) {
return Array.from(lastUserText(messages)).slice(0, 20).join("") || "对话";
}

export function visionSummary(text) {
const line = String(text?? "").split("\n")
.map(item => item.replace(/[*#>`_~-]+/g, "").trim()).find(Boolean)?? "";
const first = line.split(/[。！？；.!?]/)[0].trim();
return Array.from(first).slice(0, 20).join("") || "视觉智能";
}

function randomHex(length) {
let out = "";
while (out.length < length) out += Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, "0");
return out.slice(0, length);
}

function randomUUID() {
return `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-${(8 + Math.floor(Math.random() * 4)).toString(16)}${randomHex(3)}-${randomHex(12)}`;
}

export const newSessionId = (uuid = randomUUID) => `sess_${uuid()}`;

const EVENTS = {
sessionCreated: "session.created",
responseCreated: "session.response.created",
choiceAdded: "session.response.choices[].added",
itemAdded: "session.response.choices[].items[].added",
contentAdded: "session.response.choices[].items[].message.content[].added",
delta: "session.response.choices[].items[].message.content[].text.value.delta",
valueDone: "session.response.choices[].items[].message.content[].text.value.done",
annotationAdded: "session.response.choices[].items[].message.content[].text.annotations[].added",
contentDone: "session.response.choices[].items[].message.content[].done",
itemDone: "session.response.choices[].items[].done",
choiceCompleted: "session.response.choices[].completed",
choiceDone: "session.response.choices[].done",
responseDone: "session.response.done",
imageInProgress: "session.response.choices[].items[].image_generator_call.in_progress",
imagePrompt: "session.response.choices[].items[].image_generator_call.prompt.done",
imageGenerating: "session.response.choices[].items[].image_generator_call.generating",
imageAdded: "session.response.choices[].items[].image_generator_call.images[].added",
imageCompleted: "session.response.choices[].items[].image_generator_call.completed",
};

const frame = (name, payload) => `event: ${name}\ndata: ${JSON.stringify({ [name]: payload, type: name})}\n\n`;
const textContent = (value, annotations = []) => ({ text: { annotations, value}, type: "text"});
const messageItem = content => ({ type: "message", message: { role: "assistant", content}});
const escapeInner = text => JSON.stringify(text).slice(1, -1);

function splitText(text, size) {
const chars = Array.from(text);
const chunks = [];
for (let i = 0; i < chars.length; i += size) chunks.push(chars.slice(i, i + size).join(""));
return chunks;
}

function envelope({ continueUrl, now, uuid, session}) {
const sessionId = session?.id?? newSessionId(uuid);
const responseId = `resp_${uuid().replaceAll("-", "")}`;
const choiceId = `choice_${uuid()}`;
const createdAt = now();
return {
opening() {
const created = session?.resumed? "": frame(EVENTS.sessionCreated, {
expires_at: createdAt + 600,
expires_after: { seconds: 600, anchor: "last_active_at"},
last_active_at: createdAt,
created_at: createdAt,
id: sessionId,
object: "session",
});
return created
+ frame(EVENTS.responseCreated, { notices: [], session_id: sessionId, created_at: createdAt, model: NATIVE_MODEL_ID, id: responseId, choices: [], object: "session.response"})
+ frame(EVENTS.choiceAdded, { index: 0, choice: { output: [], id: choiceId, continue_url: continueUrl, status: "incomplete"}});
},
closing(output, model) {
const completed = { output, moderation: [], id: choiceId, continue_url: continueUrl, status: "completed"};
return frame(EVENTS.choiceCompleted, { index: 0, choice: completed})
+ frame(EVENTS.choiceDone, { index: 0, choice: completed})
+ frame(EVENTS.responseDone, { notices: [], session_id: sessionId, created_at: now(), model, id: responseId, choices: [completed], object: "session.response"});
},
};
}

/** 来源引用 → 原生 annotations（字段形状依据参考实现记录的真实格式）。 */
export function toAnnotations(sources = []) {
  const seen = new Set();
  const out = [];
  for (const source of sources) {
    const url = typeof source?.url === "string" ? source.url.trim() : "";
    if (!/^https?:\/\/\S+$/i.test(url) || seen.has(url) || out.length >= 20) continue;
    seen.add(url);
    out.push({
      type: "url_citation",
      url_citation: { index: out.length, title: source.title ?? url, url },
    });
  }
  return out;
}

/**
* 生成文字回答的完整 SSE 响应体。
* annotations 为联网来源引用数组；model 为结束事件的 model 字段。
*/
export function buildNativeTextBody({
text: answer,
continueUrl = "https://m.qianwen.com/",
summary = "对话",
contentKey = "content",
rest,
model = NATIVE_MODEL_ID,
session,
annotations = [],
chunkSize = 40,
now = () => Math.floor(Date.now() / 1000),
uuid = randomUUID,
}) {
const shell = envelope({ continueUrl, now, uuid, session});
const members = rest?? `, "suggestions":["", "", ""], "summary": ${JSON.stringify(summary)}`;
const json = `{${JSON.stringify(contentKey)}:${JSON.stringify(answer)}${members}}`;
const cites = Array.isArray(annotations)? annotations: [];
let out = shell.opening()
+ frame(EVENTS.itemAdded, { choice_index: 0, item: messageItem([]), index: 0})
+ frame(EVENTS.contentAdded, { item_index: 0, choice_index: 0, index: 0, content: textContent("")});
for (const chunk of splitText(json, chunkSize)) {
out += frame(EVENTS.delta, { item_index: 0, choice_index: 0, content_index: 0, delta: chunk});
}
out += frame(EVENTS.valueDone, { item_index: 0, choice_index: 0, content_index: 0, value: json});
cites.forEach((annotation, index) => {
out += frame(EVENTS.annotationAdded, { annotation, item_index: 0, choice_index: 0, content_index: 0, index});
});
const content = textContent(json, cites);
const message = messageItem([content]);
out += frame(EVENTS.contentDone, { item_index: 0, choice_index: 0, index: 0, content})
+ frame(EVENTS.itemDone, { choice_index: 0, item: message, index: 0})
+ shell.closing([message], model);
return out;
}

export const DEFAULT_REFINEMENTS = ["改成更简短的版本", "换成更正式的语气", "换成更口语化的语气"];
export const BLANK_REFINEMENTS = ["", "", ""];

/** 写作工具响应体：{"body":"正文","refinements":[三条建议]}。 */
export function buildNativeComposeBody({ text, refinements = BLANK_REFINEMENTS, contentKey = "body",...rest}) {
const members = `, "refinements":[${refinements.map(item => JSON.stringify(item)).join(", ")}]`;
return buildNativeTextBody({ text, contentKey, rest: members,...rest});
}

/** 把模型按约定格式（正文 + 单独一行 @@@ + 三条建议）的回答拆开。 */
export function splitCompose(raw) {
const lines = String(raw?? "").trim().split(/\r?\n/);
const divider = /^[\s*_`>-]*@{3,}[\s*_`-]*$/;
const at = lines.findLastIndex(line => divider.test(line));
if (at < 0) return { body: lines.join("\n").trim(), refinements: [...DEFAULT_REFINEMENTS]};
const clean = line => Array.from(line.trim()
.replace(/^[-*>•·–—「“"'\s]+/, "")
.replace(/[」”"'\s]+$/, "")
.replace(/^\d{1,2}\s*[.)、）．]\s*/, "")
.trim()).slice(0, 30).join("");
const refinements = [...new Set(lines.slice(at + 1).map(clean).filter(Boolean))].slice(0, 3);
for (const fallback of DEFAULT_REFINEMENTS) {
if (refinements.length < 3 &&!refinements.includes(fallback)) refinements.push(fallback);
}
return { body: lines.slice(0, at).join("\n").trim(), refinements};
}

export const COMPOSE_FORMAT = [
"回答的格式：先写正文；正文写完后，另起一行只写 @@@，再写 3 行，每行一条后续修改建议。",
"修改建议是用户可能想接着提的要求，比如「改成更简短的版本」「换成更正式的语气」「改成要点列表」。每条不超过 15 个字，不要编号，和正文用同一种语言。",
"除了正文、@@@ 和这 3 行建议，不要写别的内容。",
].join("\n");

export const DEFAULT_COMPOSE_PROMPT = [
"你是写作助手，帮用户写文字、改文字。用户会说想写什么，或者给出一段文字并说明怎么改。",
"直接给出完整的成品，不要寒暄，不要解释你做了什么，不要在前后加说明。",
"用户用什么语言提要求，就用什么语言写；用户指定了语言的除外。",
"信息不够时按常理补全；确实要用户自己填的地方，用标出来，不要反问。",
"用户要求修改之前写的内容时，输出修改后的完整全文，不要只给改动的部分。",
"用纯文本写，不要使用 Markdown 的标题和加粗，需要列表时用数字或短横线开头，除非用户明确要求；不要使用 emoji。",
].join("\n");

export const DEFAULT_VISION_PROMPT = [
"你是 iPhone 视觉智能背后的助手。用户用相机对着某样东西拍了一张照片，通常不会再说话。",
"先说明图里主要是什么；认得出具体的物品、商品、地点、动植物、作品，就给出名称，再补几条有用的信息，比如特点、用途、大概价格、注意事项。",
"图里有文字就读出来；是外文的，附上中文翻译。是菜单、说明书、路牌这类，说明它在讲什么。",
"用户接着提问时，针对照片和前面的对话回答，不要把整张图再说一遍。",
"回答简洁，分成短段落。不要寒暄，不要说「根据图片」「从图中可以看出」这类套话，不要使用 emoji。",
"看不清或无法确定时如实说明，不要编造。",
].join("\n");

/** 生成画图响应体：image_generator_call item + 带图和说明文字的 assistant 消息。 */
export function buildNativeImageBody({
url,
width = 1024,
height = 1024,
prompt = "",
caption = "",
summary = "画图",
continueUrl = "https://m.qianwen.com/",
session,
now = () => Math.floor(Date.now() / 1000),
uuid = randomUUID,
}) {
const shell = envelope({ continueUrl, now, uuid, session});
const call = (status, fields) => ({ type: "image_generator_call", image_generator_call: {...fields, status}});
const finished = call("completed", { tool_name: "image_generator", images: [{ url}], prompt});
const image = { type: "image_generator_image", image_generator_image: { width, prompt, url, height}};
const json = JSON.stringify({ content: caption, suggestions: ["", "", ""], summary});
const message = messageItem([image, textContent(json)]);
return shell.opening()
+ frame(EVENTS.itemAdded, { choice_index: 0, item: call("completed", { images: [], prompt: ""}), index: 0})
+ frame(EVENTS.imageInProgress, { item_index: 0, choice_index: 0, item: call("in_progress", { images: [], prompt: ""})})
+ frame(EVENTS.imagePrompt, { item_index: 0, choice_index: 0, prompt})
+ frame(EVENTS.imageGenerating, { item_index: 0, choice_index: 0, item: call("generating", { images: [], prompt})})
+ frame(EVENTS.imageAdded, { item_index: 0, image: { url}, choice_index: 0, index: 0})
+ frame(EVENTS.imageCompleted, { item_index: 0, choice_index: 0, item: finished})
+ frame(EVENTS.itemDone, { choice_index: 0, item: finished, index: 0})
+ frame(EVENTS.itemAdded, { choice_index: 0, item: messageItem([]), index: 1})
+ frame(EVENTS.contentAdded, { item_index: 1, choice_index: 0, index: 0, content: image})
+ frame(EVENTS.contentDone, { item_index: 1, choice_index: 0, index: 0, content: image})
+ frame(EVENTS.contentAdded, { item_index: 1, choice_index: 0, index: 1, content: textContent("")})
+ frame(EVENTS.delta, { item_index: 1, choice_index: 0, content_index: 1, delta: json})
+ frame(EVENTS.valueDone, { item_index: 1, choice_index: 0, content_index: 1, value: json})
+ frame(EVENTS.contentDone, { item_index: 1, choice_index: 0, index: 1, content: textContent(json)})
+ frame(EVENTS.itemDone, { choice_index: 0, item: message, index: 1})
+ shell.closing([finished, message], NATIVE_IMAGE_MODEL_ID);
}

export { escapeInner, splitText};
