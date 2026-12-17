import test from "node:test";
import assert from "node:assert/strict";
import { ContextManager, DEFAULT_MAX_MESSAGES, DEFAULT_MAX_CHARS } from "../src/context.mjs";

function memoryStorage() {
  const map = new Map();
  return {
    map,
    getItem: (key, fallback = []) => (map.has(key) ? map.get(key) : fallback),
    setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key),
  };
}

test("上下文支持追加、读取、清空，且不写 node:fs", () => {
  const storage = memoryStorage();
  const ctx = new ContextManager({ storage });

  ctx.append("user", "你好");
  ctx.append("assistant", "你好，有什么可以帮你？");

  assert.deepEqual(ctx.getMessages(), [
    { role: "user", content: "你好" },
    { role: "assistant", content: "你好，有什么可以帮你？" },
  ]);
  assert.equal(storage.map.size, 1);

  assert.deepEqual(ctx.clear(), []);
  assert.equal(ctx.getMessages().length, 0);
});

test("上下文按最大消息数保留最近对话", () => {
  const storage = memoryStorage();
  const ctx = new ContextManager({ storage, maxMessages: 3 });
  for (let index = 1; index <= 5; index += 1) ctx.append("user", `第 ${index} 条`);

  const messages = ctx.getMessages();
  assert.equal(messages.length, 3);
  assert.deepEqual(messages.map(m => m.content), ["第 3 条", "第 4 条", "第 5 条"]);
});

test("上下文按字符数截断，只保留最近且可放下的消息", () => {
  const storage = memoryStorage();
  const ctx = new ContextManager({ storage, maxMessages: 10, maxChars: 10 });
  ctx.append("user", "短消息");
  ctx.append("assistant", "这是一条比较长的助手回复，超过十个字");

  const messages = ctx.getMessages();
  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, "assistant");
});

test("stats 输出消息数、字符数和当前平台", () => {
  const ctx = new ContextManager({ storage: memoryStorage() });
  ctx.append("user", "abc");
  const stats = ctx.stats();
  assert.equal(stats.messages, 1);
  assert.equal(stats.chars, 3);
  assert.equal(stats.platform, "Surge");
});

test("非法角色或空文本消息会抛错", () => {
  const ctx = new ContextManager({ storage: memoryStorage() });
  assert.throws(() => ctx.append("system-admin", "x"), /消息格式不对/);
  assert.throws(() => ctx.append("user", ""), /消息格式不对/);
});

test("默认截断常量与附件量级一致", () => {
  assert.equal(DEFAULT_MAX_MESSAGES, 20);
  assert.equal(DEFAULT_MAX_CHARS, 8_000);
});
