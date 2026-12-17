import { serviceError, UpstreamError } from "./llm-shared.mjs";

// Emit complete lines only. A CR and its LF may arrive in different chunks.
async function* lines(chunks) {
  let pending = "";
  for await (const chunk of typeof chunks === "string" ? [chunks] : chunks) {
    if (typeof chunk !== "string") throw new TypeError("SSE 解析需要已解码的字符串块。");
    const parts = chunk.split("\n");
    parts[0] = pending + parts[0];
    pending = parts.pop();
    for (const line of parts) yield line.replace(/\r$/, "");
  }
  if (pending) yield pending.replace(/\r$/, "");
  yield ""; // Flush a final data event without a trailing blank line.
}

function decodeEvent(data, event) {
  let json;
  try {
    json = JSON.parse(data);
  } catch (cause) {
    if (event === "error") throw serviceError(undefined, data);
    throw new UpstreamError("流式响应不是有效的 JSON。", undefined, { category: "invalid_response", cause });
  }
  if (event === "error" || json?.error || json?.type === "error" ||
      event === "response.failed" || json?.type === "response.failed") throw serviceError(undefined, json);
  const type = json?.type ?? event;
  // Gemini streamGenerateContent?alt=sse：candidates[0].content.parts[].text
  const geminiParts = json?.candidates?.[0]?.content?.parts;
  if (Array.isArray(geminiParts)) {
    return geminiParts.filter(part => typeof part?.text === "string").map(part => part.text).join("");
  }
  if (type === "response.output_text.delta") return json.delta;
  if (type === "content_block_delta" && json.delta?.type === "text_delta") return json.delta.text;
  return json?.choices?.[0]?.delta?.content;
}

/** Yield text increments from an iterable or async iterable of decoded SSE chunks. */
export async function* parseSSE(chunks) {
  let fields = [];
  let event = "";
  for await (const line of lines(chunks)) {
    if (line === "") {
      if (fields.length) {
        const data = fields.join("\n");
        if (data.trim() === "[DONE]" && event !== "error") return;
        const delta = decodeEvent(data, event);
        if (typeof delta === "string" && delta.length) yield delta;
      } else if (event === "error" || event === "response.failed") {
        throw serviceError(undefined, event);
      }
      fields = [];
      event = "";
    } else if (line.startsWith("data:") || line === "data") {
      fields.push(line.slice(5).replace(/^ /, ""));
    } else if (line.startsWith("event:")) {
      event = line.slice(6).trim();
    }
  }
}

export async function collectSSEText(chunks) {
  const parts = [];
  for await (const delta of parseSSE(chunks)) parts.push(delta);
  return parts.join("");
}
