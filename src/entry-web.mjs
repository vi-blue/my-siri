import { handlePanelRequest } from "./panel.mjs";
import { finish, passThrough } from "./host.mjs";

(async () => {

  // 设置面板入口：iOS 设置 > 千问 > 反馈与申诉 → 面板页。
  try {
    const result = await handlePanelRequest(globalThis.$request ?? {});
    if (result.action === "respond") finish({ response: result.response });
    else await passThrough({});
  } catch {
    await passThrough({});
  }
})();
