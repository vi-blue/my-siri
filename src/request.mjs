import { providerEndpoint, requestHeaders, serviceError, UpstreamError } from "./llm-shared.mjs";
import { FORMATS, TIMEOUT } from "./config.mjs";
import { nativeRequest } from "./platform.mjs";

export { UpstreamError };

export function failureText(error) {
  return typeof error === "string" ? error : error?.message ?? error?.error ?? String(error);
}

function normalizeMessages(messages) {
  const list = Array.isArray(messages) ? messages : [];
  return list.map(message => {
    if (typeof message === "string") return { role: "user", content: message };
    if (message && typeof message === "object" && typeof message.content === "string") return message;
    throw new Error("历史消息必须是字符串，或 { role, content } 对象。");
  });
}

/**
 * 组装标准 LLM 请求：method、url、headers、body。
 * 当前最小契约对齐 OpenAI Chat Completions：/chat/completions + Bearer 头。
 */
export function buildRequest(config, userInput, history = [], options = {}) {
  if (!config?.ok) throw new Error("配置不可用，先 resolveConfig 得到有效配置。");
  const messages = [...normalizeMessages(history), { role: "user", content: String(userInput) }];
  const system = options.system ?? config.system;
  const provider = config.provider ?? "relay";
  if (provider !== "relay" && !FORMATS.includes(provider)) throw new Error("不支持的服务商：" + provider);
  const format = config.format ?? (provider === "relay" ? "openai" : provider);
  if (!FORMATS.includes(format)) throw new Error("不支持的接口协议：" + format);
  const body = { model: config.model, stream: false };
  if (format === "responses") {
    body.instructions = system;
    body.input = messages;
    if (config.maxTokens) body.max_output_tokens = config.maxTokens;
  } else if (format === "anthropic") {
    body.system = [system, ...messages.filter(m => m.role === "system").map(m => m.content)].filter(Boolean).join("\n\n");
    body.messages = messages.filter(m => m.role !== "system");
    body.max_tokens = config.maxTokens || 1024;
  } else {
    body.messages = [{ role: "system", content: system }, ...messages];
    if (config.maxTokens) body.max_tokens = config.maxTokens;
  }
  if (options.tools) body.tools = options.tools;

  const headers = requestHeaders(config, {
    "Content-Type": "application/json",
    Accept: "application/json",
  });

  return {
    method: "POST",
    url: providerEndpoint(config, format),
    headers,
    body: JSON.stringify(body),
    timeout: config.timeout,
  };
}

function responseContentType(headers) {
  if (typeof headers?.get === "function") return headers.get("content-type") ?? "";
  const key = Object.keys(headers ?? {}).find(name => name.toLowerCase() === "content-type");
  return key === undefined ? "" : headers[key];
}

export function parseResponse({ status, statusCode, body, bodyText, headers, contentType = responseContentType(headers) } = {}) {
  status = Number(status ?? statusCode);
  if (!Number.isInteger(status) || status < 100 || status > 599) {
    throw new UpstreamError("上游返回了无效的 HTTP 状态码。", undefined, { category: "invalid_response" });
  }
  body = body ?? bodyText ?? "";
  const failed = status < 200 || status >= 300;
  let json = body;
  if (typeof body === "string") {
    if (!failed && !body.trim()) {
      throw new UpstreamError(`上游返回 ${status}，但内容是空的${contentType ? `（Content-Type: ${contentType}）` : ""}。`, status, { category: "invalid_response" });
    }
    try {
      json = JSON.parse(body);
    } catch (cause) {
      if (failed) throw serviceError(status, body);
      throw new UpstreamError("上游返回的不是 JSON，请检查接口地址。", status, { category: "invalid_response", cause });
    }
  }
  if (failed || json?.error || json?.type === "error" || json?.status === "failed") throw serviceError(status, json);
  const choice = json?.choices?.[0];
  for (const value of [choice?.message?.content, choice?.delta?.content]) {
    if (typeof value === "string" && value.trim()) return value;
  }
  if (typeof json?.output_text === "string" && json.output_text.trim()) return json.output_text;
  const blocks = Array.isArray(json?.output)
    ? json.output.filter(item => !item?.type || item.type === "message").flatMap(item => Array.isArray(item?.content) ? item.content : [])
    : json?.content;
  if (Array.isArray(blocks)) {
    const text = blocks.filter(block => ["text", "output_text"].includes(block?.type) && typeof block.text === "string")
      .map(block => block.text).join("");
    if (text.trim()) return text;
  }
  throw new UpstreamError("上游返回里没有可读取的回复文本，请检查接口格式。", status, { category: "invalid_response" });
}

