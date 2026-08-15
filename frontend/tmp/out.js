let ws = null;
let reconnectTimeout = null;
let currentTelegramId = null;
let shouldReconnect = false;
const listeners = /* @__PURE__ */ new Map();
const statusListeners = /* @__PURE__ */ new Set();
function notify(type, data) {
  const set = listeners.get(type);
  if (set) {
    set.forEach((cb) => {
      try {
        cb(data);
      } catch (e) {
        console.error("WS listener error:", e);
      }
    });
  }
}
function setStatus(status) {
  statusListeners.forEach((cb) => {
    try {
      cb(status);
    } catch (e) {
    }
  });
}
function openSocket() {
  const wsUrl = import.meta.env.VITE_WS_URL || "ws://localhost:3000";
  ws = new WebSocket(wsUrl);
  setStatus("connecting");
  ws.onopen = () => {
    console.log("\u2705 WebSocket \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D (shared)");
    setStatus("open");
    if (currentTelegramId) {
      ws.send(JSON.stringify({ type: "AUTH", telegram_id: currentTelegramId }));
    }
  };
  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      notify(data.type, data);
      notify("*", data);
    } catch (err) {
      console.error("WebSocket parse error:", err);
    }
  };
  ws.onerror = (err) => {
    console.error("\u274C WebSocket error:", err);
  };
  ws.onclose = () => {
    console.log("\u274C WebSocket \u043E\u0442\u043A\u043B\u044E\u0447\u0451\u043D");
    setStatus("closed");
    if (shouldReconnect) {
      reconnectTimeout = setTimeout(() => {
        if (shouldReconnect) openSocket();
      }, 3e3);
    }
  };
}
export function connectWebSocket(telegramId) {
  currentTelegramId = telegramId;
  shouldReconnect = true;
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    return;
  }
  openSocket();
}
export function disconnectWebSocket() {
  shouldReconnect = false;
  currentTelegramId = null;
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }
  if (ws) {
    ws.onclose = null;
    ws.close();
    ws = null;
  }
}
export function subscribe(type, callback) {
  if (!listeners.has(type)) listeners.set(type, /* @__PURE__ */ new Set());
  listeners.get(type).add(callback);
  return () => {
    listeners.get(type)?.delete(callback);
  };
}
export function onConnectionChange(callback) {
  statusListeners.add(callback);
  return () => statusListeners.delete(callback);
}
export function getConnectionState() {
  if (!ws) return "idle";
  switch (ws.readyState) {
    case WebSocket.CONNECTING:
      return "connecting";
    case WebSocket.OPEN:
      return "open";
    default:
      return "closed";
  }
}
export function sendRaw(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
    return true;
  }
  return false;
}
