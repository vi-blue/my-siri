import { FIX_HINT, PARAMS } from "./platform.mjs";

export const TIMEOUT = { default: 60, min: 10, max: 110 };
export const DEFAULT_ACCOUNT_TEXT = "{model} · {balance}";

export const FORMATS = ["openai", "responses", "anthropic", "azure"];

function clean(value) {
  return String(value ?? "").trim();
}

function clampTimeout(raw) {
  const number = Number.parseInt(clean(raw), 10);
  const fallback = TIMEOUT.default;
  if (!Number.isFinite(number)) return fallback;
  return Math.min(TIMEOUT.max, Math.max(TIMEOUT.min, number));
}

function normalizeToggle(value) {
  return clean(value) === "0" ? false : true;
}

function missingError(field, label) {
  return { ok: false, error: `${label}（${field}）没填。`, field, label, fixHint: FIX_HINT };
}

/**
 * 整理基础配置：补齐默认值、校验必填项，并把开关归一化成 boolean。
 * 成功返回 { ok: true, ...config }；失败返回 { ok: false, error, field, fixHint }。
 */
export function resolveConfig(args = {}) {
  const raw = args && typeof args === "object" ? args : {};
  const text = key => clean(raw[key]);

  const provider = (text("Provider") || text("provider") || "relay").toLowerCase();
  const baseURL = text("BaseURL") || text("RelayURL");
  const apiKey = text("APIKey") || text("RelayKey");
  const model = text("Model") || text("RelayModel");
  if (provider !== "relay" && !FORMATS.includes(provider)) {
    return { ok: false, field: "Provider", error: "不支持的服务商（Provider）：" + provider, fixHint: FIX_HINT };
  }
  const format = provider === "relay" ? text("RelayFormat").toLowerCase() || "openai" : provider;
  if (!FORMATS.includes(format)) {
    return { ok: false, field: "RelayFormat", error: "不支持的接口协议：" + format, fixHint: FIX_HINT };
  }
  const system = text("SystemPrompt") || "你是 iPhone 上 Siri 背后的智能助手，用用户语言简洁回答，不要寒暄和自我介绍。";

  if (!baseURL) return missingError("BaseURL", "API Base URL");
  if (!/^https?:\/\/\S+$/i.test(baseURL)) return { ok: false, error: "API Base URL 要以 http:// 或 https:// 开头。", field: "BaseURL", fixHint: FIX_HINT };
  if (!model) return missingError("Model", "模型名称");
  if (!apiKey && provider !== "relay") return missingError("APIKey", "API Key");

  return {
    ok: true,
    provider,
    format,
    ...(format === "anthropic" && { anthropicVersion: text("AnthropicVersion") || "2023-06-01" }),
    ...(format === "azure" && { azureDeployment: text("AzureDeployment") || model, azureApiVersion: text("AzureApiVersion") || text("AzureAPIVersion") || "2024-10-21" }),
    baseURL,
    apiKey,
    model,
    system,
    maxTokens: Number.parseInt(text("MaxTokens"), 10) > 0 ? Number.parseInt(text("MaxTokens"), 10) : undefined,
    timeout: clampTimeout(raw.Timeout),
    policy: text("Policy") || undefined,
    accountText: text("AccountText") || DEFAULT_ACCOUNT_TEXT,
    toggles: {
      enableChat: normalizeToggle(raw.EnableChat),
      enableCompose: normalizeToggle(raw.EnableCompose),
      enableVision: normalizeToggle(raw.EnableVision),
      enableAccount: normalizeToggle(raw.EnableAccount),
    },
    platformParams: PARAMS,
    fixHint: FIX_HINT,
  };
}

export function defaultConfig() {
  return resolveConfig({});
}

export function isValidConfig(config) {
  return Boolean(config?.ok && config.baseURL && config.model);
}

export function normalizeTimeout(value) {
  return clampTimeout(value);
}
