# my-siri

面向 iOS 代理环境（Surge、Loon、Stash、Quantumult X、Shadowrocket）与 Siri / 快捷指令场景的轻量 LLM 对话桥接模块。

> 纯 ESM（`.mjs`）规范编写 ｜ 业务源码（`src/`）零 Node.js 专属 API 依赖 ｜ `node --test` **114 / 114** 测试全通过

---

## 声明与免责说明

- **无隶属关系**：本仓库中的 `Siri`、Apple、OpenAI、Anthropic、Azure、Claude、Stash、Surge、Loon、Quantumult X、Shadowrocket 等名称归各自所有者所有。`my-siri` 与 Apple（苹果公司 / Siri）、阿里巴巴（通义千问）及任何商业模型厂商不存在隶属、合作、代理或官方背书关系。
- **安全边界**：本项目只提供本地桥接与协议适配示例；是否合规使用代理客户端、MITM 解密规则、第三方模型服务及相关 API Key，由使用者自行判断并承担责任。
- **MITM 证书警告**：如需中间人解密，请仅解密模型对话必需域名；不要把证书、Cookie、登录态或其他流量暴露给不可信脚本。
- **第三方脚本警告**：只从可信来源安装代理模块、插件、覆写脚本和快捷指令；不可信脚本可能读取参数、改写请求或上传敏感信息。
- **凭据保护**：API Key 仅应保存在本机代理配置或安全本地存储中，不提交 Git、不写入公开仓库、不放在截图、日志或示例文件里。

---

## 当前已实现（仅自动测试覆盖）

以下能力已由 `node --test` 单元测试覆盖，当前状态为 **自动测试通过，不等于已完成全部真机验证**：

- 基础配置读取、默认值回退、必填项校验、超时范围裁剪和开关归一化。
- 对话历史追加、读取、清空、消息数截断、字符数截断和损坏历史恢复。
- 主流程串联：配置校验 → 读取历史 → 组装请求 → 调用可注入执行器 → 解析回复 → 保存对话上下文。
- 四种协议请求体与请求头适配：`openai`、`responses`、`anthropic`、`azure`。
- 错误分类：鉴权、模型不可用、额度/余额不足、限流、超时、服务端异常、响应异常。
- 超时控制与可配置指数退避重试；默认关闭重试。
- SSE 文本解析器：跨 chunk 拆分、多行 `data:`、`[DONE]` 终止和错误事件识别。
- 五端网络/存储适配抽象：Surge、Loon、Stash、Shadowrocket、Quantumult X。

## 当前尚未实现或待验证

下列能力在当前仓库中 **尚未实现或尚未真机验证**，不应视为已支持：

- 真实 iOS 代理客户端上的端到端真机联调与发布安装包验证。
- 画图 / 图像生成、视觉智能输入、长文本写作专项链路。
- 多轮语音听写、快捷指令结果回填、Siri 后台常驻等平台集成细节。
- 真实模型账号余额、套餐额度、多服务商 OAuth 登录与面板管理。
- 生产级流式输出播放、取消请求、复杂工具调用（function calling）和图片上下文。

---

## 协议与配置说明

| 协议值 | 适用接口 | 鉴权与关键请求头 | 默认路径 / 版本特征 |
| :--- | :--- | :--- | :--- |
| `openai`（默认） | OpenAI Chat Completions | `Authorization: Bearer <key>` | 非流式 Chat Completions |
| `responses` | OpenAI Responses API | `Authorization: Bearer <key>` | 使用 `instructions` / `input`，兼容 `output_text` 与嵌套文本块 |
| `anthropic` | Claude Messages API | `x-api-key`、`anthropic-version` | 系统提示移至顶层 `system`，顺序拼接多段文本块；`AnthropicVersion` 默认 `2023-06-01` |
| `azure` | Azure OpenAI | `api-key` | 保留已有部署路径、查询参数与 `api-version`；`AzureApiVersion` 默认 `2024-10-21` |

### 常见关键配置项

- `Provider` / `RelayFormat`：指定协议格式（`openai` / `responses` / `anthropic` / `azure`）。
- `BaseURL` / `RelayURL`：模型接口基础地址。
- `APIKey` / `RelayKey`：模型服务密钥；不要提交到仓库。
- `Model` / `RelayModel`：模型名称。
- `Timeout`：请求超时秒数，默认 60 秒，允许范围 10–110 秒。
- `SystemPrompt`：系统提示词。
- `MaxTokens`：最大输出长度。
- `AnthropicVersion`：覆盖 Claude API 版本号（默认 `2023-06-01`）。
- `AzureApiVersion`：覆盖 Azure OpenAI `api-version`（默认 `2024-10-21`）。
- `maxRetries`：最大重试次数（默认 `0`，即不自动重试；仅对可重试错误退避重试）。
- `fetchImpl` / `sleep` / `delay`：测试或自定义运行时可注入的请求执行器与等待函数。

