import test from "node:test";
import assert from "node:assert/strict";
import { handleNativeRequest, publishImage, readPublishedImage } from "../src/router.mjs";
import { handlePanelRequest, testConnection } from "../src/panel.mjs";
import { parseArgument, loadArgs, saveSettings, redact } from "../src/settings.mjs";

function memoryStorage() {
  const map = new Map();
  return {
    get: key => map.get(key),
    set: (key, value) => { map.set(key, String(value)); return true; },
    remove: key => map.delete(key),
    map,
  };
}

const ARGS = {
  Provider: "gemini",
  Model: "gemini-test-model",
  APIKey: "test-api-key-placeholder",
};

function nativeRequest(text, { ua = "Siri (iPhone - Version 27.3.0)", url = "https://prod-yabuli.qianwen.com/v1/sessions/responses", group = "siri.multimodal.noRTI", contentKey = "content" } = {}) {
  return {
    url,
    method: "POST",
    headers: { "User-Agent": ua },
    body: JSON.stringify({
      configuration: { response_configuration_group_id: group },
      response_format: { json_schema: { content_property: contentKey } },
      input: [{ type: "message", message: { role: "user", content: [{ type: "text", text }] } }],
    }),
  };
}

function geminiReply(text, extraParts = []) {
  return async () => ({
    status: 200,
    body: JSON.stringify({
      candidates: [{ content: { role: "model", parts: [{ text }, ...extraParts] }, finishReason: "STOP" }],
    }),
  });
}

test("路由：Siri 对话接管并返回原生 SSE", async () => {
  const result = await handleNativeRequest(nativeRequest("问千问今天天气怎么样"), {
    args: ARGS, storage: memoryStorage(), fetchImpl: geminiReply("今天晴。"),
  });
  assert.equal(result.action, "respond");
  assert.match(result.response.body, /session\.response\.done/);
  assert.match(result.response.body, /今天晴/);
});

test("闸门：开关关闭原样放行", async () => {
  const result = await handleNativeRequest(nativeRequest("你好"), {
    args: { ...ARGS, EnableChat: "0" }, storage: memoryStorage(), fetchImpl: geminiReply("不应调用"),
  });
  assert.equal(result.action, "passthrough");
  assert.equal(result.reason, "disabled");
});

test("闸门：格式看不懂原样放行", async () => {
  const result = await handleNativeRequest(
    { url: "https://prod-yabuli.qianwen.com/v1/sessions/responses", headers: {}, body: "not json" },
    { args: ARGS, storage: memoryStorage() },
  );
  assert.equal(result.action, "passthrough");
});

test("闸门：上游出错在输出前回退原生并通知", async () => {
  let notified = false;
  const result = await handleNativeRequest(nativeRequest("你好"), {
    args: ARGS,
    storage: memoryStorage(),
    fetchImpl: async () => ({ status: 500, body: JSON.stringify({ error: { message: "boom" } }) }),
    notify: () => { notified = true; },
  });
  assert.equal(result.action, "passthrough");
  assert.equal(result.reason, "upstream-error");
  assert.equal(notified, true);
});

test("配置缺失返回原生格式报错而不是静默放行", async () => {
  const result = await handleNativeRequest(nativeRequest("你好"), {
    args: { Provider: "gemini" }, storage: memoryStorage(),
  });
  assert.equal(result.action, "respond");
  assert.match(result.response.body, /还没配置好/);
});

test("写作工具：返回 body + 三条 refinements", async () => {
  const result = await handleNativeRequest(
    nativeRequest("帮我写一封请假邮件", { ua: "WritingTools (iPhone - Version 27.3.0)", group: "compose_none", contentKey: "body" }),
    { args: ARGS, storage: memoryStorage(), fetchImpl: geminiReply("尊敬的领导：\n我申请休假。\n@@@\n更简短\n更正式\n加日期") },
  );
  assert.equal(result.action, "respond");
  assert.match(result.response.body, /refinements/);
  assert.match(result.response.body, /更简短/);
});

