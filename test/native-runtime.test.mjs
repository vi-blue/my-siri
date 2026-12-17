import test from "node:test";
import assert from "node:assert/strict";
import { ContextManager, runConversation, sendRequest, UpstreamError } from "../src/index.mjs";

const args = { BaseURL: "https://example.test/v1", Model: "mock", Timeout: "27" };
const request = { url: "https://example.test/chat", method: "PATCH", timeout: 18,
  headers: { "content-TYPE": "application/json" }, body: "" };
const reply = JSON.stringify({ choices: [{ message: { content: "answer" } }] });
const key = "SiriLLMContext";

function globals(t, values) {
  for (const [name, value] of Object.entries(values)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else delete globalThis[name];
    });
  }
}

for (const app of ["Surge", "Loon", "Stash", "Shadowrocket", "Quantumult X"]) {
  test(app + " sends native requests and resumes persisted history through the public entry", async t => {
    const calls = [];
    const data = new Map([[key, "{broken"]]);
    const read = k => data.get(k);
    const write = (value, k) => {
      assert.equal(typeof value, "string");
      data.set(k, value);
      return true;
    };
    if (app === "Quantumult X") {
      globals(t, {
        $task: { async fetch(options) {
          calls.push(options);
          return { statusCode: 200, headers: {}, body: reply };
        } },
        $prefs: { valueForKey: read, setValueForKey: write, removeValueForKey: k => data.delete(k) },
      });
    } else {
      globals(t, { $app: app, $httpClient: { post(options, callback) {
        calls.push(options);
        callback(null, { status: 200 }, reply);
      } }, $persistentStore: { read, write } });
    }
    const first = await runConversation(args, "first");
    assert.equal(first.reply, "answer");
    assert.deepEqual(JSON.parse(data.get(key)), { messages: first.context });
    const second = await runConversation(args, "next");
    assert.equal(second.ok, true);
    assert.equal(calls.length, 2);
    const sent = calls[1];
    assert.equal(sent.method, "POST");
    assert.equal(sent.url, "https://example.test/v1/chat/completions");
    assert.equal(sent.timeout, 27);
    assert.equal(sent.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(sent.body).messages.slice(1, -1), first.context);
    new ContextManager().clear();
    assert.deepEqual(new ContextManager().getMessages(), []);
  });
}

for (const api of ["callback", "promise"]) {
  test(api + " maps HTTP methods, headers, empty body, timeout and transport errors", async t => {
    let calls = 0;
    function receive(options) {
      assert.deepEqual(options, request);
      calls++;
    }
    if (api === "callback") {
      globals(t, { $httpClient: { patch(options, callback) {
        receive(options);
        if (calls === 1) callback(null, { status: 204, headers: { "cOnTenT-TyPe": "text/plain" } }, null);
        else callback("disconnected");
      } } });
    } else {
      globals(t, { $task: { async fetch(options) {
        receive(options);
        if (calls === 1) return { statusCode: 204, headers: { "CONTENT-TYPE": "text/plain" } };
        throw { error: "disconnected" };
      } } });
    }
    await assert.rejects(sendRequest(request), e => e instanceof UpstreamError && e.status === 204
      && /内容是空的/.test(e.message) && /text\/plain/.test(e.message));
    await assert.rejects(sendRequest(request), /disconnected/);
    assert.equal(calls, 2);
  });
}

test("injected storage and fetch take precedence over both native families", async t => {
  const unused = () => assert.fail("native API called");
  globals(t, { $task: { fetch: unused }, $httpClient: { post: unused },
    $prefs: { valueForKey: unused, setValueForKey: unused },
    $persistentStore: { read: unused, write: unused } });
  const map = new Map();
  const storage = { getItem: k => map.get(k), setItem: (k, value) => map.set(k, value) };
  const result = await runConversation(args, "hello", { storage,
    fetchImpl: async () => ({ statusCode: "200", bodyText: reply }) });
  assert.equal(result.reply, "answer");
  assert.deepEqual(map.get(key), result.context);
});

test("unavailable transport fails explicitly through the public entry", async () => {
  const result = await runConversation(args, "hello");
  assert.equal(result.ok, false);
  assert.equal(result.stage, "request");
  assert.match(result.error, /\$httpClient\.post unavailable/);
});

for (const bad of ["invalid json", "null", "42", "{}", '{"messages":"invalid"}',
  '{"messages":[{"role":"user","content":"old"},null]}']) {
  test("recovers invalid history: " + bad, t => {
    const data = new Map([["custom", bad]]);
    globals(t, { $prefs: { valueForKey: k => data.get(k),
      setValueForKey: (value, k) => data.set(k, value) } });
    const ctx = new ContextManager({ key: "custom" });
    assert.deepEqual(ctx.getMessages(), []);
    const messages = ctx.append("user", "fresh");
    assert.deepEqual(JSON.parse(data.get("custom")), { messages });
    assert.deepEqual(new ContextManager({ key: "custom" }).load(), messages);
  });
}

test("reads legacy JSON arrays and upgrades on the next write", t => {
  const before = [{ role: "assistant", content: "old" }];
  let raw = JSON.stringify(before);
  globals(t, { $persistentStore: { read: () => raw, write(value) { raw = value; return true; } } });
  const ctx = new ContextManager();
  assert.deepEqual(ctx.load(), before);
  const after = ctx.append("user", "next");
  assert.deepEqual(JSON.parse(raw), { messages: [...before, after[1]] });
});

test("memory fallback shares history by key within this runtime", () => {
  const ctx = new ContextManager({ key: "memory-test" });
  const messages = ctx.append("assistant", "hello");
  assert.deepEqual(new ContextManager({ key: "memory-test" }).load(), messages);
  assert.deepEqual(new ContextManager({ key: "other" }).load(), []);
  ctx.clear();
});

test("failed native writes are visible to the caller", t => {
  globals(t, { $persistentStore: { read: () => null, write: () => false } });
  assert.throws(() => new ContextManager().append("user", "hello"), /storage write failed/);
});
