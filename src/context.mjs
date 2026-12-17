import { APP, defaultStorage } from "./platform.mjs";

const DEFAULT_KEY = "SiriLLMContext";
const DEFAULT_MAX_MESSAGES = 20;
const DEFAULT_MAX_CHARS = 8_000;
const ROLES = ["system", "user", "assistant"];

function isValidMessage(message) {
  if (!message || typeof message !== "object") return false;
  if (!ROLES.includes(message.role)) return false;
  return typeof message.content === "string" && message.content.length > 0;
}

function messageChars(message) {
  return typeof message.content === "string" ? message.content.length : 0;
}

function truncateMessages(messages, { maxMessages = DEFAULT_MAX_MESSAGES, maxChars = DEFAULT_MAX_CHARS } = {}) {
  const kept = messages.slice(-maxMessages);
  let total = kept.reduce((sum, message) => sum + messageChars(message), 0);
  while (kept.length > 1 && total > maxChars) {
    const removed = kept.shift();
    total -= messageChars(removed);
  }
  return kept;
}

/**
 * 对话历史管理：追加、读取、清空，并按最大消息数和字符数截断。
 * storage 可注入 mock；默认读取全局兼容存储，业务代码不使用 node:fs。
 */
export class ContextManager {
  constructor({ storage, key = DEFAULT_KEY, maxMessages = DEFAULT_MAX_MESSAGES, maxChars = DEFAULT_MAX_CHARS } = {}) {
    this.storage = storage ?? defaultStorage();
    this.key = key;
    this.maxMessages = maxMessages;
    this.maxChars = maxChars;
  }

  load() {
    let stored = this.storage?.getItem?.(this.key, []);
    if (typeof stored === "string") {
      try {
        stored = JSON.parse(stored);
      } catch {
        return [];
      }
    }
    // Older stores kept a bare array. Keep their per-message validation.
    if (!Array.isArray(stored)) {
      const messages = stored?.messages;
      return Array.isArray(messages) && messages.every(isValidMessage) ? messages : [];
    }
    return stored.filter(isValidMessage);
  }

  save(messages) {
    const kept = truncateMessages(messages, { maxMessages: this.maxMessages, maxChars: this.maxChars });
    if (this.storage?.setItem) this.storage.setItem(this.key, kept);
    return kept;
  }

  append(role, content) {
    const message = { role, content };
    if (!isValidMessage(message)) throw new Error(`消息格式不对：role 必须是 ${ROLES.join(" / ")}，content 必须是非空字符串。`);
    const messages = this.save([...this.load(), message]);
    return messages;
  }

  getMessages() {
    return this.load();
  }

  clear() {
    if (this.storage?.removeItem) this.storage.removeItem(this.key);
    else this.storage?.setItem?.(this.key, []);
    return [];
  }

  stats() {
    const messages = this.load();
    return {
      messages: messages.length,
      chars: messages.reduce((sum, message) => sum + messageChars(message), 0),
      platform: APP,
    };
  }
}

export function createContextManager(options) {
  return new ContextManager(options);
}

export { DEFAULT_MAX_MESSAGES, DEFAULT_MAX_CHARS };
