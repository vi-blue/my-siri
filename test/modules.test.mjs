import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PATTERNS, MITM_HOSTS } from "../src/native.mjs";

const read = name => readFile(new URL(`../modules/${name}`, import.meta.url), "utf8");
const FILES = [
  "my-siri.sgmodule",
  "my-siri.shadowrocket.sgmodule",
  "my-siri.lpx",
  "my-siri.quanx.conf",
  "my-siri.stoverride",
];

test("五平台模块都含必需 MITM 域名与脚本 URL", async () => {
  for (const file of FILES) {
    const text = await read(file);
    for (const host of MITM_HOSTS) assert.ok(text.includes(host), `${file} 缺 ${host}`);
    for (const script of ["my-siri.request.js", "my-siri.web.js", "my-siri.account.js", "my-siri.image.js"]) {
      assert.ok(
        text.includes(`https://raw.githubusercontent.com/vi-blue/my-siri/main/dist/${script}`),
        `${file} 缺 ${script}`,
      );
    }
    assert.ok(text.includes(PATTERNS.request), `${file} 缺对话 pattern`);
    assert.ok(!/sk-[A-Za-z0-9]{16,}|AIza[A-Za-z0-9_-]{16,}/.test(text), `${file} 不应含真实密钥`);
  }
});

test("Surge 模块含参数声明、面板与 argument 占位符", async () => {
  const text = await read("my-siri.sgmodule");
  assert.match(text, /#!arguments = Provider:"gemini"/);
  assert.match(text, /\[Panel\]/);
  assert.match(text, /Provider="\{\{\{Provider\}\}\}"/);
  assert.match(text, /hostname = %APPEND%/);
});

test("Loon 插件含 Argument 段与 argument 对象语法", async () => {
  const text = await read("my-siri.lpx");
  assert.match(text, /\[Argument\]/);
  assert.match(text, /argument=\{Provider,/);
  assert.match(text, /\[MitM\]/);
});

test("Stash 覆写含 arguments、tiles 与 script-providers", async () => {
  const text = await read("my-siri.stoverride");
  assert.match(text, /arguments-version: 1/);
  assert.match(text, /tiles:/);
  assert.match(text, /script-providers:/);
  assert.match(text, /\$\{args\.Provider\|json\}/);
});

test("QX 重写无段头、末尾 hostname 行", async () => {
  const text = await read("my-siri.quanx.conf");
  assert.ok(!text.includes("[rewrite_local]"));
  assert.ok(!text.includes("[mitm]"));
  assert.match(text, /script-analyze-echo-response/);
  assert.match(text.trimEnd(), /hostname = prod-yabuli\.qianwen\.com/);
});
