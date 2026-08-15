// ============================================
// WEBSOCKET СЕРВЕР (SocketFlow)
// ============================================

const WebSocket = require('ws');
const clients = new Map();

function createWebSocketServer(httpServer) {
  const wss = new WebSocket.Server({ server: httpServer });

  wss.on('connection', (ws, req) => {
    console.log('🔌 Новое WebSocket подключение (SocketFlow)');
    
    let userId = null;

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        console.log('📩 Получено:', data.type);

        if (data.type === 'AUTH') {
          userId = data.telegram_id;
          clients.set(userId, ws);
          
          ws.send(JSON.stringify({
            type: 'AUTH_SUCCESS',
            message: 'WebSocket authorized'
          }));
          console.log(`✅ WebSocket authorized for user ${userId}`);
        }
      } catch (err) {
        console.error('❌ Ошибка парсинга:', err);
      }
    });

    ws.on('close', () => {
      if (userId) {
        clients.delete(userId);
        console.log(`❌ WebSocket disconnected for user ${userId}`);
      }
    });

    ws.on('error', (err) => {
      console.error('❌ WebSocket error:', err);
    });

    // ✅ Heartbeat (keepalive)
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });

    const interval = setInterval(() => {
      if (ws.isAlive === false) {
        console.log('💀 Терминируем мёртвое соединение');
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    }, 20000);

    // Очищаем интервал при закрытии
    ws.on('close', () => {
      clearInterval(interval);
    });
  });

  return {
    getClient: (userId) => clients.get(userId),
    getAllClients: () => clients,
    closeAll: () => {
      clients.forEach((ws) => ws.close());
      clients.clear();
    }
  };
}

// ============================================
// БЕЗОПАСНАЯ ОТПРАВКА
// ============================================

function safeSend(userId, payload) {
  try {
    const ws = clients.get(userId);
    if (!ws) {
      console.log(`⚠️ Клиент не найден для ${userId}`);
      return false;
    }
    if (ws.readyState !== 1) {
      console.log(`⚠️ Клиент закрыт для ${userId} (readyState: ${ws.readyState})`);
      clients.delete(userId);
      return false;
    }
    ws.send(JSON.stringify(payload));
    console.log(`✅ Отправлено ${userId}: ${payload.type}`);
    return true;
  } catch (err) {
    console.error('❌ Ошибка отправки:', err);
    clients.delete(userId);
    return false;
  }
}

module.exports = { createWebSocketServer, safeSend, clients };