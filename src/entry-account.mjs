import { resolveConfig } from "./config.mjs";
import { loadArgs } from "./settings.mjs";
import { finish, passThrough, headerOf } from "./host.mjs";

(async () => {

  // 设置页账号名入口：把千问账号名换成当前模型名。出错或关闭时原样放行。
  function accountId(headers) {
    try {
      const token = headerOf(headers, "authorization").split(" ").pop();
      const payload = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
      const json = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, "=")));
      return json.sub ? String(json.sub) : "0";
    } catch {
      return "0";
    }
  }

  try {
    const args = loadArgs();
    if (args.EnableAccount === "0") {
      await passThrough({});
    } else {
      const config = resolveConfig(args);
      const name = config.ok ? `${config.provider} · ${config.model}` : "my-siri · 未配置";
      finish({
        response: {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ id: accountId(globalThis.$request?.headers), name }),
        },
      });
    }
  } catch {
    await passThrough({});
  }
})();
