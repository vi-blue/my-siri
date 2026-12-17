// 构建 dist 单文件脚本：库入口 + 五个代理入口。
// 用法：npm run build（需要先 npm install 装 esbuild）
import { build } from "esbuild";

const entries = [
  ["src/index.mjs", "dist/my-siri.js", "MySiri"],
  ["src/entry-request.mjs", "dist/my-siri.request.js"],
  ["src/entry-web.mjs", "dist/my-siri.web.js"],
  ["src/entry-account.mjs", "dist/my-siri.account.js"],
  ["src/entry-image.mjs", "dist/my-siri.image.js"],
  ["src/entry-generic.mjs", "dist/my-siri.panel.js"],
];

for (const [entry, outfile, globalName] of entries) {
  await build({
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    ...(globalName && { globalName }),
    outfile,
    banner: { js: "/* my-siri v0.2.0 | MIT License | https://github.com/vi-blue/my-siri */" },
  });
  console.log("built", outfile);
}
