import { rawStorage } from "./platform.mjs";
import { readPublishedImage } from "./router.mjs";
import { finish, passThrough } from "./host.mjs";

(async () => {

  // 本地图片入口：Siri 打开生成图片的 URL 时，从本地存储交出图片字节。
  function base64ToBytes(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  try {
    const image = readPublishedImage(rawStorage(), globalThis.$request?.url);
    if (image?.data) {
      finish({
        response: {
          status: 200,
          headers: { "Content-Type": image.mimeType ?? "image/png", "Cache-Control": "no-store" },
          body: base64ToBytes(image.data),
        },
      });
    } else {
      await passThrough({});
    }
  } catch {
    await passThrough({});
  }
})();
