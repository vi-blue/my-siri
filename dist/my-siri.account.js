/* my-siri v0.2.0 | MIT License | https://github.com/vi-blue/my-siri */
(() => {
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

  // src/settings.mjs
  var SETTINGS_KEY = "MySiriSettings";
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

  // src/host.mjs
  function isQuantumult(host = globalThis) {
    return APP === "Quantumult X" || Boolean(host.$task?.fetch && !host.$httpClient);
  }
  var finished = false;
  function finish(payload = {}, host = globalThis) {
    if (finished) return false;
    finished = true;
    const done = host.$done;
    if (typeof done !== "function") return false;
    if (isQuantumult(host)) {
      if (payload.response) {
        const { status, headers, body } = payload.response;
        done({ status: status ?? 200, headers: headers ?? {}, body: body ?? "" });
      } else if (payload.forwarded) {
        done(payload.forwarded);
      } else {
        done({ status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" }, body: "Bad Gateway" });
      }
      return true;
    }
    done(payload.response ? { response: payload.response } : {});
    return true;
  }
  var SKIP_REQUEST = /^(?::.*|host|content-length|connection|keep-alive|proxy-connection|accept-encoding)$/i;
  var SKIP_RESPONSE = /^(?:content-length|content-encoding|transfer-encoding|connection|keep-alive)$/i;
  var pick = (headers, skip) => Object.fromEntries(
    Object.entries(headers ?? {}).filter(([name]) => !skip.test(name))
  );
  async function forwardOriginal(request = globalThis.$request, fetchImpl) {
    const { url, method = "GET", headers, body } = request ?? {};
    try {
      const outgoing = { url, method, headers: pick(headers, SKIP_REQUEST), ...body && { body }, timeout: 60 };
      const response = fetchImpl ? await fetchImpl(outgoing) : await nativeRequest(outgoing);
      return {
        status: response.status ?? response.statusCode ?? 200,
        headers: pick(response.headers, SKIP_RESPONSE),
        body: response.body ?? response.bodyText ?? ""
      };
    } catch {
      return { status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" }, body: "Bad Gateway" };
    }
  }
  async function passThrough({ host = globalThis, request = host.$request, fetchImpl } = {}) {
    if (!isQuantumult(host)) return finish({}, host);
    const forwarded = await forwardOriginal(request, fetchImpl);
    return finish({ forwarded }, host);
  }
  function headerOf(headers, name) {
    const entry = Object.entries(headers ?? {}).find(([key]) => key.toLowerCase() === name.toLowerCase());
    return entry ? String(entry[1]) : "";
  }

  // src/entry-account.mjs
  (async () => {
    function accountId(headers) {
      try {
        const token = headerOf(headers, "authorization").split(" ").pop();
        const payload = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
        const json = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, "=")));
        return json.sub ? String(json.sub) : "0";
      } catch {
        return "0";
      }
    }
    try {
      const args = loadArgs();
      if (args.EnableAccount === "0") {
        await passThrough({});
      } else {
        const config = resolveConfig(args);
        const name = config.ok ? `${config.provider} \xB7 ${config.model}` : "my-siri \xB7 \u672A\u914D\u7F6E";
        finish({
          response: {
            status: 200,
            headers: { "Content-Type": "application/json; charset=utf-8" },
            body: JSON.stringify({ id: accountId(globalThis.$request?.headers), name })
          }
        });
      }
    } catch {
      await passThrough({});
    }
  })();
})();
