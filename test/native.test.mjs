import test from "node:test";
import assert from "node:assert/strict";
import {
  detectScene, parseNativeRequest, cleanSpeech, sessionIdOf,
  buildNativeTextBody, buildNativeComposeBody, buildNativeImageBody,
  splitCompose, PATTERNS,
} from "../src/native.mjs";

// 脱敏样本：结构依据公开记录的原生协议形状，内容为虚构。
const chatBody = {
  configuration: { response_configuration_group_id: "siri.multimodal.noRTI" },
  response_format: { json_schema: { content_property: "content" } },
  input: [
    { type: "message", message: { role: "user", content: [{ type: "text", text: "嘿 Siri，问千问今天天气怎么样" }] } },
  ],
};

test("detectScene 按 UA 与 group id 区分场景", () => {
  assert.equal(detectScene(chatBody, "Siri (iPhone - Version 27.3.0)").scene, "chat");
  assert.equal(detectScene(chatBody, "WritingTools (iPhone - Version 27.3.0)").scene, "compose");
  assert.equal(detectScene(chatBody, "VisualIntelligence (iPhone - Version 27.3.0)").scene, "vision");
  assert.equal(detectScene({ configuration: { response_configuration_group_id: "compose_none" } }).scene, "compose");
  assert.equal(detectScene({ response_format: { json_schema: { content_property: "body" } } }).contentKey, "body");
});

test("parseNativeRequest 解析文本与图片，清理唤起说法", () => {
  const messages = parseNativeRequest(chatBody);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].parts[0].text, "今天天气怎么样");

  const visionBody = {
    input: [{
      type: "message",
      message: {
        role: "user",
        content: [{ type: "image_url", image_url: { url: "data:image/jpeg;base64,aGVsbG8=" } }],
      },
    }],
  };
  const vision = parseNativeRequest(visionBody, { clean: false });
  assert.deepEqual(vision[0].parts[0], { type: "image", mime: "image/jpeg", data: "aGVsbG8=" });
});

test("cleanSpeech 不误伤把千问当话题的句子", () => {
  assert.equal(cleanSpeech("千问是什么"), "千问是什么");
  assert.equal(cleanSpeech("让千问帮我写一首诗"), "写一首诗");
});

test("sessionIdOf 提取追问会话号", () => {
  assert.equal(sessionIdOf("https://prod-yabuli.qianwen.com/v1/sessions/sess_abc/responses"), "sess_abc");
  assert.equal(sessionIdOf("https://prod-yabuli.qianwen.com/v1/sessions/responses"), "");
});

function parseFrames(body) {
  return body.trim().split("\n\n").map(frame => {
    const [eventLine, dataLine] = frame.split("\n");
    return { event: eventLine.replace("event: ", ""), data: JSON.parse(dataLine.replace("data: ", "")) };
  });
}

test("buildNativeTextBody 生成完整 SSE 事件序列，正文 JSON 可还原", () => {
  const body = buildNativeTextBody({
    text: "今天晴，适合出门。",
    summary: "今天天气怎么样",
    session: { id: "sess_test", resumed: false },
    uuid: () => "00000000-0000-4000-8000-000000000000",
    now: () => 1700000000,
  });
  const frames = parseFrames(body);
  assert.equal(frames[0].event, "session.created");
  assert.equal(frames.at(-1).event, "session.response.done");
  const deltas = frames
    .filter(frame => frame.event.endsWith("text.value.delta"))
    .map(frame => frame.data[frame.event].delta)
    .join("");
  const json = JSON.parse(deltas);
  assert.equal(json.content, "今天晴，适合出门。");
  assert.equal(json.summary, "今天天气怎么样");
  assert.deepEqual(json.suggestions, ["", "", ""]);
  const done = frames.at(-1).data["session.response.done"];
  assert.equal(done.model, "qwenapp-apple-tqa");
  assert.equal(done.session_id, "sess_test");
});

test("追问响应不再发 session.created", () => {
  const body = buildNativeTextBody({
    text: "好", summary: "好",
    session: { id: "sess_test", resumed: true },
  });
  assert.ok(!body.includes("session.created"));
});

test("buildNativeComposeBody 输出 body + refinements", () => {
  const body = buildNativeComposeBody({
    text: "正文内容",
    refinements: ["更简短", "更正式", "更口语"],
    session: { id: "sess_test", resumed: false },
  });
  const deltas = parseFrames(body)
    .filter(frame => frame.event.endsWith("text.value.delta"))
    .map(frame => frame.data[frame.event].delta)
    .join("");
  const json = JSON.parse(deltas);
  assert.equal(json.body, "正文内容");
  assert.deepEqual(json.refinements, ["更简短", "更正式", "更口语"]);
});

test("splitCompose 按 @@@ 拆正文和三条建议", () => {
  const { body, refinements } = splitCompose("这是正文。\n@@@\n更简短\n更正式\n更口语");
  assert.equal(body, "这是正文。");
  assert.deepEqual(refinements, ["更简短", "更正式", "更口语"]);
  const fallback = splitCompose("只有正文");
  assert.equal(fallback.refinements.length, 3);
});

test("buildNativeImageBody 含 image_generator_call 与图片 item", () => {
  const body = buildNativeImageBody({
    url: "https://yabuli-sh-prod.oss-cn-shanghai.aliyuncs.com/yabuli/image-generation/prod/final/my-siri/abc123.png",
    prompt: "a cat",
    caption: "画好了",
    summary: "画一只猫",
    session: { id: "sess_test", resumed: false },
  });
  assert.match(body, /image_generator_call\.completed/);
  assert.match(body, /image_generator_image/);
  assert.match(body, /"model":"zaodian"/);
});

test("模块 pattern 能匹配目标 URL 且不误伤其他路径", () => {
  const request = new RegExp(PATTERNS.request);
  assert.ok(request.test("https://prod-yabuli.qianwen.com/v1/sessions/responses"));
  assert.ok(request.test("https://prod-yabuli.qianwen.com/v1/sessions/sess_x/responses?a=1"));
  assert.ok(!request.test("https://prod-yabuli.qianwen.com/v1/other"));
  const web = new RegExp(PATTERNS.web);
  assert.ok(web.test("https://oauth2-open.qianwen.com/gateway/oauth/banned"));
  assert.ok(web.test("https://oauth2-open.qianwen.com/my-siri/save"));
});
