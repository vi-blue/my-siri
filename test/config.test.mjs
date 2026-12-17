import test from "node:test";
import assert from "node:assert/strict";
import { resolveConfig, normalizeTimeout, isValidConfig, TIMEOUT, DEFAULT_ACCOUNT_TEXT } from "../src/config.mjs";

test("resolveConfig 补齐默认值并归一化开关", () => {
  const cfg = resolveConfig({
    BaseURL: "https://api.example.com/v1/",
    APIKey: "sk-test",
    Model: "gpt-test",
    Timeout: "20",
    EnableCompose: "0",
    EnableVision: "0",
  });

  assert.equal(cfg.ok, true);
  assert.equal(cfg.provider, "relay");
  assert.equal(cfg.baseURL, "https://api.example.com/v1/");
  assert.equal(cfg.apiKey, "sk-test");
  assert.equal(cfg.model, "gpt-test");
  assert.equal(cfg.timeout, 20);
  assert.equal(cfg.toggles.enableChat, true);
  assert.equal(cfg.toggles.enableCompose, false);
  assert.equal(cfg.toggles.enableVision, false);
  assert.equal(cfg.toggles.enableAccount, true);
  assert.equal(cfg.accountText, DEFAULT_ACCOUNT_TEXT);
});

test("resolveConfig 对缺少 BaseURL、Model、API Key 返回清晰错误", () => {
  const missingBase = resolveConfig({ APIKey: "k", Model: "m" });
  assert.equal(missingBase.ok, false);
  assert.match(missingBase.error, /Base URL/);
  assert.equal(missingBase.field, "BaseURL");

  const missingModel = resolveConfig({ BaseURL: "https://example.com/v1", APIKey: "k" });
  assert.equal(missingModel.ok, false);
  assert.match(missingModel.error, /模型名称/);

  const missingKey = resolveConfig({ Provider: "openai", BaseURL: "https://example.com/v1", Model: "m" });
  assert.equal(missingKey.ok, false);
  assert.match(missingKey.error, /API Key/);
});

test("BaseURL 必须是 http:// 或 https:// 开头", () => {
  const cfg = resolveConfig({ BaseURL: "ftp://example.com", APIKey: "k", Model: "m" });
  assert.equal(cfg.ok, false);
  assert.match(cfg.error, /http:\/\/ 或 https:\/\//);
});

const timeoutCases = [
  ["5", TIMEOUT.min],
  ["30", 30],
  ["120", TIMEOUT.max],
  ["abc", TIMEOUT.default],
  ["", TIMEOUT.default],
];

for (const [input, expected] of timeoutCases) {
  test(`normalizeTimeout(${JSON.stringify(input)}) 限制在 ${TIMEOUT.min}-${TIMEOUT.max} 秒`, () => {
    assert.equal(normalizeTimeout(input), expected);
  });
}

test("isValidConfig 只接受有效配置对象", () => {
  assert.equal(isValidConfig(resolveConfig({ BaseURL: "https://example.com/v1", APIKey: "k", Model: "m" })), true);
  assert.equal(isValidConfig(resolveConfig({})), false);
  assert.equal(isValidConfig(undefined), false);
});
