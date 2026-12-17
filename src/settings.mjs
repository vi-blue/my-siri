import { rawStorage } from "./platform.mjs";

/**
 * 配置加载：模块参数（Surge/Loon/Stash）为底，设置面板保存的值覆盖之。
 * QX 与 Shadowrocket 没有模块参数，全部靠面板保存到本地存储。
 * Key 只存设备本地存储，不出设备、不进日志。
 */

export const SETTINGS_KEY = "MySiriSettings";
export const SESSIONS_KEY = "MySiriSessions";
export const IMAGE_KEY_PREFIX = "MySiriImage:";

export const ARGUMENT_NAMES = [
  "Provider", "BaseURL", "APIKey", "Model", "RelayFormat",
  "SystemPrompt", "ComposePrompt", "VisionPrompt",
  "MaxTokens", "Timeout", "WebSearch", "AccountText",
  "EnableChat", "EnableCompose", "EnableVision", "EnableImage", "EnableAccount",
  "LogLevel",
];

/**
 * 解析各平台的 $argument：
 * - Loon：对象
 * - Stash：JSON 文本
 * - Surge：Key="值"&Key2="值2" 字符串（值里不许有英文双引号）
 * - QX / Shadowrocket：无参数，undefined
 * 未被代入的 {{{占位符}}} 当空值处理。
 */
export function parseArgument(argument) {
  if (!argument) return {};
  if (typeof argument === "object") return normalizeArgs(argument);
  const text = String(argument).trim();
  if (!text) return {};
  if (text.startsWith("{")) {
    try {
      return normalizeArgs(JSON.parse(text));
    } catch {
      return {};
    }
  }
  const out = {};
  const pattern = /([A-Za-z][\w-]*)=(?:"([^"]*)"|([^&]*))/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    out[match[1]] = match[2] ?? match[3] ?? "";
  }
  return normalizeArgs(out);
}

function normalizeArgs(raw) {
  const out = {};
  for (const [key, value] of Object.entries(raw ?? {})) {
    if (value === undefined || value === null) continue;
    let text = typeof value === "boolean" ? (value ? "1" : "0") : String(value);
    if (/^\{\{\{.*\}\}\}$/.test(text.trim())) text = "";
    out[key] = text;
  }
  return out;
}

export function loadStoredSettings(storage = rawStorage()) {
  try {
    const raw = storage.get(SETTINGS_KEY);
    if (!raw) return {};
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return parsed && typeof parsed === "object" ? normalizeArgs(parsed) : {};
  } catch {
    return {};
  }
}

/** 合并配置：面板保存的非空值覆盖模块参数。 */
export function loadArgs({ argument = globalThis.$argument, storage = rawStorage() } = {}) {
  const fromModule = parseArgument(argument);
  const stored = loadStoredSettings(storage);
  const merged = { ...fromModule };
  for (const [key, value] of Object.entries(stored)) {
    if (value !== "") merged[key] = value;
  }
  return merged;
}

const SECRET_FIELDS = /key|token|secret/i;

/** 保存面板提交的设置：只收已知字段，长度与控制字符校验，返回 {ok, saved, errors}。 */
export function saveSettings(input, storage = rawStorage()) {
  const errors = [];
  const saved = {};
  for (const name of ARGUMENT_NAMES) {
    if (!(name in (input ?? {}))) continue;
    let value = String(input[name] ?? "").trim();
    if (SECRET_FIELDS.test(name)) value = value.replace(/^Bearer\s+/i, "");
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) {
      errors.push(`${name} 里有特殊字符。`);
      continue;
    }
    if (value.length > 8000) {
      errors.push(`${name} 太长了，最多 8000 个字。`);
      continue;
    }
    saved[name] = value;
  }
  if (!errors.length) {
    const merged = { ...loadStoredSettings(storage), ...saved };
    // 空字符串表示清除该项，回到模块参数/默认值。
    for (const [key, value] of Object.entries(merged)) if (value === "") delete merged[key];
    if (storage.set(SETTINGS_KEY, JSON.stringify(merged)) === false) {
      errors.push("写入本地存储失败。");
    }
  }
  return { ok: errors.length === 0, saved, errors };
}

/** 日志脱敏：把 Key/Token 类字段和长串密钥打码。 */
export function redact(text) {
  return String(text ?? "")
    .replace(/Bearer\s+[^\s"',}]+/gi, "Bearer ***")
    .replace(/(api[_-]?key|authorization|x-goog-api-key|token|secret)(["'\s:=]+)([^\s"',}]+)/gi, "$1$2***")
    .replace(/\b(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{8,})\b/g, "***");
}

const LEVELS = { OFF: 0, ERROR: 1, WARN: 2, INFO: 3, DEBUG: 4, ALL: 5 };

export function createLogger(level = "WARN", sink = console) {
  const threshold = LEVELS[String(level).toUpperCase()] ?? LEVELS.WARN;
  const write = (name, value, args) => {
    if (threshold >= value) sink.log?.(`[my-siri] ${name}`, ...args.map(arg => redact(typeof arg === "string" ? arg : JSON.stringify(arg))));
  };
  return {
    error: (...args) => write("ERROR", 1, args),
    warn: (...args) => write("WARN", 2, args),
    info: (...args) => write("INFO", 3, args),
    debug: (...args) => write("DEBUG", 4, args),
  };
}
