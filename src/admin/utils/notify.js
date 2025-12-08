import { message } from "antd";

// fallback when provider isn't used
let fallbackApi = null;

export function setFallbackApi(api) {
  fallbackApi = api;
}

export function showMessage(type, content, options = {}) {
  const api = fallbackApi || message;

  // If api is the antd message module, open directly
  if (api.open) {
    // message.open
    api.open({ type, content, ...options });
    return;
  }

  // Otherwise api is the messageApi instance from useMessage
  if (typeof api === "object" && api !== null) {
    api.open({ type, content, ...options });
    return;
  }
}
