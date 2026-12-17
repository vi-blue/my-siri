import test from "node:test";
import assert from "node:assert/strict";
import { resolveConfig, CAPABILITIES } from "../src/config.mjs";
import { buildRequest, parseResponse, parseResponseParts, sendRequestParts } from "../src/request.mjs";
import { collectSSEText } from "../src/sse.mjs";

function geminiConfig(extra = {}) {
  return resolveConfig({
    Provider: "gemini",
    Model: "gemini-test-model",
    APIKey: "test-api-key-placeholder",
    ...extra,
  });
}

test("Gemini 配置：默认官方端点，只需模型和 Key", () => {
  const config = geminiConfig();
  assert.equal(config.ok, true);
  assert.equal(config.format, "gemini");
  assert.equal(config.baseURL, "https://generativelanguage.googleapis.com");
  assert.equal(config.capabilities.imageGen, true);
  assert.equal(CAPABILITIES.gemini.vision, true);
});

test("Gemini 请求：generateContent 端点、x-goog-api-key、systemInstruction 与 contents", () => {
  const request = buildRequest(geminiConfig(), "你好", [
    { role: "user", content: "上一问" },
    { role: "assistant", content: "上一答" },
  ]);
  assert.equal(
    request.url,
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent",
  );
  assert.equal(request.headers["x-goog-api-key"], "test-api-key-placeholder");
  assert.equal(request.headers.Authorization, undefined);
  const body = JSON.parse(request.body);
  assert.match(body.systemInstruction.parts[0].text, /Siri/);
  assert.deepEqual(body.contents.map(item => item.role), ["user", "model", "user"]);
  assert.equal(body.contents[2].parts[0].text, "你好");
  assert.equal(body.model, undefined);
});

test("Gemini 流式端点带 alt=sse", () => {
  const request = buildRequest(geminiConfig(), "你好", [], { stream: true });
  assert.match(request.url, /:streamGenerateContent\?alt=sse$/);
});

test("Gemini 视觉输入：图片以 inlineData 挂到最后一条用户消息", () => {
  const request = buildRequest(geminiConfig(), "这张图里有什么", [], {
    images: [{ mimeType: "image/png", data: "aGVsbG8=" }],
  });
  const body = JSON.parse(request.body);
  const parts = body.contents.at(-1).parts;
  assert.equal(parts[0].text, "这张图里有什么");
  assert.deepEqual(parts[1], { inlineData: { mimeType: "image/png", data: "aGVsbG8=" } });
});

test("Gemini 画图：imageOutput 设置 responseModalities", () => {
  const request = buildRequest(geminiConfig(), "画一只猫", [], { imageOutput: true });
  const body = JSON.parse(request.body);
  assert.deepEqual(body.generationConfig.responseModalities, ["TEXT", "IMAGE"]);
});

test("Gemini 响应解析：文本、图片与来源卡片", () => {
  const body = JSON.stringify({
    candidates: [{
      content: {
        role: "model",
        parts: [
          { text: "画好了。" },
          { inlineData: { mimeType: "image/png", data: "aGVsbG8=" } },
        ],
      },
      groundingMetadata: {
        groundingChunks: [{ web: { uri: "https://example.com/a", title: "示例来源" } }],
      },
      finishReason: "STOP",
    }],
  });
  const parts = parseResponseParts({ status: 200, body });
  assert.equal(parts.text, "画好了。");
  assert.deepEqual(parts.images, [{ mimeType: "image/png", data: "aGVsbG8=" }]);
  assert.deepEqual(parts.sources, [{ title: "示例来源", url: "https://example.com/a" }]);
  assert.equal(parseResponse({ status: 200, body }), "画好了。");
});

test("Gemini 安全拦截无内容时给出中文错误", () => {
  const body = JSON.stringify({ candidates: [{ finishReason: "SAFETY" }] });
  assert.throws(() => parseResponseParts({ status: 200, body }), /没有返回内容（SAFETY）/);
});

test("Gemini SSE 流式文本拼接", async () => {
  const chunks = [
    'data: {"candidates":[{"content":{"parts":[{"text":"你"}]}}]}\n\n',
    'data: {"candidates":[{"content":{"parts":[{"text":"好"}]}}]}\n\n',
  ];
  assert.equal(await collectSSEText(chunks), "你好");
});

test("sendRequestParts 返回图片结果", async () => {
  const request = buildRequest(geminiConfig(), "画一只猫", [], { imageOutput: true });
  const fetchImpl = async () => ({
    status: 200,
    body: JSON.stringify({
      candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/jpeg", data: "AA==" } }] } }],
    }),
  });
  const result = await sendRequestParts(request, fetchImpl);
  assert.equal(result.images.length, 1);
  assert.equal(result.images[0].mimeType, "image/jpeg");
});