---

## 错误分类速查

| 错误场景 | 触发特征 | 默认行为 |
| :--- | :--- | :--- |
| 鉴权失败 | HTTP `401` / `403` | 直接返回中文提示，**不重试** |
| 模型不可用 | HTTP `404` 或响应提示模型不存在 | 直接返回中文提示，**不重试** |
| 余额 / 额度不足 | HTTP `402`，或错误码/消息含 `insufficient_quota`、`quota_exceeded`、`billing`、`余额`、`额度` | 提示检查账户并**停止重试** |
| 普通限流 | HTTP `429`（非额度耗尽） | 开启 `maxRetries` 时指数退避重试 |
| 超时 / 临时网络错误 | 请求或正文读取超时、连接异常 | 开启 `maxRetries` 时指数退避重试 |
| 上游服务端异常 | HTTP `5xx` | 开启 `maxRetries` 时指数退避重试 |
| 响应异常 | 空正文、无效 JSON、SSE 错误事件 | 抛出 `UpstreamError` 并附带中文提示 |

---

## 平台与功能验证状态表

| 平台 / 能力 | 自动测试覆盖 | 真机验证 | 当前状态 |
| :--- | :---: | :---: | :--- |
| Surge 网络适配 | 是 | 否 | 仅自动测试；未做真机验证 |
| Loon 网络适配 | 是 | 否 | 仅自动测试；未做真机验证 |
| Stash 网络适配 | 是 | 否 | 仅自动测试；未做真机验证 |
| Shadowrocket 网络适配 | 是 | 否 | 仅自动测试；未做真机验证 |
| Quantumult X 网络适配 | 是 | 否 | 仅自动测试；未做真机验证 |
| 本地存储适配 | 是 | 否 | 仅自动测试；未做真机验证 |
| 上下文持久化与恢复 | 是 | 否 | 仅自动测试；未做真机验证 |
| OpenAI Chat Completions 协议 | 是 | 否 | 仅自动测试；未做真机验证 |
| Responses 协议 | 是 | 否 | 仅自动测试；未做真机验证 |
| Anthropic 协议 | 是 | 否 | 仅自动测试；未做真机验证 |
| Azure OpenAI 协议 | 是 | 否 | 仅自动测试；未做真机验证 |
| SSE 解析 | 是 | 否 | 仅自动测试；未做真机验证 |
| 可安装模块文件 | 否 | 否 | 尚未实现；当前仅有可打包脚本产物 |
| 问答（文本对话） | 是 | 否 | 自动测试通过；真机链路待验证 |
| 续聊（上下文保持） | 是 | 否 | 自动测试通过；真机链路待验证 |
| 画图 / 图像生成 | 否 | 否 | 未实现 |
| 写作专项链路 | 否 | 否 | 未实现 |
| 视觉智能输入 | 否 | 否 | 未实现 |

---

## 本地测试与开发规范

- 项目保持纯 ESM（`.mjs`）；`src/` 业务代码不引入 `node:fs`、`node:test`、`node:assert` 或 `require()`。
- 测试文件位于 `test/`，只允许使用 `node:test` 与 `node:assert/strict`；当前 Node 版本不使用 `test.each`。
- 网络和存储适配通过参数注入，本地测试使用内存 mock，不读写真实平台存储。
- 安装依赖：

```bash
npm install
```

- 运行测试：

```bash
npm test
```

- 构建单文件兼容脚本：

```bash
npm run build
```

构建产物位于 `dist/my-siri.js`，打包全局入口为 `MySiri`。

---

## 目录结构

```text
my-siri/
├── LICENSE
├── NOTICE
├── package.json
├── README.md
├── examples/
│   └── ios-bridge.example.mjs
├── src/
│   ├── config.mjs         # 配置读取、校验与 Provider / RelayFormat 选择
│   ├── context.mjs        # 对话历史管理、持久化契约与损坏恢复
│   ├── deps.mjs           # 内部依赖组织
│   ├── index.mjs          # 公开入口与统一导出（含 SSE 工具）
│   ├── llm-shared.mjs     # 路径/鉴权构造、错误提取与中文提示映射
│   ├── platform.mjs       # 五端原生网络与存储适配
│   ├── request.mjs        # 请求组装、响应解析、超时与重试
│   ├── runner.mjs         # 主流程串联与重试控制
│   └── sse.mjs            # 独立 SSE 流式解析器
└── test/
    ├── config.test.mjs
    ├── context.test.mjs
    ├── flow.test.mjs
    ├── native-runtime.test.mjs
    ├── platform-contract.test.mjs
    ├── providers-and-sse.test.mjs
    ├── request-policy.test.mjs
    └── request.test.mjs
```
