import test from "node:test";
import assert from "node:assert/strict";
import { runConversation, sendRequest, UpstreamError } from "../src/index.mjs";

const request = { timeout: 3 };
const ok = { status: 200, body: { choices: [{ message: { content: "ok" } }] } };
const args = { BaseURL: "https://example.test", Model: "mock" };
const pending = () => new Promise(() => {});

function clock(t) {
  const timers = new Map();
  let cleared = 0;
  t.mock.method(globalThis, "setTimeout", (fn, ms) => {
    const id = Symbol();
    timers.set(id, { fn, ms });
    return id;
  });
  t.mock.method(globalThis, "clearTimeout", id => {
    assert.equal(timers.delete(id), true);
    cleared++;
  });
  return {
    expire() {
      assert.equal(timers.size, 1);
      const timer = timers.values().next().value;
      assert.equal(timer.ms, 3000);
      timer.fn();
    },
    check(count) {
      assert.equal(timers.size, 0);
      assert.equal(cleared, count);
    },
  };
}

for (const controller of [true, false]) {
  test("injected deadline and cleanup with AbortController=" + controller, async t => {
    if (!controller) {
      const original = globalThis.AbortController;
      globalThis.AbortController = undefined;
      t.after(() => { globalThis.AbortController = original; });
    }
    const time = clock(t);
    let signal;
    const result = sendRequest(request, options => {
      signal = options.signal;
      return pending();
    });
    time.expire();
    await assert.rejects(result, error => error instanceof UpstreamError
      && error.category === "timeout" && /超时/.test(error.message));
    assert.equal(signal?.aborted, controller ? true : undefined);
    time.check(1);
  });
}

test("timeout retries with a fresh deadline and signal; body reads share the deadline", async t => {
  const time = clock(t);
  const signals = [];
  const delays = [];
  const result = sendRequest(request, async ({ signal }) => {
    signals.push(signal);
    return signals.length === 1 ? { status: 200, text: pending } : ok;
  }, { maxRetries: 1, delay: ms => delays.push(ms) });
  await Promise.resolve();
  time.expire();
  assert.equal(await result, "ok");
  assert.deepEqual(delays, [250]);
  assert.deepEqual(signals.map(s => s.aborted), [true, false]);
  time.check(2);
});

test("transport rejection releases timer and defaults to zero retries", async t => {
  const time = clock(t);
  const original = Object.assign(new Error("socket reset"), { code: "ECONNRESET" });
  let calls = 0;
  await assert.rejects(sendRequest(request, () => { calls++; throw original; }), error =>
    error.category === "network" && error.cause === original && error.code === "ECONNRESET");
  assert.equal(calls, 1);
  time.check(1);
});

const cases = [
  [400, { message: "bad request" }, "upstream", /请求参数/, false],
  [401, { code: "invalid_key" }, "auth", /鉴权/, false],
  [403, "forbidden", "auth", /权限/, false],
  [404, {}, "model", /模型不存在/, false],
  [400, { message: "Model abc does not exist" }, "model", /模型不存在/, false],
  [200, { code: "model_not_found" }, "model", /模型不存在/, false],
  [402, "payment required", "quota", /余额/, false],
  [429, { code: "insufficient_quota" }, "quota", /额度/, false],
  [429, { type: "quota_exceeded" }, "quota", /额度/, false],
  [403, { message: "Billing disabled" }, "quota", /余额/, false],
  [400, "余额不足", "quota", /余额/, false],
  [200, "额度不足", "quota", /额度/, false],
  [429, { code: "rate_limit" }, "rate_limit", /限流/, true],
  [503, "busy", "server", /上游服务/, true],
  [500, {}, "server", /上游服务/, true],
  [504, {}, "timeout", /超时/, true],
];
for (const [status, detail, category, hint, retry] of cases) {
  test("maps HTTP " + status + " " + JSON.stringify(detail) + " to " + category, async () => {
    let calls = 0;
    const delays = [];
    await assert.rejects(sendRequest(request, async () => {
      calls++;
      return { status, body: JSON.stringify({ error: detail }) };
    }, { maxRetries: 2, sleep: ms => delays.push(ms) }), error => {
      assert.ok(error instanceof UpstreamError);
      assert.equal(error.status, status);
      assert.equal(error.code, detail.code ?? detail.type);
      assert.equal(error.category, category);
      assert.match(error.message, hint);
      return true;
    });
    assert.equal(calls, retry ? 3 : 1);
    assert.deepEqual(delays, retry ? [250, 500] : []);
  });
}

for (const [body, hint] of [["", /空的/], ["<html>", /不是 JSON/], [{ choices: [] }, /回复文本/]]) {
  test("invalid completion " + JSON.stringify(body) + " fails without retry", async () => {
    const result = await runConversation(args, "hello", {
      fetchImpl: async () => ({ status: 200, body }), maxRetries: 1, sleep: () => assert.fail("retry"),
    });
    assert.equal(result.category, "invalid_response");
    assert.equal(result.status, 200);
    assert.match(result.error, hint);
  });
}

test("public entry retries network and HTTP failures and commits one turn", async () => {
  let calls = 0;
  const delays = [];
  const result = await runConversation(args, "hello", {
    maxRetries: 3, sleep: ms => delays.push(ms),
    fetchImpl: async () => {
      calls++;
      if (calls === 1) throw new Error("connection reset");
      if (calls === 2) return { statusCode: 503, body: "busy" };
      if (calls === 3) return { status: 429 };
      return ok;
    },
  });
  assert.deepEqual(delays, [250, 500, 1000]);
  assert.equal(result.reply, "ok");
  assert.equal(result.context.length, 2);
});

test("public entry returns provider code, status and category", async () => {
  const result = await runConversation(args, "hello", {
    fetchImpl: async () => ({ status: 429, body: { error: { code: "insufficient_quota" } } }),
  });
  assert.equal(result.status, 429);
  assert.equal(result.code, "insufficient_quota");
  assert.equal(result.category, "quota");
});

test("missing native interface fails immediately even with retries enabled", async () => {
  await assert.rejects(sendRequest({ method: "POST" }, undefined, {
    maxRetries: 1, delay: () => assert.fail("retry"),
  }), error => error.category === "unavailable" && /网络接口/.test(error.message));
});

test("successful answer may discuss billing", async () => {
  const body = { choices: [{ message: { content: "你的额度" } }] };
  assert.equal(await sendRequest(request, async () => ({ status: 200, body })), "你的额度");
});

test("injected transport that throws HTTP 401 never retries", async () => {
  const cause = Object.assign(new Error("denied"), { status: 401, code: "bad_key" });
  await assert.rejects(sendRequest(request, () => { throw cause; }, {
    maxRetries: 1, sleep: () => assert.fail("retry"),
  }), e => e.category === "auth" && e.cause === cause && e.code === "bad_key");
});

test("a local configuration failure does not schedule another POST", async () => {
  const cause = new TypeError("invalid URL");
  await assert.rejects(sendRequest(request, () => { throw cause; }, {
    maxRetries: 2, sleep: () => assert.fail("retry"),
  }), error => error.category === "request" && error.cause === cause);
});
