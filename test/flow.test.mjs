import test from "node:test";
import assert from "node:assert/strict";
import { createRunner, runConversation } from "../src/runner.mjs";

function memoryStorage() {
  const map = new Map();
  return {
    map,
    getItem: (key, fallback = []) => (map.has(key) ? map.get(key) : fallback),
    setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key),
  };
}

function okFetch(reply) {
  return async request => ({
    status: 200,
    body: JSON.stringify({ choices: [{ message: { content: reply } }] }),
    headers: { "content-type": "application/json" },
    request,
  });
}

const validArgs = {
  BaseURL: "https://api.example.com/v1",
  APIKey: "sk-test",
  Model: "gpt-test",
  Timeout: "30",
};

test("主流程完成多轮对话：请求带历史上下文，成功后保存用户和助手消息", async () => {
  const storage = memoryStorage();
  const requests = [];
  const fetchImpl = async request => {
    requests.push(request);
    return okFetch(requests.length === 1 ? "第一轮回答" : "第二轮回答")(request);
  };

  const runner = createRunner({ args: validArgs, storage, fetchImpl });
  const first = await runner.ask("你好");
  const second = await runner.ask("继续");

  assert.equal(first.ok, true);
  assert.equal(first.reply, "第一轮回答");
  assert.equal(second.ok, true);
  assert.equal(second.reply, "第二轮回答");

  assert.equal(requests.length, 2);
  const firstBody = JSON.parse(requests[0].body);
  const secondBody = JSON.parse(requests[1].body);
  assert.equal(firstBody.messages.length, 2);
  assert.equal(secondBody.messages.length, 4);
  assert.deepEqual(secondBody.messages.slice(1, 3), [
    { role: "user", content: "你好" },
    { role: "assistant", content: "第一轮回答" },
  ]);

  assert.deepEqual(storage.map.get("SiriLLMContext"), second.context);
  assert.equal(second.stats.messages, 4);
  assert.equal(second.platform.APP, "Surge");
});

test("配置缺失时直接返回错误，不调用 fetch，也不写上下文", async () => {
  const storage = memoryStorage();
  let fetchCalled = false;
  const result = await runConversation({ BaseURL: "https://example.com/v1" }, "你好", {
    storage,
    fetchImpl: async () => { fetchCalled = true; return okFetch("不会到达"); },
  });

  assert.equal(result.ok, false);
  assert.equal(result.stage, "config");
  assert.match(result.error, /模型名称/);
  assert.equal(fetchCalled, false);
  assert.equal(storage.map.size, 0);
});

test("请求失败时返回错误状态，并保留原有上下文不追加失败消息", async () => {
  const storage = memoryStorage();
  const runner = createRunner({ args: validArgs, storage, fetchImpl: async () => { throw new Error("network down"); } });
  const seeded = runner.context.save([
    { role: "user", content: "历史问题" },
    { role: "assistant", content: "历史回答" },
  ]);

  const second = await runner.ask("第二轮");
  assert.equal(second.ok, false);
  assert.equal(second.stage, "request");
  assert.match(second.error, /连不上模型服务：network down/);
  assert.deepEqual(second.context, seeded);
  assert.equal(storage.map.get("SiriLLMContext").length, 2);
});

const abnormalResponses = [
  ["404", { status: 404, body: JSON.stringify({ error: "not found" }) }, /上游返回 404/],
  ["非 JSON", { status: 200, body: "<html>bad</html>" }, /不是 JSON/],
  ["空文本", { status: 200, body: "" }, /内容是空的/],
];

for (const [label, response, expected] of abnormalResponses) {
  test(`响应异常（${label}）时不破坏已有上下文`, async () => {
    const storage = memoryStorage();
    const runner = createRunner({
      args: validArgs,
      storage,
      fetchImpl: async () => response,
    });

    const seeded = runner.context.save([
      { role: "user", content: "历史问题" },
      { role: "assistant", content: "历史回答" },
    ]);
    const result = await runner.ask("新问题");

    assert.equal(result.ok, false);
    assert.match(result.error, expected);
    assert.deepEqual(result.context, seeded);
    assert.equal(storage.map.get("SiriLLMContext").length, 2);
  });
}

test("空输入直接返回错误，不组装请求也不写上下文", async () => {
  const storage = memoryStorage();
  let fetchCalled = false;
  const result = await runConversation(validArgs, "   ", {
    storage,
    fetchImpl: async () => { fetchCalled = true; return okFetch("不会到达"); },
  });

  assert.equal(result.ok, false);
  assert.equal(result.stage, "input");
  assert.match(result.error, /用户输入不能为空/);
  assert.equal(fetchCalled, false);
  assert.equal(storage.map.size, 0);
});
