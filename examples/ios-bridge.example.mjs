/**
 * iOS 代理客户端 / 快捷指令极简联调桥接示例。
 * 不依赖 Node.js；在浏览器/代理脚本引擎中通过打包后的全局 MySiriLLM 调用。
 *
 * 真机联调方式：
 * 1. 先执行 npm run build 生成 dist/my-siri-llm.js。
 * 2. 把打包文件内容作为代理模块/脚本加载，全局变量为 MySiriLLM。
 * 3. 在客户端传入 prompt 与配置后，调用 runIosBridge(prompt, config)。
 */

/**
 * 从快捷指令或代理参数里读取配置；缺字段时交给核心模块返回清晰错误。
 * @param {Record<string, unknown>} rawConfig 代理参数/快捷指令输入
 * @returns {Record<string, unknown>}
 */
export function normalizeConfig(rawConfig = {}) {
  return {
    Provider: rawConfig.Provider ?? rawConfig.provider,
    BaseURL: rawConfig.BaseURL ?? rawConfig.baseURL,
    APIKey: rawConfig.APIKey ?? rawConfig.apiKey,
    Model: rawConfig.Model ?? rawConfig.model,
    Timeout: rawConfig.Timeout ?? rawConfig.timeout,
    SystemPrompt: rawConfig.SystemPrompt ?? rawConfig.systemPrompt,
    MaxTokens: rawConfig.MaxTokens ?? rawConfig.maxTokens,
    MaxRetries: rawConfig.MaxRetries ?? rawConfig.maxRetries ?? 0,
  };
}

/**
 * 极简桥接入口：传入用户 prompt 和配置，使用平台默认网络/存储适配。
 * 也可以在第二参数注入 storage、fetchImpl 做自定义适配或测试。
 *
 * @param {string} prompt 用户输入，例如快捷指令的“询问输入”结果
 * @param {Record<string, unknown>} rawConfig 配置参数
 * @param {{ storage?: unknown, fetchImpl?: unknown, contextOptions?: Record<string, unknown> }} [adapters]
 * @returns {Promise<{ ok: boolean, reply?: string, error?: string, stage?: string, context?: unknown, stats?: unknown }>}
 */
export async function runIosBridge(prompt, rawConfig = {}, adapters = {}) {
  const core = typeof globalThis !== "undefined" ? globalThis.MySiriLLM : undefined;
  if (!core || typeof core.runConversation !== "function") {
    return { ok: false, error: "未找到 MySiriLLM 打包入口，请先加载 dist/my-siri-llm.js。", stage: "bridge" };
  }

  return core.runConversation(normalizeConfig(rawConfig), String(prompt ?? ""), {
    storage: adapters.storage ?? core.defaultStorage(),
    fetchImpl: adapters.fetchImpl ?? core.nativeRequest,
    contextOptions: adapters.contextOptions,
  });
}

/**
 * 代理客户端回调风格包装：兼容 $httpClient / $task.fetch 之外的脚本入口。
 * @param {unknown} args 快捷指令字典或模块参数
 */
export async function shortcutMain(args = {}) {
  const prompt = typeof args === "string" ? args : args.prompt ?? args.query ?? args.input ?? "";
  const config = typeof args === "string" ? {} : args.config ?? args;
  const result = await runIosBridge(prompt, config);

  if (!result.ok) {
    throw new Error(result.error ?? "请求模型失败。");
  }
  return result.reply;
}

// 若脚本环境直接暴露全局入口，可挂载为快捷指令调用点。
if (typeof globalThis !== "undefined") {
  globalThis.runIosBridge = runIosBridge;
  globalThis.shortcutMain = shortcutMain;
}
