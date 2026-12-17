import test from "node:test";
import assert from "node:assert/strict";
import { APP, PARAMS, FIX_HINT, PLATFORM_NAMES, platformContract } from "../src/platform.mjs";

test("默认平台契约：Node 本地环境识别不出代理工具时回退到 Surge", () => {
	assert.equal(APP, "Surge");
	assert.equal(PARAMS, "模块参数");
	assert.equal(FIX_HINT, "请在 Surge 的模块参数里补上。");
});

test("platformContract 支持五个公开平台名称", () => {
	assert.deepEqual(PLATFORM_NAMES, ["Surge", "Loon", "Quantumult X", "Stash", "Shadowrocket"]);
});

const PLATFORM_CONTRACTS = [
	["Surge", "模块参数", "请在 Surge 的模块参数里补上。"],
	["Loon", "插件参数", "请在 Loon 的插件参数里补上。"],
	["Stash", "覆写参数", "请在 Stash 的覆写参数里补上，或在设置面板里补上（iOS 设置 > 千问 > 反馈与申诉）。"],
	["Quantumult X", "设置面板", "请在设置面板里补上（iOS 设置 > 千问 > 反馈与申诉）。"],
	["Shadowrocket", "设置面板", "请在设置面板里补上（iOS 设置 > 千问 > 反馈与申诉）。"],
];

for (const [platform, params, hint] of PLATFORM_CONTRACTS) {
	test(`${platform}：参数位置和补配置提示符合平台契约`, () => {
		assert.deepEqual(platformContract(platform), { APP: platform, PARAMS: params, FIX_HINT: hint });
	});
}

test("未知平台回退到 Surge，避免空参数位置或空提示", () => {
	assert.deepEqual(platformContract(undefined), {
		APP: "Surge",
		PARAMS: "模块参数",
		FIX_HINT: "请在 Surge 的模块参数里补上。",
	});
});
