import test from "node:test";
import assert from "node:assert/strict";
import { buildRequest, collectSSEText, parseResponse, parseSSE, resolveConfig, runConversation, UpstreamError } from "../src/index.mjs";

const args = { BaseURL: "https://example.test/v1/", Model: "m", APIKey: "fixture", SystemPrompt: "base" };
function build(extra, history = []) {
  return buildRequest(resolveConfig({ ...args, ...extra }), "new", history);
}
const chat = { choices: [{ message: { content: "AB" } }] };
const responses = { output: [{ type: "reasoning", summary: [] }, { type: "message", content: [
  { type: "output_text", text: "A" }, { type: "output_text", text: "B" },
] }] };
const claude = { content: [{ type: "text", text: "A" }, { type: "thinking", thinking: "hidden" }, { type: "text", text: "B" }] };

for (const [provider, body] of [["openai", chat], ["responses", responses], ["anthropic", claude], ["azure", chat]]) {
  test(provider + " runs through the public conversation entry", async () => {
    const result = await runConversation({ ...args, Provider: provider }, "hello", {
      contextOptions: { key: provider }, fetchImpl: async request => {
        assert.equal(JSON.parse(request.body).stream, false);
        return { status: 200, body };
      },
    });
    assert.equal(result.reply, "AB");
    assert.deepEqual(result.context.at(-1), { role: "assistant", content: "AB" });
  });
}

test("omitted provider keeps the Chat Completions request contract", () => {
  assert.deepEqual(build({}), build({ Provider: "openai" }));
  assert.equal(build({}).url, "https://example.test/v1/chat/completions");
});

for (const base of ["https://example.test", "https://example.test/v1///", "https://example.test/v1/responses/"]) {
  test("Responses handles " + base + " with existing query", () => {
    const req = build({ RelayFormat: "responses", BaseURL: base + "?proxy=1", MaxTokens: "12" }, ["prior"]);
    assert.equal(req.url, "https://example.test/v1/responses?proxy=1");
    assert.equal(req.headers.Authorization, "Bearer fixture");
    assert.deepEqual(JSON.parse(req.body), { model: "m", stream: false, instructions: "base", max_output_tokens: 12,
      input: [{ role: "user", content: "prior" }, { role: "user", content: "new" }] });
  });
}

test("Responses top-level text takes precedence over nested output", () => {
  assert.equal(parseResponse({ status: 200, body: { ...responses, output_text: "summary" } }), "summary");
});

for (const version of [undefined, "2024-01-01"]) {
  test("Claude extracts all system turns and sets version " + version, () => {
    const req = build({ Provider: "anthropic", AnthropicVersion: version, MaxTokens: 123 }, [
      { role: "system", content: "prior system" }, { role: "assistant", content: "prior answer" },
    ]);
    const body = JSON.parse(req.body);
    assert.equal(req.url, "https://example.test/v1/messages");
    assert.equal(req.headers["x-api-key"], "fixture");
    assert.equal(req.headers["anthropic-version"], version ?? "2023-06-01");
    assert.equal(req.headers.Authorization, undefined);
    assert.equal(body.max_tokens, 123);
    assert.equal(body.system, "base\n\nprior system");
    assert.deepEqual(body.messages, [{ role: "assistant", content: "prior answer" }, { role: "user", content: "new" }]);
  });
}

for (const [base, suffix] of [
  ["", "/openai/deployments/east%20us/chat/completions?api-version=custom"],
  ["/openai/?x=1", "/openai/deployments/east%20us/chat/completions?x=1&api-version=custom"],
  ["/openai/deployments/old", "/openai/deployments/old/chat/completions?api-version=custom"],
  ["/openai/deployments/old/chat/completions/?api-version=existing", "/openai/deployments/old/chat/completions?api-version=existing"],
]) {
  test("Azure builds a deployment endpoint from " + base, () => {
    const req = build({ Provider: "azure", BaseURL: "https://azure.test" + base, AzureDeployment: "east us", AzureApiVersion: "custom" });
    assert.equal(req.url, "https://azure.test" + suffix);
    assert.equal(req.headers["api-key"], "fixture");
    assert.equal(req.headers.Authorization, undefined);
    assert.equal(JSON.parse(req.body).messages.at(-1).content, "new");
  });
}

for (const [status, error, category, code] of [
  [401, { error: { message: "bad key", code: "invalid_api_key" } }, "auth", "invalid_api_key"],
  [200, { status: "failed", error: { message: "busy", code: "server_error" } }, "server", "server_error"],
  [429, { type: "error", error: { message: "slow down", type: "rate_limit_error" } }, "rate_limit", "rate_limit_error"],
  [404, { error: { code: "DeploymentNotFound", message: "not deployed" } }, "model", "DeploymentNotFound"],
]) {
  test("preserves provider error " + code, () => {
    assert.throws(() => parseResponse({ status, body: error }), e =>
      e instanceof UpstreamError && e.code === code && e.category === category && e.status === status &&
      e.upstreamMessage === error.error.message);
  });
}

test("invalid provider and invalid relay format fail at configuration", async () => {
  for (const extra of [{ Provider: "unknown" }, { RelayFormat: "unknown" }]) {
    const result = await runConversation({ ...args, ...extra }, "hi", { fetchImpl: () => assert.fail("request sent") });
    assert.equal(result.stage, "config");
    assert.match(result.error, /不支持.*unknown/);
  }
});

test("SSE reconstructs every character boundary, multiline data, comments and metadata", async () => {
  const wire = ': ping\r\nid: 123\r\nretry: 1000\r\nevent: message\r\ndata: {"choices":[\r\ndata: {"delta":{"content":" A"}}]}\r\n\r\n' +
    'data: {"type":"response.output_text.delta","delta":"B"}\n\n' +
    'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":" C"}}';
  async function* pieces() { for (const ch of wire) yield ch; }
  const increments = [];
  for await (const delta of parseSSE(pieces())) increments.push(delta);
  assert.deepEqual(increments, [" A", "B", " C"]);
  assert.equal(await collectSSEText([wire]), " AB C");
});

test("DONE closes the input iterator without pulling another chunk", async () => {
  let closed = false;
  async function* source() {
    try {
      yield 'data: {"choices":[{"delta":{"content":"done"}}]}\n\ndata: [DO';
      yield 'NE]\r\n\r\n';
      assert.fail("read past DONE");
    } finally { closed = true; }
  }
  assert.equal(await collectSSEText(source()), "done");
  assert.equal(closed, true);
});

for (const [data, category, code] of [
  ["data: {truncated", "invalid_response", undefined],
  ['event: error\ndata: {"code":"invalid_api_key","message":"invalid key"}', "auth", "invalid_api_key"],
  ['data: {"type":"error","error":{"type":"overloaded_error","message":"busy"}}', "server", "overloaded_error"],
  ['data: {"type":"response.failed","response":{"error":{"code":"insufficient_quota"}}}', "quota", "insufficient_quota"],
  ["event: error\ndata: upstream disconnected", "upstream", undefined],
]) {
  test("SSE reports " + data, async () => {
    await assert.rejects(collectSSEText([data]), e => e instanceof UpstreamError && e.category === category && e.code === code);
  });
}
