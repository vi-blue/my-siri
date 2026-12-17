// Keep query parameters behind the completed path, including on legacy proxy hosts.
export function endpoint(baseURL, path) {
  const [base, query] = splitURL(baseURL);
  return (base.endsWith(path) ? base : base + path) + query;
}

function splitURL(value) {
  const url = String(value ?? "").trim().split("#")[0];
  const index = url.indexOf("?");
  return [ (index < 0 ? url : url.slice(0, index)).replace(/\/+$/, ""), index < 0 ? "" : url.slice(index) ];
}

export function providerEndpoint(config, format, { stream = false } = {}) {
  const [base, query] = splitURL(config.baseURL);
  if (format === "gemini") {
    // Gemini 原生：/v1beta/models/{model}:generateContent，流式用 :streamGenerateContent?alt=sse
    const action = stream ? "streamGenerateContent" : "generateContent";
    let path = base;
    if (/:(generateContent|streamGenerateContent)$/i.test(path)) {
      path = path.replace(/:(generateContent|streamGenerateContent)$/i, ":" + action);
    } else if (/\/models\/[^/]+$/i.test(path)) {
      path += ":" + action;
    } else {
      if (!/\/v1beta$/i.test(path)) path += /\/v\d+(?:beta\d*)?$/i.test(path) ? "" : "/v1beta";
      path += "/models/" + encodeURIComponent(config.model) + ":" + action;
    }
    let url = path + query;
    if (stream && !/[?&]alt=/.test(query)) url += (query ? "&" : "?") + "alt=sse";
    return url;
  }
  if (format === "azure") {
    const deployment = encodeURIComponent(config.azureDeployment || config.model);
    let path = base;
    if (!/\/deployments\/[^/]+(?:\/chat\/completions)?$/i.test(path)) {
      if (!path.endsWith("/deployments")) path += path.endsWith("/openai") ? "/deployments" : "/openai/deployments";
      path += "/" + deployment;
    }
    const url = endpoint(path, "/chat/completions") + query;
    if (/[?&]api-version=/i.test(query)) return url;
    const separator = !query ? "?" : /[?&]$/.test(query) ? "" : "&";
    return url + separator + "api-version=" + encodeURIComponent(config.azureApiVersion || "2024-10-21");
  }
  if (format === "openai") return endpoint(config.baseURL, "/chat/completions");
  const suffix = format === "anthropic" ? "/messages" : "/responses";
  if (base.endsWith(suffix)) return base + query;
  return endpoint(/\/v\d+(?:beta\d*)?$/i.test(base) ? base : base + "/v1", suffix) + query;
}

export function authHeaders(config) {
  const format = config?.format ?? config?.provider;
  if (format === "gemini") return config.apiKey ? { "x-goog-api-key": config.apiKey } : {};
  if (format === "azure") return config.apiKey ? { "api-key": config.apiKey } : {};
  if (format === "anthropic") return {
    "anthropic-version": config.anthropicVersion || "2023-06-01",
    ...(config.apiKey ? { "x-api-key": config.apiKey } : {}),
  };
  return config?.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {};
}

export function requestHeaders(config, defaults = {}) {
  return { ...defaults, ...authHeaders(config) };
}

// Inspect only error metadata, never the text of a successful completion.
export function classifyServiceError(status, detail) {
  if (status === 402 || /insufficient[ _-]quota|quota[ _-]exceeded|billing|余额|额度/i.test(detail)) {
    return ["quota", "余额或额度不足，请检查账户余额和用量上限。"];
  }
  if (status === 401 || status === 403 || /authentication_error|permission_error|invalid_api_key|api_key_invalid|api key not valid/i.test(detail)) {
    return ["auth", "鉴权失败，请检查 API Key 和访问权限。"];
  }
  if (status === 404 || /model[ _-]not[ _-]found|model.{0,100}(?:not found|does not exist|unavailable)|模型.{0,16}(?:不存在|不可用)/i.test(detail)) {
    return ["model", "模型不存在或不可用，请检查模型名称和接口地址。"];
  }
  if (status === 429 || /rate_limit(?:_error|_exceeded)?/i.test(detail)) return ["rate_limit", "请求过于频繁，已触发限流，请稍后再试。"];
  if (status === 408 || status === 504) return ["timeout", "请求超时，请稍后再试。"];
  if (status >= 500 || /overloaded_error|server_error/.test(detail)) return ["server", "上游服务暂时异常，请稍后再试。"];
  return ["upstream", "模型服务拒绝了请求，请检查请求参数和服务配置。"];
}

export class UpstreamError extends Error {
  constructor(message, status, { category = "upstream", code, cause } = {}) {
    super(message);
    this.name = "UpstreamError";
    this.status = status;
    this.category = category;
    this.code = code;
    this.cause = cause;
  }
}

export function serviceError(status, payload) {
  const detail = payload?.response?.error ?? payload?.error ?? payload;
  const code = detail?.code ?? detail?.type ?? payload?.code;
  const message = typeof detail === "string" ? detail : detail?.message ?? payload?.message ?? "";
  const metadata = [code, detail?.type, message].join(" ");
  const [category, hint] = classifyServiceError(status, metadata);
  const prefix = status ? `上游返回 ${status}` : "上游流式响应报错";
  const error = new UpstreamError(`${prefix}：${hint}`, status, { category, code, cause: detail });
  error.upstreamMessage = message;
  return error;
}
