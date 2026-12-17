# my-siri

把 iPhone 上 Siri 背后的原生 AI 模型（千问）换成你自己的大模型：Siri 对话、写作工具「撰写」、视觉智能、画图，逐项可开关，关掉的原样交给千问。支持 Gemini 原生协议、OpenAI、Responses、Anthropic（Claude）、Azure 与 OpenAI 兼容中转。

> v0.2.0 ｜ 纯 ESM（`.mjs`）｜ `node --test` **152 / 152** 测试全通过 ｜ 五平台可安装模块：Surge / Loon / Stash / Quantumult X / Shadowrocket
>
> **诚实声明：全部功能仅自动测试覆盖，尚未真机验证。** 协议格式依据公开记录的原生抓包结构独立实现；装上后如不接管，请先看下方「排查」并把日志等级调到 DEBUG。

---

## 安装

前提：iPhone 已能使用千问版 Siri AI（设置里有「千问」入口），且装了下列任一代理工具并能开启 HTTPS 解密（MITM）。脚本只解密三个必需域名：`prod-yabuli.qianwen.com`、`oauth2-open.qianwen.com`、`yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com`。

### Surge

1. Surge → 模块 → 安装新模块，粘贴：
   `https://raw.githubusercontent.com/vi-blue/my-siri/main/modules/my-siri.sgmodule`
2. 打开模块参数，填 `APIKey`（和需要改的 `Provider` / `Model`）。
3. 确认 MITM 已开启且证书已信任；面板里点 my-siri 刷新测试连接。

### Loon

1. Loon → 配置 → 插件 → 添加插件，粘贴：
   `https://raw.githubusercontent.com/vi-blue/my-siri/main/modules/my-siri.lpx`
2. 在插件参数里填 `APIKey` 等；开启 MitM 并信任证书。

### Stash（需 5.0+ 覆写参数）

1. Stash → 覆写 → 安装覆写，粘贴：
   `https://raw.githubusercontent.com/vi-blue/my-siri/main/modules/my-siri.stoverride`
2. 在覆写参数里填 `APIKey` 等；开启 MITM。首页磁贴可看状态、点开设置面板。

### Shadowrocket

1. 小火箭 → 配置 → 模块 → 添加模块，粘贴：
   `https://raw.githubusercontent.com/vi-blue/my-siri/main/modules/my-siri.shadowrocket.sgmodule`
2. 小火箭没有模块参数，配置在设置面板里填（见下）。需要 2.2.78+ 的 WebView 脚本引擎；更新模块后若不接管，重建一次 HTTPS 解密证书。

### Quantumult X

1. QX → 重写 → 引用，添加远程重写：
   `https://raw.githubusercontent.com/vi-blue/my-siri/main/modules/my-siri.quanx.conf`
2. QX 没有模块参数，配置在设置面板里填（见下）。注意 QX 脚本发出的网络请求默认约 10 秒超时，慢模型可能超时回退千问。

### 设置面板（五平台通用）

打开 **iOS 设置 > 千问 > 反馈与申诉**，会跳转到 my-siri 设置面板。在这里填服务商、模型、API Key、提示词和各项开关，点「保存」，再点「测试连接」。面板保存的值优先于模块参数；Key 只存设备本地，面板不回显全文。

### Gemini 怎么接（推荐）

1. 在 Google AI Studio 创建 API Key。
2. `Provider` 选 `gemini`，`Model` 填你的账号能用的模型（如 `gemini-3.5-flash-lite`），`APIKey` 填密钥，`BaseURL` 留空（自动用官方 `https://generativelanguage.googleapis.com`）。
3. Gemini 原生协议支持识图、画图/改图和联网搜索来源卡片；画图需要模型本身支持图片生成。

其他服务商：`Provider` 选 `openai` / `responses` / `anthropic` / `azure` 时填对应 `BaseURL`、`APIKey`、`Model`；用中转选 `relay`，填 `BaseURL`（写到 `/v1`）、`APIKey`、`Model` 和 `RelayFormat`。

---

## 功能与边界

已实现（自动测试覆盖，真机待验证）：

- **Siri 对话接管**：拦截原生请求，清理「嘿 Siri / 问千问」唤起说法，改调你的模型，按原生 SSE 格式返回；追问按会话号带上前文。
- **写作工具「撰写」**：返回正文 + 三条修改建议。
- **视觉智能**：照片以图片输入发给能识图的模型；模型不能识图时直接说明。
- **画图/改图**：对话中说「画一张……」触发，Gemini 图片生成结果存本地并以原生图片事件返回。
- **联网搜索来源**：Gemini grounding 来源以原生 annotations 返回（需 `WebSearch=1` 且模型支持）。
- **放行与回退闸门**：开关关闭、格式看不懂、能力不支持 → 原样交给千问；上游出错或超时（响应交出前）→ 回退千问并弹通知；配置缺失 → 在 Siri 回答里说明去哪填。
- **设置面板 + 连接自检**、设置页账号名显示当前模型、日志脱敏。
- 五种协议：`gemini`（原生）、`openai`、`responses`、`anthropic`、`azure`；SSE 流式解析、超时重试、错误分类中文提示。

