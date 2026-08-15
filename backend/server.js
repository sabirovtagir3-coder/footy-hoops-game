require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;

// ==================== MIDDLEWARE ====================
app.use(express.json());
app.use(cors({
  origin: '*',
  credentials: true
}));

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ==================== ROUTES ====================
const authRoutes = require('./routes/auth');
const gamesRoutes = require('./routes/games');
const pvpRoutes = require('./routes/pvp');

app.use('/api/auth', authRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/pvp', pvpRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: '⚽ FOOTY vs HOOPS Backend работает!',
    timestamp: new Date().toISOString(),
    modes: ['PvP', 'Penalty', 'Dunk', 'Cards']
  });
});

// ==================== WEBSOCKET ====================

const userWebSockets = new Map(); // telegram_id -> ws

wss.on('connection', (ws) => {
  console.log('🔌 Новое WebSocket подключение');
  
  let userTelegramId = null;

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      if (data.type === 'AUTH') {
        // Авторизация клиента
        userTelegramId = data.telegram_id;
        userWebSockets.set(userTelegramId, ws);
        console.log(`✅ WebSocket authorized for user ${userTelegramId}`);
        
        ws.send(JSON.stringify({
          type: 'AUTH_SUCCESS',
          message: 'WebSocket подключение установлено'
        }));
      }
    } catch (error) {
      console.error('WebSocket message error:', error);
    }
  });

  ws.on('close', () => {
    if (userTelegramId) {
      userWebSockets.delete(userTelegramId);
      console.log(`❌ WebSocket disconnected for user ${userTelegramId}`);
    }
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// После создания wss, добавь:

function noop() {}
function heartbeat() {
  this.isAlive = true;
}

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', heartbeat);
});

// Ping каждые 30 секунд
const interval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) {
      console.log('💀 Терминируем мёртвое соединение');
      return ws.terminate();
    }
    ws.isAlive = false;
    try { ws.ping(noop); } catch (e) {}
  });
}, 30000);

// Сохранить в глобальный scope для использования в routes
global.userWebSockets = userWebSockets;

// ==================== ERROR HANDLING ====================
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

// ==================== START ====================
server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║  ⚽ FOOTY vs HOOPS BACKEND            ║
║  🚀 Запущен на порту ${PORT}              ║
║  🎮 4 режима игр готовы!              ║
║  🔌 WebSocket подключен!              ║
╚════════════════════════════════════════╝

📡 API: http://localhost:${PORT}/api
🩺 Health: http://localhost:${PORT}/health
🔌 WebSocket: ws://localhost:${PORT}
`);
});
