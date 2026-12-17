import { resolveConfig } from "./config.mjs";
import { loadArgs } from "./settings.mjs";
import { testConnection } from "./panel.mjs";

(async () => {

  // Surge 面板 / Stash 磁贴入口：显示配置状态，点刷新时测试连接。
  const args = loadArgs();
  const config = resolveConfig(args);
  let title = "my-siri";
  let content = config.ok ? `${config.provider} · ${config.model}` : `未配置好：${config.error}`;
  let style = config.ok ? "good" : "alert";

  if (globalThis.$trigger === "button" || globalThis.$trigger === undefined) {
    const result = await testConnection(args);
    content = result.text;
    style = result.ok ? "good" : "error";
  }

  globalThis.$done?.({
    title,
    content,
    style,
    backgroundColor: style === "good" ? "#34C759" : style === "error" ? "#FF3B30" : "#FF9500",
    icon: "sparkles",
  });
})();
