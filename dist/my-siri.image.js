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

  // src/settings.mjs
  var IMAGE_KEY_PREFIX = "MySiriImage:";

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

  // src/native.mjs
  var SIRI_HOST = "prod-yabuli.qianwen.com";
  var OAUTH_HOST = "oauth2-open.qianwen.com";
  var IMAGE_HOST = "yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com";
  var IMAGE_PATH = "/yabuli/image-generation/prod/final/my-siri/";
  var ENTRY_PATH = "/gateway/oauth/banned";
  var PANEL_PATH = "/my-siri/";
  var esc = (text) => text.replaceAll(".", String.raw`\.`).replaceAll("/", String.raw`\/`);
  var PATTERNS = {
    request: String.raw`^https:\/\/${esc(SIRI_HOST)}\/v1\/sessions\/(?:[\w-]+\/)?responses(?:\?.*)?$`,
    account: String.raw`^https:\/\/${esc(OAUTH_HOST)}\/gateway\/oauth2\/me(?:\?.*)?$`,
    web: String.raw`^https:\/\/${esc(OAUTH_HOST)}(?:${esc(ENTRY_PATH)}(?:\?.*)?|${esc(PANEL_PATH)}.*)$`,
    image: String.raw`^https:\/\/${esc(IMAGE_HOST)}${esc(IMAGE_PATH)}[0-9a-f]+\.(?:png|jpg|webp)(?:\?.*)?$`
  };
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

  // src/router.mjs
  var KEEP_MS = 60 * 60 * 1e3;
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

  // src/entry-image.mjs
  (async () => {
    function base64ToBytes(base64) {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes;
    }
    try {
      const image = readPublishedImage(rawStorage(), globalThis.$request?.url);
      if (image?.data) {
        finish({
          response: {
            status: 200,
            headers: { "Content-Type": image.mimeType ?? "image/png", "Cache-Control": "no-store" },
            body: base64ToBytes(image.data)
          }
        });
      } else {
        await passThrough({});
      }
    } catch {
      await passThrough({});
    }
  })();
})();