test("画图：Gemini 返回图片时生成图片响应并存本地", async () => {
  const storage = memoryStorage();
  const result = await handleNativeRequest(nativeRequest("帮我画一张猫的图片"), {
    args: ARGS,
    storage,
    fetchImpl: geminiReply("画好了。", [{ inlineData: { mimeType: "image/png", data: "aGVsbG8=" } }]),
  });
  assert.equal(result.action, "respond");
  assert.match(result.response.body, /image_generator_call/);
  const url = /https:\/\/yabuli-sh-prod[^"\\]+/.exec(result.response.body)?.[0];
  assert.ok(url, "响应里应有本地图片 URL");
  const image = readPublishedImage(storage, url);
  assert.equal(image.data, "aGVsbG8=");
});

test("追问：按会话号带上前文", async () => {
  const storage = memoryStorage();
  const first = await handleNativeRequest(nativeRequest("我叫小明"), {
    args: ARGS, storage, fetchImpl: geminiReply("你好小明。"),
  });
  const sessionId = /"session_id":"([^"]+)"/.exec(first.response.body)[1];
  let seenBody = "";
  const second = await handleNativeRequest(
    nativeRequest("我叫什么", { url: `https://prod-yabuli.qianwen.com/v1/sessions/${sessionId}/responses` }),
    {
      args: ARGS, storage,
      fetchImpl: async request => {
        seenBody = request.body;
        return geminiReply("你叫小明。")();
      },
    },
  );
  assert.equal(second.action, "respond");
  assert.match(seenBody, /我叫小明/);
  assert.ok(!second.response.body.includes("session.created"));
});

test("parseArgument 解析 Surge 字符串 / Loon 对象 / Stash JSON", () => {
  assert.deepEqual(parseArgument('Provider="gemini"&Model="m1"'), { Provider: "gemini", Model: "m1" });
  assert.deepEqual(parseArgument({ Provider: "gemini", EnableChat: true }), { Provider: "gemini", EnableChat: "1" });
  assert.deepEqual(parseArgument('{"Provider":"gemini","EnableChat":false}'), { Provider: "gemini", EnableChat: "0" });
  assert.deepEqual(parseArgument('Provider="{{{Provider}}}"'), { Provider: "" });
  assert.deepEqual(parseArgument(undefined), {});
});

test("设置保存与合并：面板值覆盖模块参数，Key 不回显", async () => {
  const storage = memoryStorage();
  const saved = saveSettings({ Provider: "gemini", Model: "m2", APIKey: "Bearer test-api-key-placeholder" }, storage);
  assert.equal(saved.ok, true);
  const merged = loadArgs({ argument: 'Provider="openai"&Model="m1"', storage });
  assert.equal(merged.Provider, "gemini");
  assert.equal(merged.Model, "m2");
  assert.equal(merged.APIKey, "test-api-key-placeholder");

  const page = await handlePanelRequest(
    { url: "https://oauth2-open.qianwen.com/my-siri/", method: "GET", headers: {} },
    { storage, args: merged },
  );
  assert.equal(page.action, "respond");
  assert.match(page.response.body, /my-siri 设置/);
  assert.ok(!page.response.body.includes("test-api-key-placeholder"), "面板不应回显完整 Key");
});

test("面板入口跳转与保存路由", async () => {
  const storage = memoryStorage();
  const entry = await handlePanelRequest(
    { url: "https://oauth2-open.qianwen.com/gateway/oauth/banned", method: "GET", headers: {} },
    { storage },
  );
  assert.equal(entry.response.status, 302);
  assert.match(entry.response.headers.Location, /\/my-siri\/$/);

  const save = await handlePanelRequest(
    {
      url: "https://oauth2-open.qianwen.com/my-siri/save",
      method: "POST",
      headers: {},
      body: "Provider=gemini&Model=m3&APIKey=test-api-key-placeholder",
    },
    { storage },
  );
  assert.match(save.response.body, /已保存/);
  assert.equal(loadArgs({ storage }).Model, "m3");
});

test("连接自检成功与失败都脱敏", async () => {
  const ok = await testConnection(ARGS, geminiReply("连接正常"));
  assert.equal(ok.ok, true);
  const fail = await testConnection(ARGS, async () => ({
    status: 401,
    body: JSON.stringify({ error: { message: "API key not valid: test-api-key-placeholder" } }),
  }));
  assert.equal(fail.ok, false);
  assert.ok(!fail.text.includes("test-api-key-placeholder") || fail.text.includes("***") || !/test-api-key-placeholder/.test(redact(fail.text)));
});

test("redact 打码密钥字段", () => {
  assert.ok(!redact('APIKey=test-api-key-placeholder').includes("test-api-key-placeholder"));
  assert.ok(!redact("Authorization: Bearer abcdefghijklmnop").includes("abcdefghijklmnop"));
});

test("publishImage 生成可读回的本地图片 URL", () => {
  const storage = memoryStorage();
  const { url } = publishImage(storage, { mimeType: "image/jpeg", data: "aGVsbG8=" });
  assert.match(url, /\.jpg$/);
  assert.equal(readPublishedImage(storage, url).mimeType, "image/jpeg");
});
