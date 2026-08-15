// ============================================
// WEBSOCKET СЕРВЕР
// ============================================

const WebSocket = require('ws');
const clients = new Map();

function createWebSocketServer(httpServer) {
  const wss = new WebSocket.Server({ server: httpServer });

  // ✅ Heartbeat для ВСЕХ клиентов (один общий интервал, не по одному на соединение)
  function noop() {}

  wss.on('connection', (ws, req) => {
    console.log('🔌 Новое WebSocket подключение');

    let userId = null;
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        console.log('📩 Получено:', data.type);

        if (data.type === 'AUTH') {
          userId = data.telegram_id;

          // Если уже есть старое соединение этого пользователя — закрываем его аккуратно
          const oldWs = clients.get(userId);
          if (oldWs && oldWs !== ws && oldWs.readyState === 1) {
            console.log(`🔁 Закрываем старое соединение для ${userId} перед регистрацией нового`);
            try { oldWs.close(); } catch (e) {}
          }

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
      // ✅ КРИТИЧЕСКИ ВАЖНО: удаляем из Map ТОЛЬКО если там всё ещё лежит
      // именно ЭТОТ (закрывшийся) сокет. Если пользователь успел переподключиться
      // и в Map уже новый (актуальный) сокет — не трогаем его!
      if (userId && clients.get(userId) === ws) {
        clients.delete(userId);
        console.log(`❌ WebSocket disconnected for user ${userId}`);
      } else if (userId) {
        console.log(`ℹ️ Старое соединение для ${userId} закрылось, но актуальное соединение сохранено`);
      }
    });

    ws.on('error', (err) => {
      console.error('❌ WebSocket error:', err);
    });
  });

  // ✅ ОДИН общий heartbeat-интервал на весь сервер (не по одному на каждое соединение!)
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        console.log('💀 Терминируем мёртвое соединение');
        return ws.terminate();
      }
      ws.isAlive = false;
      try { ws.ping(noop); } catch (e) {}
    });
  }, 20000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  return {
    wss,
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