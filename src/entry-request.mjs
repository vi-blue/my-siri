import { handleNativeRequest } from "./router.mjs";
import { finish, passThrough, notify } from "./host.mjs";

(async () => {

  // Siri 对话 / 写作工具 / 视觉智能入口（http-request）。
  try {
    const result = await handleNativeRequest(globalThis.$request ?? {}, {
      notify: (title, subtitle, body) => notify(title, subtitle, body),
    });
    if (result.action === "respond") finish({ response: result.response });
    else await passThrough({});
  } catch (error) {
    notify("my-siri", "脚本出错，请求已交给千问", String(error?.message ?? error).slice(0, 80));
    await passThrough({});
  }
})();
