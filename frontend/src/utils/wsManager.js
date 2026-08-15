// ============================================
// ЕДИНЫЙ WEBSOCKET МЕНЕДЖЕР (singleton)
// ============================================
// Одно соединение на всё приложение, общее для PvP, Penalty, Dunk, Cards и т.д.
// Компоненты подписываются на конкретные типы сообщений через subscribe(type, cb).

let ws = null;
let reconnectTimeout = null;
let currentTelegramId = null;
let shouldReconnect = false;

const listeners = new Map(); // type -> Set<callback>
const statusListeners = new Set(); // callback(status)

function notify(type, data) {
  const set = listeners.get(type);
  if (set) {
    set.forEach((cb) => {
      try { cb(data); } catch (e) { console.error('WS listener error:', e); }
    });
  }
}

function setStatus(status) {
  statusListeners.forEach((cb) => {
    try { cb(status); } catch (e) {}
  });
}

function openSocket() {
  const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';
  ws = new WebSocket(wsUrl);
  setStatus('connecting');

  ws.onopen = () => {
    console.log('✅ WebSocket подключён (shared)');
    setStatus('open');
    if (currentTelegramId) {
      ws.send(JSON.stringify({ type: 'AUTH', telegram_id: currentTelegramId }));
    }
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      notify(data.type, data);
      notify('*', data); // для отладки/общих слушателей
    } catch (err) {
      console.error('WebSocket parse error:', err);
    }
  };

  ws.onerror = (err) => {
    console.error('❌ WebSocket error:', err);
  };

  ws.onclose = () => {
    console.log('❌ WebSocket отключён');
    setStatus('closed');
    if (shouldReconnect) {
      reconnectTimeout = setTimeout(() => {
        if (shouldReconnect) openSocket();
      }, 3000);
    }
  };
}

/**
 * Подключиться (или переиспользовать существующее подключение) для данного telegram_id.
 * Безопасно вызывать несколько раз — если уже подключено/подключается, ничего не делает.
 */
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

/**
 * Подписаться на сообщения определённого типа.
 * Возвращает функцию отписки — обязательно вызывать в cleanup useEffect!
 */
export function subscribe(type, callback) {
  if (!listeners.has(type)) listeners.set(type, new Set());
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
  if (!ws) return 'idle';
  switch (ws.readyState) {
    case WebSocket.CONNECTING: return 'connecting';
    case WebSocket.OPEN: return 'open';
    default: return 'closed';
  }
}

export function sendRaw(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
    return true;
  }
  return false;
}