function transportError(cause) {
  if (cause instanceof UpstreamError && (cause.category !== "upstream" || !cause.status)) return cause;
  const reason = failureText(cause);
  const code = cause?.code ?? cause?.cause?.code;
  const status = Number(cause?.status ?? cause?.statusCode);
  if (Number.isInteger(status) && status >= 400 && status <= 599) {
    const error = serviceError(status, cause);
    error.cause = cause;
    return error;
  }
  if (cause instanceof UpstreamError) return cause;
  if (cause?.name === "TimeoutError" || /timeout|timed?\s*out|超时/i.test([code, reason].join(" "))) {
    return new UpstreamError("请求超时，请稍后再试。", undefined, { category: "timeout", code, cause });
  }
  if (cause?.name === "AbortError") {
    return new UpstreamError("请求已取消。", undefined, { category: "cancelled", code, cause });
  }
  const unavailable = code === "TRANSPORT_UNAVAILABLE";
  const network = /network|connection|disconnect|socket|failed to fetch|fetch failed|load failed|offline|internet|dns|econn|enet|ehost|enotfound|eai_again|epipe|und_err_(?:socket|connect)|网络|连接|断开/i;
  if (!unavailable && !network.test([code, reason].join(" "))) {
    return new UpstreamError(`请求执行失败：${reason}。请检查接口配置。`, undefined, { category: "request", code, cause });
  }
  const hint = unavailable ? "当前代理环境缺少所需的网络接口。" : "请检查网络连接。";
  return new UpstreamError(`连不上模型服务：${reason}。${hint}`, undefined, {
    category: unavailable ? "unavailable" : "network", code, cause,
  });
}

// The injected transport may ignore abort. Race the deadline even with a controller.
async function fetchWithDeadline(request, fetchImpl) {
  const seconds = Number(request.timeout) > 0 ? Number(request.timeout) : TIMEOUT.default;
  const controller = typeof AbortController === "function" ? new AbortController() : undefined;
  const cancel = () => controller?.abort(request.signal?.reason);
  let timer;
  try {
    if (request.signal?.aborted) cancel();
    else request.signal?.addEventListener("abort", cancel);
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new UpstreamError(`请求超时（${seconds} 秒），请稍后再试。`, undefined, { category: "timeout" }));
        controller?.abort();
      }, seconds * 1000);
    });
    const options = controller ? { ...request, signal: controller.signal } : request;
    async function fetchResponse() {
      const response = await fetchImpl(options);
      if (typeof response?.text !== "function") return response;
      return { status: response.status, headers: response.headers, body: await response.text() };
    }
    return await Promise.race([deadline, fetchResponse()]);
  } finally {
    clearTimeout(timer);
    request.signal?.removeEventListener("abort", cancel);
  }
}

const retryable = new Set(["timeout", "network", "rate_limit", "server"]);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function sendRequest(request, fetchImpl, { maxRetries = 0, delay = wait, sleep = delay } = {}) {
  const retries = Number(maxRetries);
  const limit = Number.isSafeInteger(retries) && retries > 0 ? retries : 0;
  for (let attempt = 0; ; attempt++) {
    let response;
    try {
      try {
        response = fetchImpl === undefined
          ? await nativeRequest(request)
          : await fetchWithDeadline(request, fetchImpl);
      } catch (cause) {
        throw transportError(cause);
      }
      return parseResponse(response ?? {});
    } catch (error) {
      if (attempt >= limit || !retryable.has(error.category) || request.signal?.aborted) throw error;
      await sleep(Math.min(250 * 2 ** attempt, 30000));
    }
  }
}
