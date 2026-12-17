// 生成五平台可安装模块文件到 modules/。用法：npm run modules
// 模块格式依据各代理工具公开语法；脚本 URL 指向本仓库 dist/。
import { mkdir, writeFile } from "node:fs/promises";
import { PATTERNS, MITM_HOSTS } from "../src/native.mjs";

const BASE = "https://raw.githubusercontent.com/vi-blue/my-siri/main/dist";
const VERSION = "0.2.0";
const DATE = new Date().toISOString().slice(0, 10);

// [名称, 默认值, 说明, 可选项?]
const PARAMS = [
  ["Provider", "gemini", "服务商：gemini/openai/responses/anthropic/azure/relay", ["gemini", "openai", "responses", "anthropic", "azure", "relay"]],
  ["BaseURL", "", "接口地址。Gemini 可留空；中转写到 /v1 为止"],
  ["APIKey", "", "API Key，只存本机。在官方开发者平台创建"],
  ["Model", "gemini-3.5-flash-lite", "模型名称，改成你的账号能用的"],
  ["RelayFormat", "openai", "中转协议", ["openai", "responses", "anthropic", "azure", "gemini"]],
  ["SystemPrompt", "", "系统提示词，留空用内置。不要出现英文双引号"],
  ["ComposePrompt", "", "写作工具提示词，留空用内置。不要出现英文双引号"],
  ["VisionPrompt", "", "视觉智能提示词，留空用内置。不要出现英文双引号"],
  ["MaxTokens", "", "回答长度上限，留空不限"],
  ["Timeout", "60", "最多等多少秒，范围 10 到 110"],
  ["WebSearch", "0", "联网搜索：1 开 0 关（需模型支持）", ["0", "1"]],
  ["AccountText", "{provider} · {model}", "设置页账号名模板"],
  ["EnableChat", "1", "接管 Siri 对话：1 用你的模型 0 交给千问", ["1", "0"]],
  ["EnableCompose", "1", "接管写作工具：1 用你的模型 0 交给千问", ["1", "0"]],
  ["EnableVision", "1", "接管视觉智能：1 用你的模型 0 交给千问", ["1", "0"]],
  ["EnableImage", "1", "接管画图：1 用你的模型 0 交给千问", ["1", "0"]],
  ["EnableAccount", "1", "接管设置页账号名：1 显示模型名 0 显示千问账号", ["1", "0"]],
  ["LogLevel", "WARN", "日志等级", ["OFF", "ERROR", "WARN", "INFO", "DEBUG", "ALL"]],
];
const NAMES = PARAMS.map(([name]) => name);
const DESC = "把 Siri 对话、写作工具、视觉智能和画图改成用你自己的大模型（Gemini/OpenAI/Claude/Azure/中转），每一项都能单独开关。密钥和模型在模块参数或设置面板里填：iOS 设置 > 千问 > 反馈与申诉。";

const SCRIPTS = [
  { id: "request", file: "my-siri.request.js", pattern: PATTERNS.request, body: true, maxSize: 4194304, timeout: 120, tag: "Siri 对话" },
  { id: "account", file: "my-siri.account.js", pattern: PATTERNS.account, timeout: 30, tag: "账号名" },
  { id: "image", file: "my-siri.image.js", pattern: PATTERNS.image, binary: true, timeout: 30, tag: "本地图片", params: ["LogLevel"] },
  { id: "web", file: "my-siri.web.js", pattern: PATTERNS.web, body: true, maxSize: 262144, timeout: 70, tag: "设置面板" },
];
const paramsOf = script => script.params ?? NAMES;

function surge() {
  const args = PARAMS.map(([name, value]) => `${name}:"${value}"`).join(",");
  const argsDesc = PARAMS.map(([name, , desc]) => `${name}: ${desc}`).join("\\n\\n");
  const lines = SCRIPTS.map(script => {
    const argument = paramsOf(script).map(name => `${name}="{{{${name}}}}"`.replace("{{{", "{{{")).join("&");
    const parts = [
      `my-siri.${script.id} = type=http-request`,
      `pattern=${script.pattern}`,
      ...(script.body ? ["requires-body=1", `max-size=${script.maxSize}`] : []),
      ...(script.binary ? ["binary-body-mode=1"] : []),
      `timeout=${script.timeout}`,
      "engine=webview",
      `script-path=${BASE}/${script.file}`,
      `argument=${argument}`,
    ];
    return parts.join(", ");
  });
  const panelArgument = NAMES.map(name => `${name}="{{{${name}}}}"`.replace("{{{", "{{{")).join("&");
  return `#!name = my-siri
#!desc = ${DESC}\\n状态看 Surge 面板，点刷新测试连接。
#!author = vi-blue
#!category = AI
#!date = ${DATE} 00:00:00
#!version = ${VERSION}
#!arguments = ${args}
#!arguments-desc = ${argsDesc}

[Script]
${lines.join("\n")}
my-siri.panel = type=generic, timeout=30, engine=webview, script-path=${BASE}/my-siri.panel.js, argument=${panelArgument}

[Panel]
my-siri = script-name=my-siri.panel, title="my-siri", content="点刷新按钮测试模型是否连通", style=info, update-interval=1

[MITM]
hostname = %APPEND% ${MITM_HOSTS.join(", ")}
`;
}

