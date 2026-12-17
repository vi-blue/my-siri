import { resolveConfig } from "./config.mjs";
import { rawStorage } from "./platform.mjs";
import { buildRequest, sendRequest } from "./request.mjs";
import { loadArgs, saveSettings, ARGUMENT_NAMES, redact } from "./settings.mjs";
import { ENTRY_PATH, PANEL_PATH } from "./native.mjs";

/**
 * 本地设置面板：由入口脚本拦截
 *   iOS 设置 > 千问 > 反馈与申诉（ENTRY_PATH）→ 跳转到 PANEL_PATH
 * 面板只读写设备本地存储；Key 以密码框呈现且不回显全文。
 */

const FIELDS = [
  ["Provider", "服务商", "select", ["gemini", "openai", "responses", "anthropic", "azure", "relay"]],
  ["BaseURL", "接口地址 BaseURL（Gemini 可留空）", "text"],
  ["APIKey", "API Key（只存本机）", "password"],
  ["Model", "模型名称", "text"],
  ["RelayFormat", "中转协议 RelayFormat", "select", ["openai", "responses", "anthropic", "azure", "gemini"]],
  ["SystemPrompt", "系统提示词（留空用内置）", "textarea"],
  ["ComposePrompt", "写作工具提示词（留空用内置）", "textarea"],
  ["VisionPrompt", "视觉智能提示词（留空用内置）", "textarea"],
  ["MaxTokens", "回答长度上限 MaxTokens（留空不限）", "text"],
  ["Timeout", "超时秒数 Timeout（10–110）", "text"],
  ["WebSearch", "联网搜索 WebSearch", "select", ["0", "1"]],
  ["AccountText", "设置页账号名模板", "text"],
  ["EnableChat", "接管 Siri 对话", "select", ["1", "0"]],
  ["EnableCompose", "接管写作工具", "select", ["1", "0"]],
  ["EnableVision", "接管视觉智能", "select", ["1", "0"]],
  ["EnableImage", "接管画图", "select", ["1", "0"]],
  ["EnableAccount", "接管设置页账号名", "select", ["1", "0"]],
  ["LogLevel", "日志等级", "select", ["OFF", "ERROR", "WARN", "INFO", "DEBUG", "ALL"]],
];

