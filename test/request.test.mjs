import test from "node:test";
import assert from "node:assert/strict";
import { buildRequest, parseResponse, sendRequest, UpstreamError, failureText } from "../src/request.mjs";

const config = {
  ok: true,
  provider: "relay",
  format: "openai",
  baseURL: "https://api.example.com/v1/",
  apiKey: "test-api-key-placeholder",
  model: "gpt-test",
  system: "使用简洁中文回答。",
  timeout: 30,
};

test("buildRequest 组装标准 LLM 请求对象", () => {
  const request = buildRequest(config, "讲个短笑话", [{ role: "user", content: "历史问题" }]);

  assert.equal(request.method, "POST");
  assert.equal(request.url, "https://api.example.com/v1/chat/completions");
  assert.equal(request.headers["Content-Type"], "application/json");
  assert.equal(request.headers.Authorization, "Bearer test-api-key-placeholder");
  assert.equal(request.timeout, 30);

  const body = JSON.parse(request.body);
  assert.equal(body.model, "gpt-test");
  assert.equal(body.stream, false);
  assert.deepEqual(body.messages, [
    { role: "system", content: "使用简洁中文回答。" },
    { role: "user", content: "历史问题" },
    { role: "user", content: "讲个短笑话" },
  ]);
});

test("buildRequest 接受字符串历史并校验有效配置", () => {
  const request = buildRequest(config, "你好", ["上一轮"]);
  const body = JSON.parse(request.body);
  assert.deepEqual(body.messages[1], { role: "user", content: "上一轮" });

  assert.throws(() => buildRequest({ ok: false }, "你好"), /配置不可用/);
});

test("parseResponse 提取 OpenAI 兼容回复文本", () => {
  const body = JSON.stringify({ choices: [{ message: { content: "你好，这是回答。" } }] });
  assert.equal(parseResponse({ status: 200, body }), "你好，这是回答。");

  const streamingBody = JSON.stringify({ choices: [{ delta: { content: "流式片段" } }] });
  assert.equal(parseResponse({ status: 201, body: streamingBody }), "流式片段");
});

const invalidResponses = [
  [404, JSON.stringify({ error: "not found" }), /上游返回 404/],
  [500, "内部错误", /上游返回 500/],
  [200, "<html>bad</html>", /不是 JSON/],
  [200, "", /内容是空的/],
  [200, JSON.stringify({ choices: [] }), /没有可读取的回复文本/],
];

for (const [status, body, expected] of invalidResponses) {
  test(`parseResponse 对 status=${status} 给出可预期错误`, () => {
    let caught;
    assert.throws(() => {
      try {
        parseResponse({ status, body });
      } catch (error) {
        caught = error;
        throw error;
      }
    }, UpstreamError);
    assert.match(caught.message, expected);
  });
}

test("sendRequest 调用注入 fetch，并把网络错误归一为 UpstreamError", async () => {
  const request = buildRequest(config, "你好");
  const fetchOk = async () => ({ status: 200, body: JSON.stringify({ choices: [{ message: { content: "好" } }] }) });
  assert.equal(await sendRequest(request, fetchOk), "好");

  const fetchFail = async () => { throw new Error("network down"); };
  let caught;
  await assert.rejects(async () => {
    try {
      await sendRequest(request, fetchFail);
    } catch (error) {
      caught = error;
      throw error;
    }
  }, UpstreamError);
  assert.match(caught.message, /连不上模型服务：network down/);
});

test("failureText 兼容字符串和 Error 错误", () => {
  assert.equal(failureText("string error"), "string error");
  assert.equal(failureText(new Error("error message")), "error message");
});