function shadowrocket() {
  const lines = SCRIPTS.map(script => {
    const parts = [
      `my-siri.${script.id} = type=http-request`,
      `pattern=${script.pattern}`,
      `script-path=${BASE}/${script.file}`,
      ...(script.body ? ["requires-body=true", `max-size=${script.maxSize}`] : []),
      ...(script.binary ? ["binary-body-mode=1"] : []),
      `timeout=${script.timeout}`,
      "engine=webview",
    ];
    return parts.join(",");
  });
  return `#!name=my-siri
#!desc=${DESC}
#!author=vi-blue
#!system=ios
#!category=AI
#!version=${VERSION}
#!date=${DATE}

[Script]
${lines.join("\n")}

[MITM]
hostname = %APPEND% ${MITM_HOSTS.join(", ")}
`;
}

function loon() {
  const args = PARAMS.map(([name, value, desc, options]) => {
    const cleanDesc = desc.replaceAll(",", "，");
    if (options) {
      const ordered = [value, ...options.filter(option => option !== value)];
      return `${name} = select,${ordered.map(option => `"${option}"`).join(",")},tag=${name},desc=${cleanDesc}`;
    }
    return `${name} = input,"${value}",tag=${name},desc=${cleanDesc}`;
  });
  const lines = SCRIPTS.map(script => {
    const parts = [
      `http-request ${script.pattern}`,
      `script-path=${BASE}/${script.file}`,
      ...(script.body ? ["requires-body=true"] : []),
      ...(script.binary ? ["binary-body-mode=true"] : []),
      `timeout=${script.timeout}`,
      `tag=${script.tag}`,
      `argument={${paramsOf(script).join(",")}}`,
    ];
    return parts.join(", ");
  });
  return `#!name=my-siri
#!desc=${DESC}
#!author=vi-blue
#!tag=AI
#!system=ios
#!homepage=https://github.com/vi-blue/my-siri
#!date=${DATE}

[Argument]
${args.join("\n")}

[Script]
${lines.join("\n")}

[MitM]
hostname = ${MITM_HOSTS.join(", ")}
`;
}

function quanx() {
  const lines = SCRIPTS.map(script =>
    `${script.pattern} url ${script.body ? "script-analyze-echo-response" : "script-echo-response"} ${BASE}/${script.file}`);
  return `${lines.join("\n")}\n\nhostname = ${MITM_HOSTS.join(", ")}\n`;
}

function stash() {
  const yamlQuote = text => `'${String(text).replaceAll("'", "''")}'`;
  const args = PARAMS.map(([name, value, desc, options]) => {
    const isSwitch = options?.length === 2 && options.includes("1") && options.includes("0");
    const lines = [`  ${name}:`];
    if (isSwitch) {
      lines.push("    type: switch", `    title: ${yamlQuote(name)}`, `    description: ${yamlQuote(desc)}`, `    default: ${value === "1"}`);
    } else if (options) {
      lines.push("    type: select", `    title: ${yamlQuote(name)}`, `    description: ${yamlQuote(desc)}`, `    default: ${yamlQuote(value)}`, "    options:");
      for (const option of options) lines.push(`      - value: ${yamlQuote(option)}`, `        label: ${yamlQuote(option)}`);
    } else {
      lines.push("    type: input", `    title: ${yamlQuote(name)}`, `    description: ${yamlQuote(desc)}`);
      if (value) lines.push(`    default: ${yamlQuote(value)}`);
    }
    return lines.join("\n");
  });
  const argumentJSON = script => `'{"${paramsOf(script).map(name => `${name}":\${args.${name}|json}`).join(',"')}"}'`
    .replace('{"', '{"').replace(/"}/, "}");
  const scripts = SCRIPTS.map(script => {
    const lines = [
      `    - match: ${yamlQuote(script.pattern)}`,
      `      name: my-siri.${script.id}`,
      "      type: request",
      ...(script.body ? ["      require-body: true", `      max-size: ${script.maxSize}`] : []),
      ...(script.binary ? ["      binary-mode: true"] : []),
      `      timeout: ${script.timeout}`,
      `      argument: ${argumentJSON(script)}`,
    ];
    return lines.join("\n");
  });
  const providers = [...SCRIPTS, { id: "panel", file: "my-siri.panel.js" }]
    .map(script => `  my-siri.${script.id}:\n    url: ${BASE}/${script.file}\n    interval: 86400`);
  return `name: 'my-siri'
desc: ${yamlQuote(DESC + "状态看首页磁贴。")}
author: 'vi-blue'
homepage: 'https://github.com/vi-blue/my-siri'
category: 'AI'
date: '${DATE}'
version: '${VERSION}'
arguments-version: 1
arguments:
${args.join("\n")}

http:
  mitm:
${MITM_HOSTS.map(host => `    - ${host}`).join("\n")}
  script:
${scripts.join("\n")}

tiles:
  - name: my-siri.panel
    interval: 600
    title: 'my-siri'
    content: '点磁贴打开设置面板'
    icon: 'sparkles'
    backgroundColor: '#007AFF'
    url: 'https://oauth2-open.qianwen.com/my-siri/'
    argument: ${argumentJSON({ params: NAMES })}

script-providers:
${providers.join("\n")}
`;
}

await mkdir(new URL("../modules/", import.meta.url), { recursive: true });
const files = {
  "my-siri.sgmodule": surge(),
  "my-siri.shadowrocket.sgmodule": shadowrocket(),
  "my-siri.lpx": loon(),
  "my-siri.quanx.conf": quanx(),
  "my-siri.stoverride": stash(),
};
for (const [name, content] of Object.entries(files)) {
  await writeFile(new URL(`../modules/${name}`, import.meta.url), content);
  console.log("wrote modules/" + name);
}
