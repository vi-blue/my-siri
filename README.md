# my-siri-llm

面向 iOS 代理环境（Surge、Loon、Stash、Quantumult X、Shadowrocket）与 Siri / 快捷指令场景的轻量 LLM 对话桥接模块。

> 纯 ESM（`.mjs`）规范编写 ｜ 业务源码（`src/`）零 Node.js 专属 API 依赖 ｜ `node --test` **114 / 114** 测试全通过

---

## 核心特性

- **五端原生适配**：兼容 Surge、Loon、Stash、Shadowrocket 的 `$httpClient` / `$persistentStore`，以及 Quantumult X 的 `$task.fetch` / `$prefs`。原生响应统一归一化为 `{ status, headers, body }`，同时支持显式注入 `fetchImpl` 与内存 storage 进行无副作用本地测试。
- **上下文持久化与损坏恢复**：默认使用 `SiriLLMContext` 存储键，原生存储统一写入 `{"messages":[...]}` 并兼容旧数组记录。读取到损坏 JSON 或非法结构时安全恢复为空上下文，不抛出未捕获异常，也不阻塞后续新对话写入。
- **超时控制与指数退避重试**：注入 `fetchImpl` 时支持独立超时控制（优先 `AbortController`，无支持时安全降级为 `Promise.race`）并确保清理定时器。默认关闭重试；显式配置 `maxRetries > 0` 后，仅对临时网络错误、超时、普通 `429` 和 `5xx` 执行指数退避（250ms 起逐次翻倍，单次上限 30s）。
- **错误分类与中文用户提示**：`UpstreamError` 保留原有 `name` 与 `status`，扩展 `category`、`code` 和 `cause`。内置面向 Siri / 快捷指令的中文友好提示，可直接展示给终端用户。
- **多 Provider 协议适配**：支持通过 `Provider` 或 `RelayFormat` 切换 4 种主流协议，未知值会在发送请求前直接返回中文配置错误。
- **独立 SSE 流式解析器**：`src/sse.mjs` 导出 `parseSSE(chunks)` 与 `collectSSEText(chunks)`，支持同步或异步字符流、跨 chunk 拆分、跨块换行、多行 `data:` 与 `[DONE]` 终止（收到后关闭输入迭代器），错误事件与损坏 JSON 会抛出 `UpstreamError`。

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

## 目录结构

```text
my-siri-llm/
├── package.json
├── README.md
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
