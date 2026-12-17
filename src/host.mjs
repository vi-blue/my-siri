import { APP, nativeRequest } from "./platform.mjs";

/**
 * 代理脚本宿主适配：统一 $done 交出格式、通知和原请求转发。
 * - Surge/Loon/Stash/Shadowrocket：放行 $done({})，本地响应 $done({response:{...}})
 * - Quantumult X：echo 脚本不能放行，$done({status,headers,body}) 直接回响应；
 *   要放行必须自己把原请求发出去再把响应交回。
 */

export function isQuantumult(host = globalThis) {
  return APP === "Quantumult X" || Boolean(host.$task?.fetch && !host.$httpClient);
}

let finished = false;

/** 只调用一次 $done。payload: {} 放行；{response:{status,headers,body}} 本地响应。 */
export function finish(payload = {}, host = globalThis) {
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
      // QX 不能放行，调用方应先 forward 再 finish；走到这里只能回 502。
      done({ status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" }, body: "Bad Gateway" });
    }
    return true;
  }
  done(payload.response ? { response: payload.response } : {});
  return true;
}

export function resetFinishForTest() {
  finished = false;
}

export function notify(title, subtitle = "", body = "", host = globalThis) {
  try {
    if (typeof host.$notification?.post === "function") host.$notification.post(title, subtitle, body);
    else if (typeof host.$notify === "function") host.$notify(title, subtitle, body);
  } catch {
    // 通知失败不影响主流程。
  }
}

const SKIP_REQUEST = /^(?::.*|host|content-length|connection|keep-alive|proxy-connection|accept-encoding)$/i;
const SKIP_RESPONSE = /^(?:content-length|content-encoding|transfer-encoding|connection|keep-alive)$/i;
const pick = (headers, skip) => Object.fromEntries(
  Object.entries(headers ?? {}).filter(([name]) => !skip.test(name)),
);

/** QX 放行：自己重发原请求，把响应原样交回。fetchImpl 可注入测试。 */
export async function forwardOriginal(request = globalThis.$request, fetchImpl) {
  const { url, method = "GET", headers, body } = request ?? {};
  try {
    const outgoing = { url, method, headers: pick(headers, SKIP_REQUEST), ...(body && { body }), timeout: 60 };
    const response = fetchImpl ? await fetchImpl(outgoing) : await nativeRequest(outgoing);
    return {
      status: response.status ?? response.statusCode ?? 200,
      headers: pick(response.headers, SKIP_RESPONSE),
      body: response.body ?? response.bodyText ?? "",
    };
  } catch {
    return { status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" }, body: "Bad Gateway" };
  }
}

/** 放行原请求：非 QX 直接 $done({})，QX 先转发再交回。 */
export async function passThrough({ host = globalThis, request = host.$request, fetchImpl } = {}) {
  if (!isQuantumult(host)) return finish({}, host);
  const forwarded = await forwardOriginal(request, fetchImpl);
  return finish({ forwarded }, host);
}

export function headerOf(headers, name) {
  const entry = Object.entries(headers ?? {}).find(([key]) => key.toLowerCase() === name.toLowerCase());
  return entry ? String(entry[1]) : "";
}
