/* my-siri v0.2.0 | MIT License | https://github.com/vi-blue/my-siri */
var MySiri = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.mjs
  var index_exports = {};
  __export(index_exports, {
    APP: () => APP,
    CAPABILITIES: () => CAPABILITIES,
    ContextManager: () => ContextManager,
    DEFAULT_ACCOUNT_TEXT: () => DEFAULT_ACCOUNT_TEXT,
    DEFAULT_MAX_CHARS: () => DEFAULT_MAX_CHARS,
    DEFAULT_MAX_MESSAGES: () => DEFAULT_MAX_MESSAGES,
    FIX_HINT: () => FIX_HINT,
    FORMATS: () => FORMATS,
    GEMINI_DEFAULT_BASE_URL: () => GEMINI_DEFAULT_BASE_URL,
    MITM_HOSTS: () => MITM_HOSTS,
    PARAMS: () => PARAMS,
    PATTERNS: () => PATTERNS,
    PLATFORM_NAMES: () => PLATFORM_NAMES,
    TIMEOUT: () => TIMEOUT,
    UpstreamError: () => UpstreamError,
    buildNativeComposeBody: () => buildNativeComposeBody,
    buildNativeImageBody: () => buildNativeImageBody,
    buildNativeTextBody: () => buildNativeTextBody,
    buildRequest: () => buildRequest,
    collectSSEText: () => collectSSEText,
    createContextManager: () => createContextManager,
    createRunner: () => createRunner,
    defaultStorage: () => defaultStorage,
    detectScene: () => detectScene,
    failureText: () => failureText,
    handleNativeRequest: () => handleNativeRequest,
    handlePanelRequest: () => handlePanelRequest,
    isValidConfig: () => isValidConfig,
    loadArgs: () => loadArgs,
    nativeRequest: () => nativeRequest,
    normalizeTimeout: () => normalizeTimeout,
    parseArgument: () => parseArgument,
    parseNativeRequest: () => parseNativeRequest,
    parseResponse: () => parseResponse,
    parseResponseParts: () => parseResponseParts,
    parseSSE: () => parseSSE,
    platformContract: () => platformContract,
    publishImage: () => publishImage,
    rawStorage: () => rawStorage,
    readPublishedImage: () => readPublishedImage,
    redact: () => redact,
    renderPanelHTML: () => renderPanelHTML,
    resolveConfig: () => resolveConfig,
    runConversation: () => runConversation,
    saveSettings: () => saveSettings,
    sendRequest: () => sendRequest,
    sendRequestParts: () => sendRequestParts,
    splitCompose: () => splitCompose,
    testConnection: () => testConnection
  });

  // src/deps.mjs
  var $app = typeof globalThis !== "undefined" ? globalThis.$app : void 0;

  // src/platform.mjs
  var detectedApp = $app ?? (globalThis.$task?.fetch ? "Quantumult X" : void 0);
  var APP = ["Loon", "Stash", "Quantumult X", "Shadowrocket"].includes(detectedApp) ? detectedApp : "Surge";
  var PARAMS = { Surge: "\u6A21\u5757\u53C2\u6570", Loon: "\u63D2\u4EF6\u53C2\u6570", Stash: "\u8986\u5199\u53C2\u6570" }[APP] ?? "\u8BBE\u7F6E\u9762\u677F";
  var FIX_HINT = {
    Surge: "\u8BF7\u5728 Surge \u7684\u6A21\u5757\u53C2\u6570\u91CC\u8865\u4E0A\u3002",
    Loon: "\u8BF7\u5728 Loon \u7684\u63D2\u4EF6\u53C2\u6570\u91CC\u8865\u4E0A\u3002",
    Stash: "\u8BF7\u5728 Stash \u7684\u8986\u5199\u53C2\u6570\u91CC\u8865\u4E0A\uFF0C\u6216\u5728\u8BBE\u7F6E\u9762\u677F\u91CC\u8865\u4E0A\uFF08iOS \u8BBE\u7F6E > \u5343\u95EE > \u53CD\u9988\u4E0E\u7533\u8BC9\uFF09\u3002"
  }[APP] ?? "\u8BF7\u5728\u8BBE\u7F6E\u9762\u677F\u91CC\u8865\u4E0A\uFF08iOS \u8BBE\u7F6E > \u5343\u95EE > \u53CD\u9988\u4E0E\u7533\u8BC9\uFF09\u3002";
  var PLATFORM_NAMES = ["Surge", "Loon", "Quantumult X", "Stash", "Shadowrocket"];
  function platformContract(platform) {
    const app = PLATFORM_NAMES.includes(platform) ? platform : "Surge";
    const params = { Surge: "\u6A21\u5757\u53C2\u6570", Loon: "\u63D2\u4EF6\u53C2\u6570", Stash: "\u8986\u5199\u53C2\u6570" }[app] ?? "\u8BBE\u7F6E\u9762\u677F";
    const fixHint = {
      Surge: "\u8BF7\u5728 Surge \u7684\u6A21\u5757\u53C2\u6570\u91CC\u8865\u4E0A\u3002",
      Loon: "\u8BF7\u5728 Loon \u7684\u63D2\u4EF6\u53C2\u6570\u91CC\u8865\u4E0A\u3002",
      Stash: "\u8BF7\u5728 Stash \u7684\u8986\u5199\u53C2\u6570\u91CC\u8865\u4E0A\uFF0C\u6216\u5728\u8BBE\u7F6E\u9762\u677F\u91CC\u8865\u4E0A\uFF08iOS \u8BBE\u7F6E > \u5343\u95EE > \u53CD\u9988\u4E0E\u7533\u8BC9\uFF09\u3002"
    }[app] ?? "\u8BF7\u5728\u8BBE\u7F6E\u9762\u677F\u91CC\u8865\u4E0A\uFF08iOS \u8BBE\u7F6E > \u5343\u95EE > \u53CD\u9988\u4E0E\u7533\u8BC9\uFF09\u3002";
    return { APP: app, PARAMS: params, FIX_HINT: fixHint };
  }
  function usesQuantumult(host) {
    const app = host.$app ?? $app;
    if (PLATFORM_NAMES.includes(app)) return app === "Quantumult X";
    return Boolean(host.$task?.fetch || host.$prefs?.valueForKey);
  }
  function nativeResponse(response, body) {
    return {
      status: response?.status ?? response?.statusCode,
      headers: response?.headers ?? {},
      body: body ?? response?.body ?? response?.bodyText ?? ""
    };
  }
  function unavailable(api) {
    const error = new Error(`${api} unavailable`);
    error.code = "TRANSPORT_UNAVAILABLE";
    return error;
  }
  async function nativeRequest(request) {
    const host = globalThis;
    const method = (request.method ?? "GET").toUpperCase();
    const options = { ...request, method };
    if (usesQuantumult(host)) {
      if (typeof host.$task?.fetch !== "function") throw unavailable("$task.fetch");
      return nativeResponse(await host.$task.fetch(options));
    }
    const client = host.$httpClient;
    const verb = method.toLowerCase();
    if (!client || !["get", "post", "put", "patch", "delete", "head", "options"].includes(verb) || typeof client[verb] !== "function") {
      throw unavailable(`$httpClient.${verb}`);
    }
    return new Promise((resolve, reject) => {
      client[verb](options, (error, response, body) => {
        if (error) reject(error);
        else resolve(nativeResponse(response, body));
      });
    });
  }
  var memory = /* @__PURE__ */ new Map();
  var memoryStorage = {
    getItem: (key) => memory.get(key),
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key)
  };
  function jsonStorage(read, write, remove) {
    return {
      getItem: read,
      setItem(key, messages) {
        if (write(JSON.stringify({ messages }), key) === false) {
          throw new Error("Context storage write failed");
        }
      },
      removeItem(key) {
        if (!remove) return this.setItem(key, []);
        if (remove(key) === false && read(key) != null) throw new Error("Context storage removal failed");
      }
    };
  }
  function defaultStorage() {
    const host = globalThis;
    const prefs = host.$prefs;
    const store = host.$persistentStore;
    if (usesQuantumult(host)) {
      if (typeof prefs?.valueForKey === "function" && typeof prefs.setValueForKey === "function") {
        return jsonStorage(
          (key) => prefs.valueForKey(key),
          (value, key) => prefs.setValueForKey(value, key),
          typeof prefs.removeValueForKey === "function" ? (key) => prefs.removeValueForKey(key) : void 0
        );
      }
    } else if (typeof store?.read === "function" && typeof store.write === "function") {
      return jsonStorage((key) => store.read(key), (value, key) => store.write(value, key));
    }
    const legacy = store?.getItem ? store : host.Storage;
    return typeof legacy?.getItem === "function" && typeof legacy.setItem === "function" ? legacy : memoryStorage;
  }
  var rawMemory = /* @__PURE__ */ new Map();
  function rawStorage() {
    const host = globalThis;
    if (usesQuantumult(host) && typeof host.$prefs?.valueForKey === "function") {
      return {
        get: (key) => host.$prefs.valueForKey(key) ?? void 0,
        set: (key, value) => host.$prefs.setValueForKey(String(value), key) !== false,
        remove: (key) => {
          if (typeof host.$prefs.removeValueForKey === "function") host.$prefs.removeValueForKey(key);
          else host.$prefs.setValueForKey("", key);
        }
      };
    }
    const store = host.$persistentStore;
    if (typeof store?.read === "function" && typeof store?.write === "function") {
      return {
        get: (key) => store.read(key) ?? void 0,
        set: (key, value) => store.write(String(value), key) !== false,
        // 部分平台删不掉键，写空串等价于删除（读取时按空处理）。
        remove: (key) => {
          store.write("", key);
        }
      };
    }
    return {
      get: (key) => rawMemory.get(key),
      set: (key, value) => {
        rawMemory.set(key, String(value));
        return true;
      },
      remove: (key) => {
        rawMemory.delete(key);
      }
    };
  }

  // src/config.mjs
  var TIMEOUT = { default: 60, min: 10, max: 110 };
  var DEFAULT_ACCOUNT_TEXT = "{model} \xB7 {balance}";
  var FORMATS = ["openai", "responses", "anthropic", "azure", "gemini"];
  var GEMINI_DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com";
  var CAPABILITIES = {
    openai: { stream: true, vision: true, imageGen: false, imageEdit: false, webSearch: false },
    responses: { stream: true, vision: true, imageGen: false, imageEdit: false, webSearch: true },
    anthropic: { stream: true, vision: true, imageGen: false, imageEdit: false, webSearch: false },
    azure: { stream: true, vision: true, imageGen: false, imageEdit: false, webSearch: false },
    gemini: { stream: true, vision: true, imageGen: true, imageEdit: true, webSearch: true }
  };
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
    return { ok: false, error: `${label}\uFF08${field}\uFF09\u6CA1\u586B\u3002`, field, label, fixHint: FIX_HINT };
  }
  function resolveConfig(args = {}) {
    const raw = args && typeof args === "object" ? args : {};
    const text = (key) => clean(raw[key]);
    const provider = (text("Provider") || text("provider") || "relay").toLowerCase();
    let baseURL = text("BaseURL") || text("RelayURL");
    const apiKey = text("APIKey") || text("RelayKey");
    const model = text("Model") || text("RelayModel");
    if (provider !== "relay" && !FORMATS.includes(provider)) {
      return { ok: false, field: "Provider", error: "\u4E0D\u652F\u6301\u7684\u670D\u52A1\u5546\uFF08Provider\uFF09\uFF1A" + provider, fixHint: FIX_HINT };
    }
    const format = provider === "relay" ? text("RelayFormat").toLowerCase() || "openai" : provider;
    if (!FORMATS.includes(format)) {
      return { ok: false, field: "RelayFormat", error: "\u4E0D\u652F\u6301\u7684\u63A5\u53E3\u534F\u8BAE\uFF1A" + format, fixHint: FIX_HINT };
    }
    const system = text("SystemPrompt") || "\u4F60\u662F iPhone \u4E0A Siri \u80CC\u540E\u7684\u667A\u80FD\u52A9\u624B\uFF0C\u7528\u7528\u6237\u8BED\u8A00\u7B80\u6D01\u56DE\u7B54\uFF0C\u4E0D\u8981\u5BD2\u6684\u548C\u81EA\u6211\u4ECB\u7ECD\u3002";
    if (!baseURL && format === "gemini") baseURL = GEMINI_DEFAULT_BASE_URL;
    if (!baseURL) return missingError("BaseURL", "API Base URL");
    if (!/^https?:\/\/\S+$/i.test(baseURL)) return { ok: false, error: "API Base URL \u8981\u4EE5 http:// \u6216 https:// \u5F00\u5934\u3002", field: "BaseURL", fixHint: FIX_HINT };
    if (!model) return missingError("Model", "\u6A21\u578B\u540D\u79F0");
    if (!apiKey && provider !== "relay") return missingError("APIKey", "API Key");
    return {
      ok: true,
      provider,
      format,
      ...format === "anthropic" && { anthropicVersion: text("AnthropicVersion") || "2023-06-01" },
      ...format === "azure" && { azureDeployment: text("AzureDeployment") || model, azureApiVersion: text("AzureApiVersion") || text("AzureAPIVersion") || "2024-10-21" },
      baseURL,
      apiKey,
      model,
      system,
      maxTokens: Number.parseInt(text("MaxTokens"), 10) > 0 ? Number.parseInt(text("MaxTokens"), 10) : void 0,
      timeout: clampTimeout(raw.Timeout),
      policy: text("Policy") || void 0,
      composePrompt: text("ComposePrompt") || void 0,
      visionPrompt: text("VisionPrompt") || void 0,
      webSearch: clean(raw.WebSearch) === "1",
      logLevel: (text("LogLevel") || "WARN").toUpperCase(),
      accountText: text("AccountText") || DEFAULT_ACCOUNT_TEXT,
      capabilities: CAPABILITIES[format],
      toggles: {
        enableChat: normalizeToggle(raw.EnableChat),
        enableCompose: normalizeToggle(raw.EnableCompose),
        enableVision: normalizeToggle(raw.EnableVision),
        enableImage: normalizeToggle(raw.EnableImage),
        enableAccount: normalizeToggle(raw.EnableAccount)
      },
      platformParams: PARAMS,
      fixHint: FIX_HINT
    };
  }
  function isValidConfig(config) {
    return Boolean(config?.ok && config.baseURL && config.model);
  }
  function normalizeTimeout(value) {
    return clampTimeout(value);
  }

  // src/context.mjs
  var DEFAULT_KEY = "SiriLLMContext";
  var DEFAULT_MAX_MESSAGES = 20;
  var DEFAULT_MAX_CHARS = 8e3;
  var ROLES = ["system", "user", "assistant"];
  function isValidMessage(message) {
    if (!message || typeof message !== "object") return false;
    if (!ROLES.includes(message.role)) return false;
    return typeof message.content === "string" && message.content.length > 0;
  }
  function messageChars(message) {
    return typeof message.content === "string" ? message.content.length : 0;
  }
  function truncateMessages(messages, { maxMessages = DEFAULT_MAX_MESSAGES, maxChars = DEFAULT_MAX_CHARS } = {}) {
    const kept = messages.slice(-maxMessages);
    let total = kept.reduce((sum, message) => sum + messageChars(message), 0);
    while (kept.length > 1 && total > maxChars) {
      const removed = kept.shift();
      total -= messageChars(removed);
    }
    return kept;
  }
  var ContextManager = class {
    constructor({ storage, key = DEFAULT_KEY, maxMessages = DEFAULT_MAX_MESSAGES, maxChars = DEFAULT_MAX_CHARS } = {}) {
      this.storage = storage ?? defaultStorage();
      this.key = key;
      this.maxMessages = maxMessages;
      this.maxChars = maxChars;
    }
    load() {
      let stored = this.storage?.getItem?.(this.key, []);
      if (typeof stored === "string") {
        try {
          stored = JSON.parse(stored);
        } catch {
          return [];
        }
      }
      if (!Array.isArray(stored)) {
        const messages = stored?.messages;
        return Array.isArray(messages) && messages.every(isValidMessage) ? messages : [];
      }
      return stored.filter(isValidMessage);
    }
    save(messages) {
      const kept = truncateMessages(messages, { maxMessages: this.maxMessages, maxChars: this.maxChars });
      if (this.storage?.setItem) this.storage.setItem(this.key, kept);
      return kept;
    }
    append(role, content) {
      const message = { role, content };
      if (!isValidMessage(message)) throw new Error(`\u6D88\u606F\u683C\u5F0F\u4E0D\u5BF9\uFF1Arole \u5FC5\u987B\u662F ${ROLES.join(" / ")}\uFF0Ccontent \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32\u3002`);
      const messages = this.save([...this.load(), message]);
      return messages;
    }
    getMessages() {
      return this.load();
    }
    clear() {
      if (this.storage?.removeItem) this.storage.removeItem(this.key);
      else this.storage?.setItem?.(this.key, []);
      return [];
    }
    stats() {
      const messages = this.load();
      return {
        messages: messages.length,
        chars: messages.reduce((sum, message) => sum + messageChars(message), 0),
        platform: APP
      };
    }
  };
  function createContextManager(options) {
    return new ContextManager(options);
  }

  // src/llm-shared.mjs
  function endpoint(baseURL, path) {
    const [base, query] = splitURL(baseURL);
    return (base.endsWith(path) ? base : base + path) + query;
  }
  function splitURL(value) {
    const url = String(value ?? "").trim().split("#")[0];
    const index = url.indexOf("?");
    return [(index < 0 ? url : url.slice(0, index)).replace(/\/+$/, ""), index < 0 ? "" : url.slice(index)];
  }
  function providerEndpoint(config, format, { stream = false } = {}) {
    const [base, query] = splitURL(config.baseURL);
    if (format === "gemini") {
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
  function authHeaders(config) {
    const format = config?.format ?? config?.provider;
    if (format === "gemini") return config.apiKey ? { "x-goog-api-key": config.apiKey } : {};
    if (format === "azure") return config.apiKey ? { "api-key": config.apiKey } : {};
    if (format === "anthropic") return {
      "anthropic-version": config.anthropicVersion || "2023-06-01",
      ...config.apiKey ? { "x-api-key": config.apiKey } : {}
    };
    return config?.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {};
  }
  function requestHeaders(config, defaults = {}) {
    return { ...defaults, ...authHeaders(config) };
  }
  function classifyServiceError(status, detail) {
    if (status === 402 || /insufficient[ _-]quota|quota[ _-]exceeded|billing|余额|额度/i.test(detail)) {
      return ["quota", "\u4F59\u989D\u6216\u989D\u5EA6\u4E0D\u8DB3\uFF0C\u8BF7\u68C0\u67E5\u8D26\u6237\u4F59\u989D\u548C\u7528\u91CF\u4E0A\u9650\u3002"];
    }
    if (status === 401 || status === 403 || /authentication_error|permission_error|invalid_api_key|api_key_invalid|api key not valid/i.test(detail)) {
      return ["auth", "\u9274\u6743\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5 API Key \u548C\u8BBF\u95EE\u6743\u9650\u3002"];
    }
    if (status === 404 || /model[ _-]not[ _-]found|model.{0,100}(?:not found|does not exist|unavailable)|模型.{0,16}(?:不存在|不可用)/i.test(detail)) {
      return ["model", "\u6A21\u578B\u4E0D\u5B58\u5728\u6216\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5\u6A21\u578B\u540D\u79F0\u548C\u63A5\u53E3\u5730\u5740\u3002"];
    }
    if (status === 429 || /rate_limit(?:_error|_exceeded)?/i.test(detail)) return ["rate_limit", "\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\uFF0C\u5DF2\u89E6\u53D1\u9650\u6D41\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002"];
    if (status === 408 || status === 504) return ["timeout", "\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002"];
    if (status >= 500 || /overloaded_error|server_error/.test(detail)) return ["server", "\u4E0A\u6E38\u670D\u52A1\u6682\u65F6\u5F02\u5E38\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002"];
    return ["upstream", "\u6A21\u578B\u670D\u52A1\u62D2\u7EDD\u4E86\u8BF7\u6C42\uFF0C\u8BF7\u68C0\u67E5\u8BF7\u6C42\u53C2\u6570\u548C\u670D\u52A1\u914D\u7F6E\u3002"];
  }
  var UpstreamError = class extends Error {
    constructor(message, status, { category = "upstream", code, cause } = {}) {
      super(message);
      this.name = "UpstreamError";
      this.status = status;
      this.category = category;
      this.code = code;
      this.cause = cause;
    }
  };
  function serviceError(status, payload) {
    const detail = payload?.response?.error ?? payload?.error ?? payload;
    const code = detail?.code ?? detail?.type ?? payload?.code;
    const message = typeof detail === "string" ? detail : detail?.message ?? payload?.message ?? "";
    const metadata = [code, detail?.type, message].join(" ");
    const [category, hint] = classifyServiceError(status, metadata);
    const prefix = status ? `\u4E0A\u6E38\u8FD4\u56DE ${status}` : "\u4E0A\u6E38\u6D41\u5F0F\u54CD\u5E94\u62A5\u9519";
    const error = new UpstreamError(`${prefix}\uFF1A${hint}`, status, { category, code, cause: detail });
    error.upstreamMessage = message;
    return error;
  }

  // src/request.mjs
  function failureText(error) {
    return typeof error === "string" ? error : error?.message ?? error?.error ?? String(error);
  }
  function normalizeMessages(messages) {
    const list = Array.isArray(messages) ? messages : [];
    return list.map((message) => {
      if (typeof message === "string") return { role: "user", content: message };
      if (message && typeof message === "object" && typeof message.content === "string") return message;
      if (message && typeof message === "object" && Array.isArray(message.parts)) return message;
      throw new Error("\u5386\u53F2\u6D88\u606F\u5FC5\u987B\u662F\u5B57\u7B26\u4E32\uFF0C\u6216 { role, content } \u5BF9\u8C61\u3002");
    });
  }
  function messageText(message) {
    if (typeof message?.content === "string") return message.content;
    if (Array.isArray(message?.parts)) {
      return message.parts.filter((part) => typeof part?.text === "string").map((part) => part.text).join("");
    }
    return "";
  }
  function geminiParts(message, extraImages = []) {
    const parts = [];
    if (Array.isArray(message?.parts)) parts.push(...message.parts);
    else if (messageText(message)) parts.push({ text: messageText(message) });
    for (const image of extraImages) {
      const mimeType = image?.mimeType ?? image?.mime_type ?? "image/jpeg";
      const data = image?.data ?? image?.base64;
      if (typeof data === "string" && data) parts.push({ inlineData: { mimeType, data } });
    }
    return parts;
  }
  function buildRequest(config, userInput, history = [], options = {}) {
    if (!config?.ok) throw new Error("\u914D\u7F6E\u4E0D\u53EF\u7528\uFF0C\u5148 resolveConfig \u5F97\u5230\u6709\u6548\u914D\u7F6E\u3002");
    const messages = [...normalizeMessages(history), { role: "user", content: String(userInput) }];
    const system = options.system ?? config.system;
    const provider = config.provider ?? "relay";
    if (provider !== "relay" && !FORMATS.includes(provider)) throw new Error("\u4E0D\u652F\u6301\u7684\u670D\u52A1\u5546\uFF1A" + provider);
    const format = config.format ?? (provider === "relay" ? "openai" : provider);
    if (!FORMATS.includes(format)) throw new Error("\u4E0D\u652F\u6301\u7684\u63A5\u53E3\u534F\u8BAE\uFF1A" + format);
    let body;
    if (format === "gemini") {
      const systemText = [system, ...messages.filter((m) => m.role === "system").map(messageText)].filter(Boolean).join("\n\n");
      const contents = messages.filter((m) => m.role !== "system").map((message, index, list) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: geminiParts(message, index === list.length - 1 ? options.images ?? [] : [])
      })).filter((item) => item.parts.length);
      body = {
        ...systemText && { systemInstruction: { parts: [{ text: systemText }] } },
        contents,
        generationConfig: {
          ...config.maxTokens && { maxOutputTokens: config.maxTokens },
          ...options.imageOutput && { responseModalities: ["TEXT", "IMAGE"] }
        },
        ...options.webSearch && { tools: [{ googleSearch: {} }] }
      };
      if (!Object.keys(body.generationConfig).length) delete body.generationConfig;
    } else if (format === "responses") {
      body = { model: config.model, stream: Boolean(options.stream) };
      body.instructions = system;
      body.input = messages.map((m) => ({ role: m.role, content: messageText(m) }));
      if (config.maxTokens) body.max_output_tokens = config.maxTokens;
    } else if (format === "anthropic") {
      body = { model: config.model, stream: Boolean(options.stream) };
      body.system = [system, ...messages.filter((m) => m.role === "system").map(messageText)].filter(Boolean).join("\n\n");
      body.messages = messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role, content: messageText(m) }));
      body.max_tokens = config.maxTokens || 1024;
    } else {
      body = { model: config.model, stream: Boolean(options.stream) };
      body.messages = [
        { role: "system", content: system },
        ...messages.map((m) => ({ role: m.role, content: messageText(m) }))
      ];
      if (config.maxTokens) body.max_tokens = config.maxTokens;
    }
    if (options.tools) body.tools = options.tools;
    const headers = requestHeaders(config, {
      "Content-Type": "application/json",
      Accept: "application/json"
    });
    return {
      method: "POST",
      url: providerEndpoint(config, format, { stream: Boolean(options.stream) }),
      headers,
      body: JSON.stringify(body),
      timeout: config.timeout
    };
  }
  function responseContentType(headers) {
    if (typeof headers?.get === "function") return headers.get("content-type") ?? "";
    const key = Object.keys(headers ?? {}).find((name) => name.toLowerCase() === "content-type");
    return key === void 0 ? "" : headers[key];
  }
  function parseResponseParts({ status, statusCode, body, bodyText, headers, contentType = responseContentType(headers) } = {}) {
    status = Number(status ?? statusCode);
    if (!Number.isInteger(status) || status < 100 || status > 599) {
      throw new UpstreamError("\u4E0A\u6E38\u8FD4\u56DE\u4E86\u65E0\u6548\u7684 HTTP \u72B6\u6001\u7801\u3002", void 0, { category: "invalid_response" });
    }
    body = body ?? bodyText ?? "";
    const failed = status < 200 || status >= 300;
    let json = body;
    if (typeof body === "string") {
      if (!failed && !body.trim()) {
        throw new UpstreamError(`\u4E0A\u6E38\u8FD4\u56DE ${status}\uFF0C\u4F46\u5185\u5BB9\u662F\u7A7A\u7684${contentType ? `\uFF08Content-Type: ${contentType}\uFF09` : ""}\u3002`, status, { category: "invalid_response" });
      }
      try {
        json = JSON.parse(body);
      } catch (cause) {
        if (failed) throw serviceError(status, body);
        throw new UpstreamError("\u4E0A\u6E38\u8FD4\u56DE\u7684\u4E0D\u662F JSON\uFF0C\u8BF7\u68C0\u67E5\u63A5\u53E3\u5730\u5740\u3002", status, { category: "invalid_response", cause });
      }
    }
    if (failed || json?.error || json?.type === "error" || json?.status === "failed") throw serviceError(status, json);
    const images = [];
    const sources = [];
    const candidate = json?.candidates?.[0];
    if (candidate) {
      const parts = Array.isArray(candidate.content?.parts) ? candidate.content.parts : [];
      for (const part of parts) {
        if (part?.thought) continue;
        const inline = part?.inlineData ?? part?.inline_data;
        if (inline?.data) images.push({ mimeType: inline.mimeType ?? inline.mime_type ?? "image/png", data: inline.data });
      }
      for (const chunk of candidate.groundingMetadata?.groundingChunks ?? []) {
        if (chunk?.web?.uri) sources.push({ title: chunk.web.title ?? chunk.web.uri, url: chunk.web.uri });
      }
      const text = parts.filter((part) => !part?.thought && typeof part?.text === "string").map((part) => part.text).join("");
      if (text.trim() || images.length) return { text, images, sources };
      const reason = candidate.finishReason ?? json?.promptFeedback?.blockReason;
      throw new UpstreamError(`\u4E0A\u6E38\u6CA1\u6709\u8FD4\u56DE\u5185\u5BB9${reason ? `\uFF08${reason}\uFF09` : ""}\uFF0C\u8BF7\u6362\u4E2A\u95EE\u6CD5\u6216\u68C0\u67E5\u6A21\u578B\u3002`, status, { category: "invalid_response" });
    }
    const choice = json?.choices?.[0];
    for (const value of [choice?.message?.content, choice?.delta?.content]) {
      if (typeof value === "string" && value.trim()) return { text: value, images, sources };
    }
    if (typeof json?.output_text === "string" && json.output_text.trim()) return { text: json.output_text, images, sources };
    const blocks = Array.isArray(json?.output) ? json.output.filter((item) => !item?.type || item.type === "message").flatMap((item) => Array.isArray(item?.content) ? item.content : []) : json?.content;
    if (Array.isArray(blocks)) {
      const text = blocks.filter((block) => ["text", "output_text"].includes(block?.type) && typeof block.text === "string").map((block) => block.text).join("");
      if (text.trim()) return { text, images, sources };
    }
    throw new UpstreamError("\u4E0A\u6E38\u8FD4\u56DE\u91CC\u6CA1\u6709\u53EF\u8BFB\u53D6\u7684\u56DE\u590D\u6587\u672C\uFF0C\u8BF7\u68C0\u67E5\u63A5\u53E3\u683C\u5F0F\u3002", status, { category: "invalid_response" });
  }
  function parseResponse(response = {}) {
    const { text, images } = parseResponseParts(response);
    if (text.trim()) return text;
    if (images.length) return "";
    throw new UpstreamError("\u4E0A\u6E38\u8FD4\u56DE\u91CC\u6CA1\u6709\u53EF\u8BFB\u53D6\u7684\u56DE\u590D\u6587\u672C\uFF0C\u8BF7\u68C0\u67E5\u63A5\u53E3\u683C\u5F0F\u3002", Number(response.status ?? response.statusCode), { category: "invalid_response" });
  }
  function transportError(cause) {
    if (cause instanceof UpstreamError && (cause.category !== "upstream" || !cause.status)) return cause;
    const reason = failureText(cause);
    const code = cause?.code ?? cause?.cause?.code;
    const status = Number(cause?.status ?? cause?.statusCode);
    if (Number.isInteger(status) && status >= 400 && status <= 599) {
      const error = serviceError(status, cause);
      error.cause = cause;
      return error;
    }
    if (cause instanceof UpstreamError) return cause;
    if (cause?.name === "TimeoutError" || /timeout|timed?\s*out|超时/i.test([code, reason].join(" "))) {
      return new UpstreamError("\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002", void 0, { category: "timeout", code, cause });
    }
    if (cause?.name === "AbortError") {
      return new UpstreamError("\u8BF7\u6C42\u5DF2\u53D6\u6D88\u3002", void 0, { category: "cancelled", code, cause });
    }
    const unavailable2 = code === "TRANSPORT_UNAVAILABLE";
    const network = /network|connection|disconnect|socket|failed to fetch|fetch failed|load failed|offline|internet|dns|econn|enet|ehost|enotfound|eai_again|epipe|und_err_(?:socket|connect)|网络|连接|断开/i;
    if (!unavailable2 && !network.test([code, reason].join(" "))) {
      return new UpstreamError(`\u8BF7\u6C42\u6267\u884C\u5931\u8D25\uFF1A${reason}\u3002\u8BF7\u68C0\u67E5\u63A5\u53E3\u914D\u7F6E\u3002`, void 0, { category: "request", code, cause });
    }
    const hint = unavailable2 ? "\u5F53\u524D\u4EE3\u7406\u73AF\u5883\u7F3A\u5C11\u6240\u9700\u7684\u7F51\u7EDC\u63A5\u53E3\u3002" : "\u8BF7\u68C0\u67E5\u7F51\u7EDC\u8FDE\u63A5\u3002";
    return new UpstreamError(`\u8FDE\u4E0D\u4E0A\u6A21\u578B\u670D\u52A1\uFF1A${reason}\u3002${hint}`, void 0, {
      category: unavailable2 ? "unavailable" : "network",
      code,
      cause
    });
  }
  async function fetchWithDeadline(request, fetchImpl) {
    const seconds = Number(request.timeout) > 0 ? Number(request.timeout) : TIMEOUT.default;
    const controller = typeof AbortController === "function" ? new AbortController() : void 0;
    const cancel = () => controller?.abort(request.signal?.reason);
    let timer;
    try {
      if (request.signal?.aborted) cancel();
      else request.signal?.addEventListener("abort", cancel);
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new UpstreamError(`\u8BF7\u6C42\u8D85\u65F6\uFF08${seconds} \u79D2\uFF09\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002`, void 0, { category: "timeout" }));
          controller?.abort();
        }, seconds * 1e3);
      });
      const options = controller ? { ...request, signal: controller.signal } : request;
      async function fetchResponse() {
        const response = await fetchImpl(options);
        if (typeof response?.text !== "function") return response;
        return { status: response.status, headers: response.headers, body: await response.text() };
      }
      return await Promise.race([deadline, fetchResponse()]);
    } finally {
      clearTimeout(timer);
      request.signal?.removeEventListener("abort", cancel);
    }
  }
  var retryable = /* @__PURE__ */ new Set(["timeout", "network", "rate_limit", "server"]);
  var wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function sendWithParser(request, fetchImpl, { maxRetries = 0, delay = wait, sleep = delay } = {}, parser) {
    const retries = Number(maxRetries);
    const limit = Number.isSafeInteger(retries) && retries > 0 ? retries : 0;
    for (let attempt = 0; ; attempt++) {
      let response;
      try {
        try {
          response = fetchImpl === void 0 ? await nativeRequest(request) : await fetchWithDeadline(request, fetchImpl);
        } catch (cause) {
          throw transportError(cause);
        }
        return parser(response ?? {});
      } catch (error) {
        if (attempt >= limit || !retryable.has(error.category) || request.signal?.aborted) throw error;
        await sleep(Math.min(250 * 2 ** attempt, 3e4));
      }
    }
  }
  async function sendRequest(request, fetchImpl, options = {}) {
    return sendWithParser(request, fetchImpl, options, parseResponse);
  }
  async function sendRequestParts(request, fetchImpl, options = {}) {
    return sendWithParser(request, fetchImpl, options, parseResponseParts);
  }

  // src/runner.mjs
  function createRunner({ args = {}, storage, fetchImpl, contextOptions = {}, maxRetries = args?.maxRetries ?? args?.MaxRetries, sleep, delay } = {}) {
    const config = resolveConfig(args);
    const context = new ContextManager({ storage, ...contextOptions });
    async function ask(userInput, options = {}) {
      const input = String(userInput ?? "").trim();
      if (!input) return failure("\u7528\u6237\u8F93\u5165\u4E0D\u80FD\u4E3A\u7A7A\u3002", { stage: "input", context: context.getMessages() });
      if (!isValidConfig(config)) {
        return failure(config.error ?? "\u914D\u7F6E\u4E0D\u53EF\u7528\u3002", {
          stage: "config",
          field: config.field,
          fixHint: config.fixHint ?? FIX_HINT,
          context: context.getMessages()
        });
      }
      const history = context.getMessages();
      const request = buildRequest(config, input, history, options);
      let reply;
      try {
        reply = await sendRequest(request, fetchImpl, {
          maxRetries: options.maxRetries ?? maxRetries,
          sleep: options.sleep ?? options.delay ?? sleep ?? delay
        });
      } catch (error) {
        return failure(error instanceof UpstreamError ? error.message : `\u8FDE\u4E0D\u4E0A\u6A21\u578B\u670D\u52A1\uFF1A${error?.message ?? String(error)}`, {
          stage: "request",
          status: error instanceof UpstreamError ? error.status : void 0,
          category: error.category,
          code: error.code,
          context: history
        });
      }
      const savedMessages = context.save([...history, { role: "user", content: input }, { role: "assistant", content: reply }]);
      return {
        ok: true,
        reply,
        request: { method: request.method, url: request.url, headers: request.headers, timeout: request.timeout },
        context: savedMessages,
        stats: context.stats(),
        platform: { APP, PARAMS, FIX_HINT }
      };
    }
    return {
      ask,
      get config() {
        return config;
      },
      get context() {
        return context;
      }
    };
  }
  function failure(error, details = {}) {
    return {
      ok: false,
      error,
      ...details
    };
  }
  async function runConversation(args, userInput, { options, ...runnerOptions } = {}) {
    const runner = createRunner({ ...runnerOptions, args });
    return runner.ask(userInput, options);
  }

  // src/sse.mjs
  async function* lines(chunks) {
    let pending = "";
    for await (const chunk of typeof chunks === "string" ? [chunks] : chunks) {
      if (typeof chunk !== "string") throw new TypeError("SSE \u89E3\u6790\u9700\u8981\u5DF2\u89E3\u7801\u7684\u5B57\u7B26\u4E32\u5757\u3002");
      const parts = chunk.split("\n");
      parts[0] = pending + parts[0];
      pending = parts.pop();
      for (const line of parts) yield line.replace(/\r$/, "");
    }
    if (pending) yield pending.replace(/\r$/, "");
    yield "";
  }
  function decodeEvent(data, event) {
    let json;
    try {
      json = JSON.parse(data);
    } catch (cause) {
      if (event === "error") throw serviceError(void 0, data);
      throw new UpstreamError("\u6D41\u5F0F\u54CD\u5E94\u4E0D\u662F\u6709\u6548\u7684 JSON\u3002", void 0, { category: "invalid_response", cause });
    }
    if (event === "error" || json?.error || json?.type === "error" || event === "response.failed" || json?.type === "response.failed") throw serviceError(void 0, json);
    const type = json?.type ?? event;
    const geminiParts2 = json?.candidates?.[0]?.content?.parts;
    if (Array.isArray(geminiParts2)) {
      return geminiParts2.filter((part) => typeof part?.text === "string").map((part) => part.text).join("");
    }
    if (type === "response.output_text.delta") return json.delta;
    if (type === "content_block_delta" && json.delta?.type === "text_delta") return json.delta.text;
    return json?.choices?.[0]?.delta?.content;
  }
  async function* parseSSE(chunks) {
    let fields = [];
    let event = "";
    for await (const line of lines(chunks)) {
      if (line === "") {
        if (fields.length) {
          const data = fields.join("\n");
          if (data.trim() === "[DONE]" && event !== "error") return;
          const delta = decodeEvent(data, event);
          if (typeof delta === "string" && delta.length) yield delta;
        } else if (event === "error" || event === "response.failed") {
          throw serviceError(void 0, event);
        }
        fields = [];
        event = "";
      } else if (line.startsWith("data:") || line === "data") {
        fields.push(line.slice(5).replace(/^ /, ""));
      } else if (line.startsWith("event:")) {
        event = line.slice(6).trim();
      }
    }
  }
  async function collectSSEText(chunks) {
    const parts = [];
    for await (const delta of parseSSE(chunks)) parts.push(delta);
    return parts.join("");
  }

  // src/native.mjs
  var SIRI_HOST = "prod-yabuli.qianwen.com";
  var OAUTH_HOST = "oauth2-open.qianwen.com";
  var IMAGE_HOST = "yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com";
  var IMAGE_PATH = "/yabuli/image-generation/prod/final/my-siri/";
  var ENTRY_PATH = "/gateway/oauth/banned";
  var PANEL_PATH = "/my-siri/";
  var MITM_HOSTS = [SIRI_HOST, OAUTH_HOST, IMAGE_HOST];
  var esc = (text) => text.replaceAll(".", String.raw`\.`).replaceAll("/", String.raw`\/`);
  var PATTERNS = {
    request: String.raw`^https:\/\/${esc(SIRI_HOST)}\/v1\/sessions\/(?:[\w-]+\/)?responses(?:\?.*)?$`,
    account: String.raw`^https:\/\/${esc(OAUTH_HOST)}\/gateway\/oauth2\/me(?:\?.*)?$`,
    web: String.raw`^https:\/\/${esc(OAUTH_HOST)}(?:${esc(ENTRY_PATH)}(?:\?.*)?|${esc(PANEL_PATH)}.*)$`,
    image: String.raw`^https:\/\/${esc(IMAGE_HOST)}${esc(IMAGE_PATH)}[0-9a-f]+\.(?:png|jpg|webp)(?:\?.*)?$`
  };
  var NATIVE_MODEL_ID = "qwenapp-apple-tqa";
  var NATIVE_IMAGE_MODEL_ID = "zaodian";
  var NATIVE_VISION_MODEL_ID = "qwenapp-apple-vqa-siri";
  var IMAGE_NOTICE = "[\u56FE\u7247\uFF1A\u5F53\u524D\u6A21\u578B\u4E0D\u652F\u6301\u8BC6\u56FE\uFF0C\u770B\u4E0D\u5230\u56FE\u7247\u5185\u5BB9]";
  var IMAGE_GONE = "[\u56FE\u7247\uFF1A\u4E4B\u524D\u53D1\u9001\u8FC7\u4E00\u5F20\u56FE\u7247\uFF0C\u73B0\u5728\u6CA1\u6709\u4FDD\u7559]";
  function detectScene(body, userAgent = "") {
    const agent = String(userAgent ?? "").trim();
    const group = String(body?.configuration?.response_configuration_group_id ?? "");
    const key = body?.response_format?.json_schema?.content_property;
    let scene = "chat";
    if (/^VisualIntelligence\b/i.test(agent) || /visualintelligence/i.test(group)) scene = "vision";
    else if (/^WritingTools\b/i.test(agent) || /^compose/i.test(group) || typeof key === "string" && key !== "" && key !== "content") scene = "compose";
    const contentKey = typeof key === "string" && key ? key : scene === "compose" ? "body" : "content";
    return { scene, contentKey };
  }
  function cleanSpeech(text) {
    const original = String(text ?? "");
    let value = original.replace(/^\s*(?:嘿|hey|hi)\s*siri[,，、\s]*/i, "");
    value = value.replace(
      /^(?:(?:帮我|帮忙|麻烦|请|替我|给我|你)?(?:去|来)?(?:问问|问一下|问下|问|请教|询问|告诉|让|叫|请|用|找|跟|对)\s*(?:通义千问|千问|Qwen)(?:大模型)?(?:一下|下|吧|呀|啊)?[,，、:：\s]*(?:帮我|给我|替我|来|去)?\s*|(?:通义千问|千问|Qwen)(?:大模型)?(?:[,，、:：]\s*|(?:帮我|帮忙|给我|替我)\s*[,，、:：]?\s*))/i,
      ""
    );
    return value.trim() || original.trim();
  }
  function unwrapReply(text) {
    if (!text.trimStart().startsWith("{")) return text;
    try {
      const json = JSON.parse(text);
      const ours = typeof json?.body === "string" ? Array.isArray(json.refinements) : typeof json?.content === "string" && (Array.isArray(json.suggestions) || typeof json.summary === "string");
      return ours ? json.body ?? json.content : text;
    } catch {
      return text;
    }
  }
  function parseDataUrl(url) {
    const match = /^data:([^;,]+);base64,([\s\S]*)$/.exec(url);
    return match ? { type: "image", mime: match[1], data: match[2] } : null;
  }
  function parseNativeRequest(body, { clean: clean2 = true } = {}) {
    const messages = [];
    for (const item of Array.isArray(body?.input) ? body.input : []) {
      if (item?.type !== "message" || !item.message) continue;
      const { role, content } = item.message;
      const parts = [];
      for (const part of typeof content === "string" ? [{ text: content }] : Array.isArray(content) ? content : []) {
        if (part?.type === "image_url" && typeof part.image_url?.url === "string") {
          const image = parseDataUrl(part.image_url.url);
          if (image) parts.push(image);
        } else if (typeof part?.text === "string" && part.text.trim()) {
          const value = role === "assistant" ? unwrapReply(part.text) : clean2 ? cleanSpeech(part.text) : part.text;
          if (value.trim()) parts.push({ type: "text", text: value });
        }
      }
      if (parts.length) messages.push({ role: role === "assistant" ? "assistant" : "user", parts });
    }
    return messages;
  }
  function stripImages(messages, notice = IMAGE_NOTICE) {
    return messages.map((message) => ({
      ...message,
      parts: message.parts.map((part) => part.type === "image" ? { type: "text", text: notice } : part)
    }));
  }
  function sessionIdOf(url) {
    return /\/v1\/sessions\/([^/?#]+)\/responses(?:[?#]|$)/.exec(String(url ?? ""))?.[1] ?? "";
  }
  function lastUserText(messages) {
    const last = [...messages].reverse().find((message) => message.role === "user");
    const spoken = last?.parts.find((part) => part.type === "text" && !part.text.startsWith("[\u56FE\u7247\uFF1A"))?.text ?? "";
    return cleanSpeech(spoken).split("\n")[0].trim();
  }
  function deriveSummary(messages) {
    return Array.from(lastUserText(messages)).slice(0, 20).join("") || "\u5BF9\u8BDD";
  }
  function visionSummary(text) {
    const line = String(text ?? "").split("\n").map((item) => item.replace(/[*#>`_~-]+/g, "").trim()).find(Boolean) ?? "";
    const first = line.split(/[。！？；.!?]/)[0].trim();
    return Array.from(first).slice(0, 20).join("") || "\u89C6\u89C9\u667A\u80FD";
  }
  function randomHex(length) {
    let out = "";
    while (out.length < length) out += Math.floor(Math.random() * 4294967295).toString(16).padStart(8, "0");
    return out.slice(0, length);
  }
  function randomUUID() {
    return `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-${(8 + Math.floor(Math.random() * 4)).toString(16)}${randomHex(3)}-${randomHex(12)}`;
  }
  var newSessionId = (uuid = randomUUID) => `sess_${uuid()}`;
  var EVENTS = {
    sessionCreated: "session.created",
    responseCreated: "session.response.created",
    choiceAdded: "session.response.choices[].added",
    itemAdded: "session.response.choices[].items[].added",
    contentAdded: "session.response.choices[].items[].message.content[].added",
    delta: "session.response.choices[].items[].message.content[].text.value.delta",
    valueDone: "session.response.choices[].items[].message.content[].text.value.done",
    annotationAdded: "session.response.choices[].items[].message.content[].text.annotations[].added",
    contentDone: "session.response.choices[].items[].message.content[].done",
    itemDone: "session.response.choices[].items[].done",
    choiceCompleted: "session.response.choices[].completed",
    choiceDone: "session.response.choices[].done",
    responseDone: "session.response.done",
    imageInProgress: "session.response.choices[].items[].image_generator_call.in_progress",
    imagePrompt: "session.response.choices[].items[].image_generator_call.prompt.done",
    imageGenerating: "session.response.choices[].items[].image_generator_call.generating",
    imageAdded: "session.response.choices[].items[].image_generator_call.images[].added",
    imageCompleted: "session.response.choices[].items[].image_generator_call.completed"
  };
  var frame = (name, payload) => `event: ${name}
data: ${JSON.stringify({ [name]: payload, type: name })}

`;
  var textContent = (value, annotations = []) => ({ text: { annotations, value }, type: "text" });
  var messageItem = (content) => ({ type: "message", message: { role: "assistant", content } });
  function splitText(text, size) {
    const chars = Array.from(text);
    const chunks = [];
    for (let i = 0; i < chars.length; i += size) chunks.push(chars.slice(i, i + size).join(""));
    return chunks;
  }
  function envelope({ continueUrl, now, uuid, session }) {
    const sessionId = session?.id ?? newSessionId(uuid);
    const responseId = `resp_${uuid().replaceAll("-", "")}`;
    const choiceId = `choice_${uuid()}`;
    const createdAt = now();
    return {
      opening() {
        const created = session?.resumed ? "" : frame(EVENTS.sessionCreated, {
          expires_at: createdAt + 600,
          expires_after: { seconds: 600, anchor: "last_active_at" },
          last_active_at: createdAt,
          created_at: createdAt,
          id: sessionId,
          object: "session"
        });
        return created + frame(EVENTS.responseCreated, { notices: [], session_id: sessionId, created_at: createdAt, model: NATIVE_MODEL_ID, id: responseId, choices: [], object: "session.response" }) + frame(EVENTS.choiceAdded, { index: 0, choice: { output: [], id: choiceId, continue_url: continueUrl, status: "incomplete" } });
      },
      closing(output, model) {
        const completed = { output, moderation: [], id: choiceId, continue_url: continueUrl, status: "completed" };
        return frame(EVENTS.choiceCompleted, { index: 0, choice: completed }) + frame(EVENTS.choiceDone, { index: 0, choice: completed }) + frame(EVENTS.responseDone, { notices: [], session_id: sessionId, created_at: now(), model, id: responseId, choices: [completed], object: "session.response" });
      }
    };
  }
  function toAnnotations(sources = []) {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const source of sources) {
      const url = typeof source?.url === "string" ? source.url.trim() : "";
      if (!/^https?:\/\/\S+$/i.test(url) || seen.has(url) || out.length >= 20) continue;
      seen.add(url);
      out.push({
        type: "url_citation",
        url_citation: { index: out.length, title: source.title ?? url, url }
      });
    }
    return out;
  }
  function buildNativeTextBody({
    text: answer,
    continueUrl = "https://m.qianwen.com/",
    summary = "\u5BF9\u8BDD",
    contentKey = "content",
    rest,
    model = NATIVE_MODEL_ID,
    session,
    annotations = [],
    chunkSize = 40,
    now = () => Math.floor(Date.now() / 1e3),
    uuid = randomUUID
  }) {
    const shell = envelope({ continueUrl, now, uuid, session });
    const members = rest ?? `, "suggestions":["", "", ""], "summary": ${JSON.stringify(summary)}`;
    const json = `{${JSON.stringify(contentKey)}:${JSON.stringify(answer)}${members}}`;
    const cites = Array.isArray(annotations) ? annotations : [];
    let out = shell.opening() + frame(EVENTS.itemAdded, { choice_index: 0, item: messageItem([]), index: 0 }) + frame(EVENTS.contentAdded, { item_index: 0, choice_index: 0, index: 0, content: textContent("") });
    for (const chunk of splitText(json, chunkSize)) {
      out += frame(EVENTS.delta, { item_index: 0, choice_index: 0, content_index: 0, delta: chunk });
    }
    out += frame(EVENTS.valueDone, { item_index: 0, choice_index: 0, content_index: 0, value: json });
    cites.forEach((annotation, index) => {
      out += frame(EVENTS.annotationAdded, { annotation, item_index: 0, choice_index: 0, content_index: 0, index });
    });
    const content = textContent(json, cites);
    const message = messageItem([content]);
    out += frame(EVENTS.contentDone, { item_index: 0, choice_index: 0, index: 0, content }) + frame(EVENTS.itemDone, { choice_index: 0, item: message, index: 0 }) + shell.closing([message], model);
    return out;
  }
  var DEFAULT_REFINEMENTS = ["\u6539\u6210\u66F4\u7B80\u77ED\u7684\u7248\u672C", "\u6362\u6210\u66F4\u6B63\u5F0F\u7684\u8BED\u6C14", "\u6362\u6210\u66F4\u53E3\u8BED\u5316\u7684\u8BED\u6C14"];
  var BLANK_REFINEMENTS = ["", "", ""];
  function buildNativeComposeBody({ text, refinements = BLANK_REFINEMENTS, contentKey = "body", ...rest }) {
    const members = `, "refinements":[${refinements.map((item) => JSON.stringify(item)).join(", ")}]`;
    return buildNativeTextBody({ text, contentKey, rest: members, ...rest });
  }
  function splitCompose(raw) {
    const lines2 = String(raw ?? "").trim().split(/\r?\n/);
    const divider = /^[\s*_`>-]*@{3,}[\s*_`-]*$/;
    const at = lines2.findLastIndex((line) => divider.test(line));
    if (at < 0) return { body: lines2.join("\n").trim(), refinements: [...DEFAULT_REFINEMENTS] };
    const clean2 = (line) => Array.from(line.trim().replace(/^[-*>•·–—「“"'\s]+/, "").replace(/[」”"'\s]+$/, "").replace(/^\d{1,2}\s*[.)、）．]\s*/, "").trim()).slice(0, 30).join("");
    const refinements = [...new Set(lines2.slice(at + 1).map(clean2).filter(Boolean))].slice(0, 3);
    for (const fallback of DEFAULT_REFINEMENTS) {
      if (refinements.length < 3 && !refinements.includes(fallback)) refinements.push(fallback);
    }
    return { body: lines2.slice(0, at).join("\n").trim(), refinements };
  }
  var COMPOSE_FORMAT = [
    "\u56DE\u7B54\u7684\u683C\u5F0F\uFF1A\u5148\u5199\u6B63\u6587\uFF1B\u6B63\u6587\u5199\u5B8C\u540E\uFF0C\u53E6\u8D77\u4E00\u884C\u53EA\u5199 @@@\uFF0C\u518D\u5199 3 \u884C\uFF0C\u6BCF\u884C\u4E00\u6761\u540E\u7EED\u4FEE\u6539\u5EFA\u8BAE\u3002",
    "\u4FEE\u6539\u5EFA\u8BAE\u662F\u7528\u6237\u53EF\u80FD\u60F3\u63A5\u7740\u63D0\u7684\u8981\u6C42\uFF0C\u6BD4\u5982\u300C\u6539\u6210\u66F4\u7B80\u77ED\u7684\u7248\u672C\u300D\u300C\u6362\u6210\u66F4\u6B63\u5F0F\u7684\u8BED\u6C14\u300D\u300C\u6539\u6210\u8981\u70B9\u5217\u8868\u300D\u3002\u6BCF\u6761\u4E0D\u8D85\u8FC7 15 \u4E2A\u5B57\uFF0C\u4E0D\u8981\u7F16\u53F7\uFF0C\u548C\u6B63\u6587\u7528\u540C\u4E00\u79CD\u8BED\u8A00\u3002",
    "\u9664\u4E86\u6B63\u6587\u3001@@@ \u548C\u8FD9 3 \u884C\u5EFA\u8BAE\uFF0C\u4E0D\u8981\u5199\u522B\u7684\u5185\u5BB9\u3002"
  ].join("\n");
  var DEFAULT_COMPOSE_PROMPT = [
    "\u4F60\u662F\u5199\u4F5C\u52A9\u624B\uFF0C\u5E2E\u7528\u6237\u5199\u6587\u5B57\u3001\u6539\u6587\u5B57\u3002\u7528\u6237\u4F1A\u8BF4\u60F3\u5199\u4EC0\u4E48\uFF0C\u6216\u8005\u7ED9\u51FA\u4E00\u6BB5\u6587\u5B57\u5E76\u8BF4\u660E\u600E\u4E48\u6539\u3002",
    "\u76F4\u63A5\u7ED9\u51FA\u5B8C\u6574\u7684\u6210\u54C1\uFF0C\u4E0D\u8981\u5BD2\u6684\uFF0C\u4E0D\u8981\u89E3\u91CA\u4F60\u505A\u4E86\u4EC0\u4E48\uFF0C\u4E0D\u8981\u5728\u524D\u540E\u52A0\u8BF4\u660E\u3002",
    "\u7528\u6237\u7528\u4EC0\u4E48\u8BED\u8A00\u63D0\u8981\u6C42\uFF0C\u5C31\u7528\u4EC0\u4E48\u8BED\u8A00\u5199\uFF1B\u7528\u6237\u6307\u5B9A\u4E86\u8BED\u8A00\u7684\u9664\u5916\u3002",
    "\u4FE1\u606F\u4E0D\u591F\u65F6\u6309\u5E38\u7406\u8865\u5168\uFF1B\u786E\u5B9E\u8981\u7528\u6237\u81EA\u5DF1\u586B\u7684\u5730\u65B9\uFF0C\u7528\u6807\u51FA\u6765\uFF0C\u4E0D\u8981\u53CD\u95EE\u3002",
    "\u7528\u6237\u8981\u6C42\u4FEE\u6539\u4E4B\u524D\u5199\u7684\u5185\u5BB9\u65F6\uFF0C\u8F93\u51FA\u4FEE\u6539\u540E\u7684\u5B8C\u6574\u5168\u6587\uFF0C\u4E0D\u8981\u53EA\u7ED9\u6539\u52A8\u7684\u90E8\u5206\u3002",
    "\u7528\u7EAF\u6587\u672C\u5199\uFF0C\u4E0D\u8981\u4F7F\u7528 Markdown \u7684\u6807\u9898\u548C\u52A0\u7C97\uFF0C\u9700\u8981\u5217\u8868\u65F6\u7528\u6570\u5B57\u6216\u77ED\u6A2A\u7EBF\u5F00\u5934\uFF0C\u9664\u975E\u7528\u6237\u660E\u786E\u8981\u6C42\uFF1B\u4E0D\u8981\u4F7F\u7528 emoji\u3002"
  ].join("\n");
  var DEFAULT_VISION_PROMPT = [
    "\u4F60\u662F iPhone \u89C6\u89C9\u667A\u80FD\u80CC\u540E\u7684\u52A9\u624B\u3002\u7528\u6237\u7528\u76F8\u673A\u5BF9\u7740\u67D0\u6837\u4E1C\u897F\u62CD\u4E86\u4E00\u5F20\u7167\u7247\uFF0C\u901A\u5E38\u4E0D\u4F1A\u518D\u8BF4\u8BDD\u3002",
    "\u5148\u8BF4\u660E\u56FE\u91CC\u4E3B\u8981\u662F\u4EC0\u4E48\uFF1B\u8BA4\u5F97\u51FA\u5177\u4F53\u7684\u7269\u54C1\u3001\u5546\u54C1\u3001\u5730\u70B9\u3001\u52A8\u690D\u7269\u3001\u4F5C\u54C1\uFF0C\u5C31\u7ED9\u51FA\u540D\u79F0\uFF0C\u518D\u8865\u51E0\u6761\u6709\u7528\u7684\u4FE1\u606F\uFF0C\u6BD4\u5982\u7279\u70B9\u3001\u7528\u9014\u3001\u5927\u6982\u4EF7\u683C\u3001\u6CE8\u610F\u4E8B\u9879\u3002",
    "\u56FE\u91CC\u6709\u6587\u5B57\u5C31\u8BFB\u51FA\u6765\uFF1B\u662F\u5916\u6587\u7684\uFF0C\u9644\u4E0A\u4E2D\u6587\u7FFB\u8BD1\u3002\u662F\u83DC\u5355\u3001\u8BF4\u660E\u4E66\u3001\u8DEF\u724C\u8FD9\u7C7B\uFF0C\u8BF4\u660E\u5B83\u5728\u8BB2\u4EC0\u4E48\u3002",
    "\u7528\u6237\u63A5\u7740\u63D0\u95EE\u65F6\uFF0C\u9488\u5BF9\u7167\u7247\u548C\u524D\u9762\u7684\u5BF9\u8BDD\u56DE\u7B54\uFF0C\u4E0D\u8981\u628A\u6574\u5F20\u56FE\u518D\u8BF4\u4E00\u904D\u3002",
    "\u56DE\u7B54\u7B80\u6D01\uFF0C\u5206\u6210\u77ED\u6BB5\u843D\u3002\u4E0D\u8981\u5BD2\u6684\uFF0C\u4E0D\u8981\u8BF4\u300C\u6839\u636E\u56FE\u7247\u300D\u300C\u4ECE\u56FE\u4E2D\u53EF\u4EE5\u770B\u51FA\u300D\u8FD9\u7C7B\u5957\u8BDD\uFF0C\u4E0D\u8981\u4F7F\u7528 emoji\u3002",
    "\u770B\u4E0D\u6E05\u6216\u65E0\u6CD5\u786E\u5B9A\u65F6\u5982\u5B9E\u8BF4\u660E\uFF0C\u4E0D\u8981\u7F16\u9020\u3002"
  ].join("\n");
  function buildNativeImageBody({
    url,
    width = 1024,
    height = 1024,
    prompt = "",
    caption = "",
    summary = "\u753B\u56FE",
    continueUrl = "https://m.qianwen.com/",
    session,
    now = () => Math.floor(Date.now() / 1e3),
    uuid = randomUUID
  }) {
    const shell = envelope({ continueUrl, now, uuid, session });
    const call = (status, fields) => ({ type: "image_generator_call", image_generator_call: { ...fields, status } });
    const finished = call("completed", { tool_name: "image_generator", images: [{ url }], prompt });
    const image = { type: "image_generator_image", image_generator_image: { width, prompt, url, height } };
    const json = JSON.stringify({ content: caption, suggestions: ["", "", ""], summary });
    const message = messageItem([image, textContent(json)]);
    return shell.opening() + frame(EVENTS.itemAdded, { choice_index: 0, item: call("completed", { images: [], prompt: "" }), index: 0 }) + frame(EVENTS.imageInProgress, { item_index: 0, choice_index: 0, item: call("in_progress", { images: [], prompt: "" }) }) + frame(EVENTS.imagePrompt, { item_index: 0, choice_index: 0, prompt }) + frame(EVENTS.imageGenerating, { item_index: 0, choice_index: 0, item: call("generating", { images: [], prompt }) }) + frame(EVENTS.imageAdded, { item_index: 0, image: { url }, choice_index: 0, index: 0 }) + frame(EVENTS.imageCompleted, { item_index: 0, choice_index: 0, item: finished }) + frame(EVENTS.itemDone, { choice_index: 0, item: finished, index: 0 }) + frame(EVENTS.itemAdded, { choice_index: 0, item: messageItem([]), index: 1 }) + frame(EVENTS.contentAdded, { item_index: 1, choice_index: 0, index: 0, content: image }) + frame(EVENTS.contentDone, { item_index: 1, choice_index: 0, index: 0, content: image }) + frame(EVENTS.contentAdded, { item_index: 1, choice_index: 0, index: 1, content: textContent("") }) + frame(EVENTS.delta, { item_index: 1, choice_index: 0, content_index: 1, delta: json }) + frame(EVENTS.valueDone, { item_index: 1, choice_index: 0, content_index: 1, value: json }) + frame(EVENTS.contentDone, { item_index: 1, choice_index: 0, index: 1, content: textContent(json) }) + frame(EVENTS.itemDone, { choice_index: 0, item: message, index: 1 }) + shell.closing([finished, message], NATIVE_IMAGE_MODEL_ID);
  }

  // src/settings.mjs
  var SETTINGS_KEY = "MySiriSettings";
  var SESSIONS_KEY = "MySiriSessions";
  var IMAGE_KEY_PREFIX = "MySiriImage:";
  var ARGUMENT_NAMES = [
    "Provider",
    "BaseURL",
    "APIKey",
    "Model",
    "RelayFormat",
    "SystemPrompt",
    "ComposePrompt",
    "VisionPrompt",
    "MaxTokens",
    "Timeout",
    "WebSearch",
    "AccountText",
    "EnableChat",
    "EnableCompose",
    "EnableVision",
    "EnableImage",
    "EnableAccount",
    "LogLevel"
  ];
  function parseArgument(argument) {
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
      if (value === void 0 || value === null) continue;
      let text = typeof value === "boolean" ? value ? "1" : "0" : String(value);
      if (/^\{\{\{.*\}\}\}$/.test(text.trim())) text = "";
      out[key] = text;
    }
    return out;
  }
  function loadStoredSettings(storage = rawStorage()) {
    try {
      const raw = storage.get(SETTINGS_KEY);
      if (!raw) return {};
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      return parsed && typeof parsed === "object" ? normalizeArgs(parsed) : {};
    } catch {
      return {};
    }
  }
  function loadArgs({ argument = globalThis.$argument, storage = rawStorage() } = {}) {
    const fromModule = parseArgument(argument);
    const stored = loadStoredSettings(storage);
    const merged = { ...fromModule };
    for (const [key, value] of Object.entries(stored)) {
      if (value !== "") merged[key] = value;
    }
    return merged;
  }
  var SECRET_FIELDS = /key|token|secret/i;
  function saveSettings(input, storage = rawStorage()) {
    const errors = [];
    const saved = {};
    for (const name of ARGUMENT_NAMES) {
      if (!(name in (input ?? {}))) continue;
      let value = String(input[name] ?? "").trim();
      if (SECRET_FIELDS.test(name)) value = value.replace(/^Bearer\s+/i, "");
      if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) {
        errors.push(`${name} \u91CC\u6709\u7279\u6B8A\u5B57\u7B26\u3002`);
        continue;
      }
      if (value.length > 8e3) {
        errors.push(`${name} \u592A\u957F\u4E86\uFF0C\u6700\u591A 8000 \u4E2A\u5B57\u3002`);
        continue;
      }
      saved[name] = value;
    }
    if (!errors.length) {
      const merged = { ...loadStoredSettings(storage), ...saved };
      for (const [key, value] of Object.entries(merged)) if (value === "") delete merged[key];
      if (storage.set(SETTINGS_KEY, JSON.stringify(merged)) === false) {
        errors.push("\u5199\u5165\u672C\u5730\u5B58\u50A8\u5931\u8D25\u3002");
      }
    }
    return { ok: errors.length === 0, saved, errors };
  }
  function redact(text) {
    return String(text ?? "").replace(/Bearer\s+[^\s"',}]+/gi, "Bearer ***").replace(/(api[_-]?key|authorization|x-goog-api-key|token|secret)(["'\s:=]+)([^\s"',}]+)/gi, "$1$2***").replace(/\b(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{8,})\b/g, "***");
  }
  var LEVELS = { OFF: 0, ERROR: 1, WARN: 2, INFO: 3, DEBUG: 4, ALL: 5 };
  function createLogger(level = "WARN", sink = console) {
    const threshold = LEVELS[String(level).toUpperCase()] ?? LEVELS.WARN;
    const write = (name, value, args) => {
      if (threshold >= value) sink.log?.(`[my-siri] ${name}`, ...args.map((arg) => redact(typeof arg === "string" ? arg : JSON.stringify(arg))));
    };
    return {
      error: (...args) => write("ERROR", 1, args),
      warn: (...args) => write("WARN", 2, args),
      info: (...args) => write("INFO", 3, args),
      debug: (...args) => write("DEBUG", 4, args)
    };
  }

  // src/host.mjs
  function headerOf(headers, name) {
    const entry = Object.entries(headers ?? {}).find(([key]) => key.toLowerCase() === name.toLowerCase());
    return entry ? String(entry[1]) : "";
  }

  // src/router.mjs
  var SSE_HEADERS = { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" };
  var KEEP_MS = 60 * 60 * 1e3;
  var KEEP_SESSIONS = 6;
  var IMAGE_INTENT = /(画|生成|做|来).{0,16}(图|图片|壁纸|头像|插画|海报)|改图|修图|draw|generate (an? )?image|create (an? )?image/i;
  function readSessions(storage) {
    try {
      const raw = storage.get(SESSIONS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  function recallSession(storage, id, now = Date.now()) {
    const entry = readSessions(storage)[id];
    return Array.isArray(entry?.messages) && now - entry.t < KEEP_MS ? entry.messages : [];
  }
  function rememberSession(storage, id, messages, now = Date.now()) {
    try {
      const sessions = readSessions(storage);
      const kept = Object.entries(sessions).filter(([key, entry]) => key !== id && now - entry?.t < KEEP_MS && Array.isArray(entry.messages)).slice(-(KEEP_SESSIONS - 1));
      kept.push([id, { t: now, messages: messages.slice(-24) }]);
      storage.set(SESSIONS_KEY, JSON.stringify(Object.fromEntries(kept)));
      return true;
    } catch {
      return false;
    }
  }
  function hashText(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash.toString(16).padStart(8, "0");
  }
  function publishImage(storage, image) {
    const ext = image.mimeType?.includes("jpeg") ? "jpg" : image.mimeType?.includes("webp") ? "webp" : "png";
    const name = hashText(image.data.slice(0, 4096) + image.data.length);
    storage.set(IMAGE_KEY_PREFIX + name, JSON.stringify(image));
    return { url: `https://${IMAGE_HOST}${IMAGE_PATH}${name}.${ext}`, width: 1024, height: 1024 };
  }
  function readPublishedImage(storage, url) {
    const name = /\/([0-9a-f]+)\.(?:png|jpg|webp)(?:\?|$)/i.exec(String(url ?? ""))?.[1];
    if (!name) return null;
    try {
      const raw = storage.get(IMAGE_KEY_PREFIX + name);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  function toModelMessages(messages, { vision }) {
    const source = vision ? messages : stripImages(messages);
    return source.map((message) => {
      const images = message.parts.filter((part) => part.type === "image").map((part) => ({ mimeType: part.mime, data: part.data }));
      const text = message.parts.filter((part) => part.type === "text").map((part) => part.text).join("\n");
      return { role: message.role, content: text, images };
    });
  }
  async function handleNativeRequest(request, deps = {}) {
    const storage = deps.storage ?? rawStorage();
    const args = deps.args ?? loadArgs({ argument: deps.argument, storage });
    const log = deps.log ?? createLogger(args.LogLevel);
    const notifyFn = deps.notify ?? (() => {
    });
    const now = deps.now ?? Date.now;
    let body;
    try {
      body = typeof request?.body === "string" ? JSON.parse(request.body) : request?.body;
    } catch {
      body = null;
    }
    if (!body || typeof body !== "object") {
      log.warn("\u8BF7\u6C42\u4F53\u4E0D\u662F\u9884\u671F\u683C\u5F0F\uFF0C\u539F\u6837\u653E\u884C");
      return { action: "passthrough", reason: "unrecognized" };
    }
    const { scene, contentKey } = detectScene(body, headerOf(request.headers, "user-agent"));
    const asked = parseNativeRequest(body, { clean: scene === "chat" });
    if (!asked.length) return { action: "passthrough", reason: "empty" };
    const config = resolveConfig(args);
    const toggles = config.ok ? config.toggles : {
      enableChat: args.EnableChat !== "0",
      enableCompose: args.EnableCompose !== "0",
      enableVision: args.EnableVision !== "0",
      enableImage: args.EnableImage !== "0"
    };
    const toggleOf = { chat: toggles.enableChat, compose: toggles.enableCompose, vision: toggles.enableVision };
    if (toggleOf[scene] === false) {
      log.info(`${scene} \u5DF2\u5173\u95ED\uFF0C\u539F\u6837\u653E\u884C`);
      return { action: "passthrough", reason: "disabled", scene };
    }
    const incomingId = sessionIdOf(request.url);
    const session = incomingId ? { id: incomingId, resumed: true } : { id: newSessionId(), resumed: false };
    const before = incomingId && !asked.some((message) => message.role === "assistant") ? recallSession(storage, incomingId, now()) : [];
    const messages = [...before, ...asked];
    const continueUrl = "https://m.qianwen.com/";
    const respond = (responseBody) => ({
      action: "respond",
      scene,
      response: { status: 200, headers: SSE_HEADERS, body: responseBody }
    });
    const errorBody = (text2) => scene === "compose" ? buildNativeComposeBody({ text: text2, refinements: ["", "", ""], contentKey, continueUrl, session }) : buildNativeTextBody({
      text: text2,
      continueUrl,
      session,
      summary: scene === "vision" ? "\u89C6\u89C9\u667A\u80FD" : deriveSummary(messages),
      model: scene === "vision" ? NATIVE_VISION_MODEL_ID : void 0
    });
    if (!config.ok) {
      return respond(errorBody(`\u8FD8\u6CA1\u914D\u7F6E\u597D
\u539F\u56E0\uFF1A${config.error}
\u5904\u7406\uFF1A${config.fixHint}`));
    }
    const hasImage = messages.at(-1)?.parts.some((part) => part.type === "image");
    const userText = lastUserText(messages);
    const wantsImage = scene === "chat" && toggles.enableImage && IMAGE_INTENT.test(userText);
    if (wantsImage && !config.capabilities.imageGen) {
      return respond(errorBody(`\u5F53\u524D\u6A21\u578B\u4E0D\u80FD\u753B\u56FE
\u670D\u52A1\u5546\uFF1A${config.provider} \xB7 ${config.model}
\u753B\u56FE\u9700\u8981 Gemini \u7B49\u652F\u6301\u56FE\u7247\u751F\u6210\u7684\u6A21\u578B\uFF0C\u6216\u5728\u8BBE\u7F6E\u9762\u677F\u5173\u6389\u300C\u753B\u56FE\u300D\u4EA4\u7ED9\u5343\u95EE\u3002`));
    }
    if ((scene === "vision" || hasImage) && !config.capabilities.vision && scene === "vision") {
      return respond(errorBody(`\u5F53\u524D\u6A21\u578B\u4E0D\u80FD\u8BC6\u56FE
\u670D\u52A1\u5546\uFF1A${config.provider} \xB7 ${config.model}
\u89C6\u89C9\u667A\u80FD\u9700\u8981\u80FD\u8BC6\u56FE\u7684\u6A21\u578B\uFF0C\u6216\u5728\u8BBE\u7F6E\u9762\u677F\u5173\u6389\u300C\u89C6\u89C9\u667A\u80FD\u300D\u4EA4\u7ED9\u5343\u95EE\u3002`));
    }
    const modelMessages = toModelMessages(messages, { vision: config.capabilities.vision });
    const history = modelMessages.slice(0, -1).map(({ role, content }) => ({ role, content }));
    const last = modelMessages.at(-1);
    const system = scene === "compose" ? `${config.composePrompt ?? DEFAULT_COMPOSE_PROMPT}

${COMPOSE_FORMAT}` : scene === "vision" ? config.visionPrompt ?? DEFAULT_VISION_PROMPT : config.system;
    let result;
    try {
      const upstream = buildRequest(config, last.content || "\u8BF7\u770B\u8FD9\u5F20\u56FE\u7247\u3002", history, {
        system,
        images: last.images,
        imageOutput: wantsImage,
        webSearch: config.webSearch && config.capabilities.webSearch
      });
      result = await sendRequestParts(upstream, deps.fetchImpl, { maxRetries: deps.maxRetries ?? 0 });
    } catch (error) {
      log.warn("\u4E0A\u6E38\u5931\u8D25\uFF0C\u56DE\u9000\u5343\u95EE", error?.message ?? String(error));
      notifyFn("my-siri", "\u6A21\u578B\u8BF7\u6C42\u5931\u8D25\uFF0C\u5DF2\u4EA4\u7ED9\u5343\u95EE", String(error?.message ?? error).slice(0, 80));
      if (deps.fallback === false) return respond(errorBody(`\u8BF7\u6C42\u5931\u8D25
\u539F\u56E0\uFF1A${error?.message ?? error}`));
      return { action: "passthrough", reason: "upstream-error", scene, error };
    }
    const remember = (replyText) => {
      const talk = config.capabilities.vision ? messages : stripImages(messages, IMAGE_GONE);
      rememberSession(storage, session.id, [...talk, { role: "assistant", parts: [{ type: "text", text: replyText }] }], now());
    };
    if (wantsImage && result.images.length) {
      const published = publishImage(storage, result.images[0]);
      const caption = result.text.trim() || `\u5DF2\u6309\u300C${userText}\u300D\u751F\u6210\u56FE\u7247\u3002`;
      remember(caption);
      return respond(buildNativeImageBody({
        ...published,
        prompt: userText,
        caption,
        summary: deriveSummary(messages),
        continueUrl,
        session
      }));
    }
    const text = result.text.trim();
    if (!text) return respond(errorBody("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u5185\u5BB9\uFF0C\u8BF7\u6362\u4E2A\u95EE\u6CD5\u518D\u8BD5\u3002"));
    if (scene === "compose") {
      const { body: composed, refinements } = splitCompose(text);
      if (!composed) return respond(errorBody("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u5185\u5BB9\uFF0C\u8BF7\u6362\u4E2A\u95EE\u6CD5\u518D\u8BD5\u3002"));
      remember(composed);
      return respond(buildNativeComposeBody({ text: composed, refinements, contentKey, continueUrl, session }));
    }
    remember(text);
    return respond(buildNativeTextBody({
      text,
      continueUrl,
      session,
      summary: scene === "vision" ? visionSummary(text) : deriveSummary(messages),
      model: scene === "vision" ? NATIVE_VISION_MODEL_ID : void 0,
      annotations: toAnnotations(result.sources)
    }));
  }

  // src/panel.mjs
  var FIELDS = [
    ["Provider", "\u670D\u52A1\u5546", "select", ["gemini", "openai", "responses", "anthropic", "azure", "relay"]],
    ["BaseURL", "\u63A5\u53E3\u5730\u5740 BaseURL\uFF08Gemini \u53EF\u7559\u7A7A\uFF09", "text"],
    ["APIKey", "API Key\uFF08\u53EA\u5B58\u672C\u673A\uFF09", "password"],
    ["Model", "\u6A21\u578B\u540D\u79F0", "text"],
    ["RelayFormat", "\u4E2D\u8F6C\u534F\u8BAE RelayFormat", "select", ["openai", "responses", "anthropic", "azure", "gemini"]],
    ["SystemPrompt", "\u7CFB\u7EDF\u63D0\u793A\u8BCD\uFF08\u7559\u7A7A\u7528\u5185\u7F6E\uFF09", "textarea"],
    ["ComposePrompt", "\u5199\u4F5C\u5DE5\u5177\u63D0\u793A\u8BCD\uFF08\u7559\u7A7A\u7528\u5185\u7F6E\uFF09", "textarea"],
    ["VisionPrompt", "\u89C6\u89C9\u667A\u80FD\u63D0\u793A\u8BCD\uFF08\u7559\u7A7A\u7528\u5185\u7F6E\uFF09", "textarea"],
    ["MaxTokens", "\u56DE\u7B54\u957F\u5EA6\u4E0A\u9650 MaxTokens\uFF08\u7559\u7A7A\u4E0D\u9650\uFF09", "text"],
    ["Timeout", "\u8D85\u65F6\u79D2\u6570 Timeout\uFF0810\u2013110\uFF09", "text"],
    ["WebSearch", "\u8054\u7F51\u641C\u7D22 WebSearch", "select", ["0", "1"]],
    ["AccountText", "\u8BBE\u7F6E\u9875\u8D26\u53F7\u540D\u6A21\u677F", "text"],
    ["EnableChat", "\u63A5\u7BA1 Siri \u5BF9\u8BDD", "select", ["1", "0"]],
    ["EnableCompose", "\u63A5\u7BA1\u5199\u4F5C\u5DE5\u5177", "select", ["1", "0"]],
    ["EnableVision", "\u63A5\u7BA1\u89C6\u89C9\u667A\u80FD", "select", ["1", "0"]],
    ["EnableImage", "\u63A5\u7BA1\u753B\u56FE", "select", ["1", "0"]],
    ["EnableAccount", "\u63A5\u7BA1\u8BBE\u7F6E\u9875\u8D26\u53F7\u540D", "select", ["1", "0"]],
    ["LogLevel", "\u65E5\u5FD7\u7B49\u7EA7", "select", ["OFF", "ERROR", "WARN", "INFO", "DEBUG", "ALL"]]
  ];
  function escapeHTML(text) {
    return String(text ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  }
  function fieldHTML([name, label, type, options], value) {
    const shown = name === "APIKey" && value ? "" : value ?? "";
    const placeholder = name === "APIKey" && value ? "\u5DF2\u4FDD\u5B58\uFF0C\u7559\u7A7A\u4E0D\u4FEE\u6539" : "";
    if (type === "select") {
      const opts = options.map((option) => `<option value="${escapeHTML(option)}"${option === value ? " selected" : ""}>${escapeHTML(option)}</option>`).join("");
      return `<label>${escapeHTML(label)}<select name="${name}">${opts}</select></label>`;
    }
    if (type === "textarea") {
      return `<label>${escapeHTML(label)}<textarea name="${name}" rows="3">${escapeHTML(shown)}</textarea></label>`;
    }
    return `<label>${escapeHTML(label)}<input name="${name}" type="${type}" value="${escapeHTML(shown)}" placeholder="${escapeHTML(placeholder)}" autocomplete="off"></label>`;
  }
  function renderPanelHTML(args, { message = "", status = "" } = {}) {
    const config = resolveConfig(args);
    const state = config.ok ? `\u5F53\u524D\uFF1A${config.provider} \xB7 ${config.model}` : `\u672A\u914D\u7F6E\u597D\uFF1A${config.error}`;
    const fields = FIELDS.map((field) => fieldHTML(field, args[field[0]])).join("\n");
    return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>my-siri \u8BBE\u7F6E</title>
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
<h1>my-siri \u8BBE\u7F6E</h1>
<div class="card"><div>${escapeHTML(state)}</div>
${status ? `<div class="msg">${escapeHTML(status)}</div>` : ""}
${message ? `<div class="msg">${escapeHTML(message)}</div>` : ""}
<p>\u5BC6\u94A5\u53EA\u4FDD\u5B58\u5728\u8FD9\u53F0\u8BBE\u5907\u672C\u5730\uFF0C\u4E0D\u4F1A\u4E0A\u4F20\u5230\u4EFB\u4F55\u670D\u52A1\u5668\uFF08\u6A21\u578B\u670D\u52A1\u5546\u9664\u5916\uFF09\u3002</p></div>
<form method="post" action="${PANEL_PATH}save">
${fields}
<button type="submit">\u4FDD\u5B58</button>
</form>
<form method="post" action="${PANEL_PATH}test">
<button type="submit" class="secondary">\u6D4B\u8BD5\u8FDE\u63A5</button>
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
  var htmlResponse = (body, status = 200) => ({
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    body
  });
  async function testConnection(args, fetchImpl) {
    const config = resolveConfig(args);
    if (!config.ok) return { ok: false, text: `\u672A\u914D\u7F6E\u597D\uFF1A${config.error} ${config.fixHint}` };
    const started = Date.now();
    try {
      const request = buildRequest(config, "\u8BF7\u53EA\u56DE\u590D\uFF1A\u8FDE\u63A5\u6B63\u5E38", [], { system: "\u4F60\u53EA\u56DE\u590D\u56DB\u4E2A\u5B57\uFF1A\u8FDE\u63A5\u6B63\u5E38" });
      const reply = await sendRequest(request, fetchImpl);
      return { ok: true, text: `\u8FDE\u63A5\u6B63\u5E38\uFF08${config.provider} \xB7 ${config.model}\uFF0C${Date.now() - started} \u6BEB\u79D2\uFF09\uFF1A${reply.slice(0, 60)}` };
    } catch (error) {
      return { ok: false, text: redact(`\u8FDE\u63A5\u5931\u8D25\uFF1A${error?.message ?? error}`) };
    }
  }
  async function handlePanelRequest(request, deps = {}) {
    const storage = deps.storage ?? rawStorage();
    const url = String(request?.url ?? "");
    const path = (() => {
      try {
        return new URL(url).pathname;
      } catch {
        return url;
      }
    })();
    const method = String(request?.method ?? "GET").toUpperCase();
    const args = deps.args ?? loadArgs({ argument: deps.argument, storage });
    if (path === ENTRY_PATH) {
      return {
        action: "respond",
        response: { status: 302, headers: { Location: `https://oauth2-open.qianwen.com${PANEL_PATH}` }, body: "" }
      };
    }
    if (!path.startsWith(PANEL_PATH)) return { action: "passthrough", reason: "not-panel" };
    if (method === "POST" && path === `${PANEL_PATH}save`) {
      const input = parseForm(request.body);
      if (!input.APIKey) delete input.APIKey;
      const picked = Object.fromEntries(Object.entries(input).filter(([key]) => ARGUMENT_NAMES.includes(key)));
      const result = saveSettings(picked, storage);
      const fresh = loadArgs({ argument: deps.argument, storage });
      return {
        action: "respond",
        response: htmlResponse(renderPanelHTML(fresh, {
          message: result.ok ? "\u5DF2\u4FDD\u5B58\u3002" : `\u4FDD\u5B58\u5931\u8D25\uFF1A${result.errors.join("\uFF1B")}`
        }))
      };
    }
    if (method === "POST" && path === `${PANEL_PATH}test`) {
      const result = await testConnection(args, deps.fetchImpl);
      return { action: "respond", response: htmlResponse(renderPanelHTML(args, { status: result.text })) };
    }
    return { action: "respond", response: htmlResponse(renderPanelHTML(args)) };
  }
  return __toCommonJS(index_exports);
})();
