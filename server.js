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
  origin: '*', // В production укажи свой домен
  credentials: true
}));

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ==================== ROUTES ====================
const authRoutes = require('./routes/auth');
const gamesRoutes = require('./routes/games');

app.use('/api/auth', authRoutes);
app.use('/api/games', gamesRoutes);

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
const clients = new Map(); // telegram_id -> ws

wss.on('connection', (ws) => {
  console.log('🔌 Новое WebSocket подключение');

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      if (data.type === 'AUTH') {
        // Регистрируем клиента
        clients.set(data.telegram_id, ws);
        ws.telegram_id = data.telegram_id;
        console.log(`✅ Клиент ${data.telegram_id} авторизован`);
      }
    } catch (error) {
      console.error('WebSocket error:', error);
    }
  });

  ws.on('close', () => {
    if (ws.telegram_id) {
      clients.delete(ws.telegram_id);
      console.log(`❌ Клиент ${ws.telegram_id} отключился`);
    }
  });
});

// Экспортируем для использования в других файлах
global.wsClients = clients;
global.wss = wss;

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
╚════════════════════════════════════════╝

📡 API: http://localhost:${PORT}/api
🩺 Health: http://localhost:${PORT}/health
🔌 WebSocket: ws://localhost:${PORT}
`);
});