export function escapeHTML(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function fieldHTML([name, label, type, options], value) {
  const shown = name === "APIKey" && value ? "" : value ?? "";
  const placeholder = name === "APIKey" && value ? "已保存，留空不修改" : "";
  if (type === "select") {
    const opts = options.map(option =>
      `<option value="${escapeHTML(option)}"${option === value ? " selected" : ""}>${escapeHTML(option)}</option>`).join("");
    return `<label>${escapeHTML(label)}<select name="${name}">${opts}</select></label>`;
  }
  if (type === "textarea") {
    return `<label>${escapeHTML(label)}<textarea name="${name}" rows="3">${escapeHTML(shown)}</textarea></label>`;
  }
  return `<label>${escapeHTML(label)}<input name="${name}" type="${type}" value="${escapeHTML(shown)}" placeholder="${escapeHTML(placeholder)}" autocomplete="off"></label>`;
}

export function renderPanelHTML(args, { message = "", status = "" } = {}) {
  const config = resolveConfig(args);
  const state = config.ok
    ? `当前：${config.provider} · ${config.model}`
    : `未配置好：${config.error}`;
  const fields = FIELDS.map(field => fieldHTML(field, args[field[0]])).join("\n");
  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>my-siri 设置</title>
<style>
body{font-family:-apple-system,sans-serif;margin:0;padding:20px;background:#f2f2f7;color:#1c1c1e}
h1{font-size:22px}label{display:block;margin:14px 0;font-size:14px;color:#3a3a3c}
input,select,textarea{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:10px;
border:1px solid #c7c7cc;border-radius:10px;background:#fff;font-size:16px}
button{width:100%;padding:13px;margin-top:16px;border:0;border-radius:12px;background:#007aff;color:#fff;font-size:16px}
button.secondary{background:#e5e5ea;color:#1c1c1e}
.card{background:#fff;border-radius:14px;padding:16px;margin:14px 0}
.msg{white-space:pre-wrap}
</style></head><body>
<h1>my-siri 设置</h1>
<div class="card"><div>${escapeHTML(state)}</div>
${status ? `<div class="msg">${escapeHTML(status)}</div>` : ""}
${message ? `<div class="msg">${escapeHTML(message)}</div>` : ""}
<p>密钥只保存在这台设备本地，不会上传到任何服务器（模型服务商除外）。</p></div>
<form method="post" action="${PANEL_PATH}save">
${fields}
<button type="submit">保存</button>
</form>
<form method="post" action="${PANEL_PATH}test">
<button type="submit" class="secondary">测试连接</button>
</form>
</body></html>`;
}

function parseForm(body) {
  const out = {};
  for (const pair of String(body ?? "").split("&")) {
    if (!pair) continue;
    const index = pair.indexOf("=");
    const key = decodeURIComponent((index < 0 ? pair : pair.slice(0, index)).replaceAll("+", " "));
    const value = decodeURIComponent((index < 0 ? "" : pair.slice(index + 1)).replaceAll("+", " "));
    out[key] = value;
  }
  return out;
}

const htmlResponse = (body, status = 200) => ({
  status,
  headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  body,
});

/** 连接自检：发一条最小请求，返回脱敏结果文本。fetchImpl 可注入测试。 */
export async function testConnection(args, fetchImpl) {
  const config = resolveConfig(args);
  if (!config.ok) return { ok: false, text: `未配置好：${config.error} ${config.fixHint}` };
  const started = Date.now();
  try {
    const request = buildRequest(config, "请只回复：连接正常", [], { system: "你只回复四个字：连接正常" });
    const reply = await sendRequest(request, fetchImpl);
    return { ok: true, text: `连接正常（${config.provider} · ${config.model}，${Date.now() - started} 毫秒）：${reply.slice(0, 60)}` };
  } catch (error) {
    return { ok: false, text: redact(`连接失败：${error?.message ?? error}`) };
  }
}

/**
 * 面板请求处理。返回 {action:"respond", response} 或 {action:"passthrough"}。
 * 路由：ENTRY_PATH → 302 到面板；PANEL_PATH → 面板页；
 * PANEL_PATHsave → 保存；PANEL_PATHtest → 自检。
 */
export async function handlePanelRequest(request, deps = {}) {
  const storage = deps.storage ?? rawStorage();
  const url = String(request?.url ?? "");
  const path = (() => {
    try { return new URL(url).pathname; } catch { return url; }
  })();
  const method = String(request?.method ?? "GET").toUpperCase();
  const args = deps.args ?? loadArgs({ argument: deps.argument, storage });

  if (path === ENTRY_PATH) {
    return {
      action: "respond",
      response: { status: 302, headers: { Location: `https://oauth2-open.qianwen.com${PANEL_PATH}` }, body: "" },
    };
  }
  if (!path.startsWith(PANEL_PATH)) return { action: "passthrough", reason: "not-panel" };

  if (method === "POST" && path === `${PANEL_PATH}save`) {
    const input = parseForm(request.body);
    // Key 输入框留空表示不修改已保存的 Key。
    if (!input.APIKey) delete input.APIKey;
    const picked = Object.fromEntries(Object.entries(input).filter(([key]) => ARGUMENT_NAMES.includes(key)));
    const result = saveSettings(picked, storage);
    const fresh = loadArgs({ argument: deps.argument, storage });
    return {
      action: "respond",
      response: htmlResponse(renderPanelHTML(fresh, {
        message: result.ok ? "已保存。" : `保存失败：${result.errors.join("；")}`,
      })),
    };
  }
  if (method === "POST" && path === `${PANEL_PATH}test`) {
    const result = await testConnection(args, deps.fetchImpl);
    return { action: "respond", response: htmlResponse(renderPanelHTML(args, { status: result.text })) };
  }
  return { action: "respond", response: htmlResponse(renderPanelHTML(args)) };
}