尚未实现 / 待验证：

- **真机验证：全部未做。** 五平台安装、接管、面板、画图都需在真机逐项验证后才能算支持。
- 工具调用（function calling）驱动的画图决策（当前靠意图词触发）、生产级流式播放与取消、余额查询、多服务商 OAuth。
- QX 慢模型超时、Shadowrocket 二进制图片返回，均为已知风险点。

## 排查

- **完全不接管**：确认 MITM 开启、证书已在 iOS 设置里信任、三个域名在解密列表；小火箭更新模块后重建证书。
- **Siri 回答「还没配置好」**：按提示去模块参数或设置面板补 `APIKey` / `Model`。
- **总是回退千问**：把 `LogLevel` 调到 `DEBUG`，在代理工具日志里看 `[my-siri]` 记录；常见原因是 Key 错误、模型名不存在、网络不通。
- **画图没反应**：确认 `EnableImage=1` 且模型支持图片生成（推荐 Gemini）；说清「画一张……」。

---

## 声明与安全

- **无隶属关系**：`Siri`、Apple、通义千问、OpenAI、Anthropic、Azure、Google、Surge、Loon、Stash、Quantumult X、Shadowrocket 等名称归各自所有者所有；本项目与上述公司不存在隶属、合作或官方背书关系。协议格式依据公开资料独立实现，来源核对见 `NOTICE`。
- **MITM 警告**：中间人解密会让脚本看到被解密域名的请求内容。只解密必需的三个域名，不要把证书、Cookie、登录态暴露给不可信脚本；只从可信来源安装模块。
- **凭据保护**：API Key 只保存在本机代理配置或本地存储中，不提交 Git、不写进公开仓库、不放在截图和日志里。本项目日志自动打码密钥字段。
- 是否合规使用代理客户端、MITM 规则和第三方模型服务，由使用者自行判断并承担责任。

---

## 平台与功能验证状态表

| 平台 / 能力 | 自动测试 | 真机验证 | 状态 |
| :--- | :---: | :---: | :--- |
| Surge 模块 + 面板 | 是 | 否 | 待真机验证 |
| Loon 插件 | 是 | 否 | 待真机验证 |
| Stash 覆写 + 磁贴 | 是 | 否 | 待真机验证 |
| Shadowrocket 模块 | 是 | 否 | 待真机验证 |
| Quantumult X 重写 | 是 | 否 | 待真机验证（慢模型可能超时） |
| Siri 对话 / 续聊 | 是 | 否 | 待真机验证 |
| 写作工具 | 是 | 否 | 待真机验证 |
| 视觉智能 | 是 | 否 | 待真机验证 |
| 画图 / 改图 | 是 | 否 | 待真机验证 |
| 设置面板 / 自检 | 是 | 否 | 待真机验证 |
| Gemini 原生协议 | 是 | 否 | 待真机验证 |
| OpenAI / Responses / Anthropic / Azure | 是 | 否 | 待真机验证 |

---

## 开发

```bash
npm install        # 装 esbuild（仅构建用）
npm test           # node --test，152 个测试
npm run build      # 构建 dist/ 单文件脚本（已入库，供模块 URL 拉取）
npm run modules    # 重新生成 modules/ 五平台模块文件
```

CI（GitHub Actions）在每次 push / PR 时跑测试、构建并对产物做语法检查。

## 目录结构

```text
my-siri/
├── LICENSE / NOTICE
├── README.md
├── build.mjs                  # esbuild 打包 dist 入口脚本
├── scripts/
│   └── generate-modules.mjs   # 生成五平台模块文件
├── modules/                   # 可安装模块（Surge/Loon/Stash/QX/Shadowrocket）
├── dist/                      # 构建产物（入库，模块按 URL 拉取）
├── examples/
├── src/
│   ├── config.mjs             # 配置解析、协议与能力标记
│   ├── native.mjs             # 原生协议编解码（场景/请求/SSE 响应）
│   ├── router.mjs             # 场景路由、放行/回退闸门、会话与图片
│   ├── panel.mjs              # 设置面板页与连接自检
│   ├── settings.mjs           # 参数解析、配置合并、日志脱敏
│   ├── host.mjs               # $done/通知/QX 转发适配
│   ├── request.mjs            # 上游请求组装与响应解析
│   ├── llm-shared.mjs         # 端点/鉴权/错误分类
│   ├── platform.mjs           # 五端网络与存储适配
│   ├── context.mjs            # 对话历史管理
│   ├── runner.mjs             # 一次性对话主流程
│   ├── sse.mjs                # SSE 流式解析
│   ├── entry-*.mjs            # 五个代理脚本入口
│   └── index.mjs              # 公开导出
└── test/                      # node:test 测试（152 个）
```

## 许可证

MIT，见 `LICENSE`。来源核对与复用说明见 `NOTICE`。
