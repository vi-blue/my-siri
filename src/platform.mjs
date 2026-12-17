import { $app } from "./deps.mjs";

/** 当前运行的代理工具；认不出来（Node 里跑测试、本地预览）时按 Surge */
const detectedApp = $app ?? (globalThis.$task?.fetch ? "Quantumult X" : undefined);
export const APP = ["Loon", "Stash", "Quantumult X", "Shadowrocket"].includes(detectedApp) ? detectedApp : "Surge";

/** 配置存放的地方：Surge 是模块参数，Loon 是插件参数，Stash 是覆写参数，Quantumult X 和 Shadowrocket 没有参数，只有设置面板 */
export const PARAMS = { Surge: "模块参数", Loon: "插件参数", Stash: "覆写参数" }[APP] ?? "设置面板";

/** 缺配置时告诉用户去哪里补（Stash 5.0 以前没有覆写参数，所以也提设置面板） */
export const FIX_HINT =
	{
		Surge: "请在 Surge 的模块参数里补上。",
		Loon: "请在 Loon 的插件参数里补上。",
		Stash: "请在 Stash 的覆写参数里补上，或在设置面板里补上（iOS 设置 > 千问 > 反馈与申诉）。",
	}[APP] ?? "请在设置面板里补上（iOS 设置 > 千问 > 反馈与申诉）。";

export const PLATFORM_NAMES = ["Surge", "Loon", "Quantumult X", "Stash", "Shadowrocket"];

export function platformContract(platform) {
	const app = PLATFORM_NAMES.includes(platform) ? platform : "Surge";
	const params = { Surge: "模块参数", Loon: "插件参数", Stash: "覆写参数" }[app] ?? "设置面板";
	const fixHint = {
		Surge: "请在 Surge 的模块参数里补上。",
		Loon: "请在 Loon 的插件参数里补上。",
		Stash: "请在 Stash 的覆写参数里补上，或在设置面板里补上（iOS 设置 > 千问 > 反馈与申诉）。",
	}[app] ?? "请在设置面板里补上（iOS 设置 > 千问 > 反馈与申诉）。";
	return { APP: app, PARAMS: params, FIX_HINT: fixHint };
}

// Some hosts also expose compatibility shims for the other API family.
function usesQuantumult(host) {
  const app = host.$app ?? $app;
  if (PLATFORM_NAMES.includes(app)) return app === "Quantumult X";
  return Boolean(host.$task?.fetch || host.$prefs?.valueForKey);
}

function nativeResponse(response, body) {
  return {
    status: response?.status ?? response?.statusCode,
    headers: response?.headers ?? {},
    body: body ?? response?.body ?? response?.bodyText ?? "",
  };
}

function unavailable(api) {
  const error = new Error(`${api} unavailable`);
  error.code = "TRANSPORT_UNAVAILABLE";
  return error;
}

export async function nativeRequest(request) {
  const host = globalThis;
  const method = (request.method ?? "GET").toUpperCase();
  const options = { ...request, method };
  if (usesQuantumult(host)) {
    if (typeof host.$task?.fetch !== "function") throw unavailable("$task.fetch");
    return nativeResponse(await host.$task.fetch(options));
  }

  const client = host.$httpClient;
  const verb = method.toLowerCase();
  if (!client || !["get", "post", "put", "patch", "delete", "head", "options"].includes(verb)
      || typeof client[verb] !== "function") {
    throw unavailable(`$httpClient.${verb}`);
  }
  return new Promise((resolve, reject) => {
    client[verb](options, (error, response, body) => {
      if (error) reject(error);
      else resolve(nativeResponse(response, body));
    });
  });
}

const memory = new Map();
const memoryStorage = {
  getItem: key => memory.get(key),
  setItem: (key, value) => memory.set(key, value),
  removeItem: key => memory.delete(key),
};

// Native stores accept strings. The injected storage contract accepts arrays.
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
    },
  };
}

export function defaultStorage() {
  const host = globalThis;
  const prefs = host.$prefs;
  const store = host.$persistentStore;
  if (usesQuantumult(host)) {
    if (typeof prefs?.valueForKey === "function" && typeof prefs.setValueForKey === "function") {
      return jsonStorage(key => prefs.valueForKey(key), (value, key) => prefs.setValueForKey(value, key),
        typeof prefs.removeValueForKey === "function" ? key => prefs.removeValueForKey(key) : undefined);
    }
  } else if (typeof store?.read === "function" && typeof store.write === "function") {
    return jsonStorage(key => store.read(key), (value, key) => store.write(value, key));
  }
  const legacy = store?.getItem ? store : host.Storage;
  return typeof legacy?.getItem === "function" && typeof legacy.setItem === "function" ? legacy : memoryStorage;
}

const rawMemory = new Map();

/**
 * 通用字符串存储（设置、会话、图片都用它）：get/set/remove，值一律是字符串。
 * QX 用 $prefs，其余用 $persistentStore；都没有时退回内存（Node 测试）。
 */
export function rawStorage() {
  const host = globalThis;
  if (usesQuantumult(host) && typeof host.$prefs?.valueForKey === "function") {
    return {
      get: key => host.$prefs.valueForKey(key) ?? undefined,
      set: (key, value) => host.$prefs.setValueForKey(String(value), key) !== false,
      remove: key => {
        if (typeof host.$prefs.removeValueForKey === "function") host.$prefs.removeValueForKey(key);
        else host.$prefs.setValueForKey("", key);
      },
    };
  }
  const store = host.$persistentStore;
  if (typeof store?.read === "function" && typeof store?.write === "function") {
    return {
      get: key => store.read(key) ?? undefined,
      set: (key, value) => store.write(String(value), key) !== false,
      // 部分平台删不掉键，写空串等价于删除（读取时按空处理）。
      remove: key => { store.write("", key); },
    };
  }
  return {
    get: key => rawMemory.get(key),
    set: (key, value) => { rawMemory.set(key, String(value)); return true; },
    remove: key => { rawMemory.delete(key); },
  };
}
