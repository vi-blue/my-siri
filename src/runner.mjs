import { resolveConfig, isValidConfig } from "./config.mjs";
import { ContextManager } from "./context.mjs";
import { buildRequest, sendRequest, UpstreamError } from "./request.mjs";
import { APP, PARAMS, FIX_HINT } from "./platform.mjs";

/**
 * 创建主流程运行器：把配置、上下文、请求组装、响应解析和上下文保存串起来。
 * 可注入 storage 和 fetchImpl，便于 Node 测试使用内存 mock。
 */
export function createRunner({ args = {}, storage, fetchImpl, contextOptions = {}, maxRetries = args?.maxRetries ?? args?.MaxRetries, sleep, delay } = {}) {
  const config = resolveConfig(args);
  const context = new ContextManager({ storage, ...contextOptions });

  async function ask(userInput, options = {}) {
    const input = String(userInput ?? "").trim();
    if (!input) return failure("用户输入不能为空。", { stage: "input", context: context.getMessages() });
    if (!isValidConfig(config)) {
      return failure(config.error ?? "配置不可用。", {
        stage: "config",
        field: config.field,
        fixHint: config.fixHint ?? FIX_HINT,
        context: context.getMessages(),
      });
    }

    const history = context.getMessages();
    const request = buildRequest(config, input, history, options);

    let reply;
    try {
      reply = await sendRequest(request, fetchImpl, {
        maxRetries: options.maxRetries ?? maxRetries,
        sleep: options.sleep ?? options.delay ?? sleep ?? delay,
      });
    } catch (error) {
      return failure(error instanceof UpstreamError ? error.message : `连不上模型服务：${error?.message ?? String(error)}`, {
        stage: "request",
        status: error instanceof UpstreamError ? error.status : undefined,
        category: error.category,
        code: error.code,
        context: history,
      });
    }

    const savedMessages = context.save([...history, { role: "user", content: input }, { role: "assistant", content: reply }]);
    return {
      ok: true,
      reply,
      request: { method: request.method, url: request.url, headers: request.headers, timeout: request.timeout },
      context: savedMessages,
      stats: context.stats(),
      platform: { APP, PARAMS, FIX_HINT },
    };
  }

  return {
    ask,
    get config() {
      return config;
    },
    get context() {
      return context;
    },
  };
}

function failure(error, details = {}) {
  return {
    ok: false,
    error,
    ...details,
  };
}

/** 一次性主流程入口：传入原始参数、用户输入、storage 和可注入请求执行器。 */
export async function runConversation(args, userInput, { options, ...runnerOptions } = {}) {
  const runner = createRunner({ ...runnerOptions, args });
  return runner.ask(userInput, options);
}

export { UpstreamError };
