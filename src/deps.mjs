// 本地测试用最小依赖入口：保留 platform.mjs 从 deps.mjs 读取 $app 的契约。
export const $app = typeof globalThis !== "undefined" ? globalThis.$app : undefined;
