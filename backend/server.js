require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { createWebSocketServer } = require('./utils/websocket');

const app = express();
const server = http.createServer(app);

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
const penaltyRoutes = require('./routes/penalty');

app.use('/api/auth', authRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/pvp', pvpRoutes);
app.use('/api/penalty', penaltyRoutes);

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
// ✅ ЕДИНСТВЕННОЕ место где создаётся WebSocket сервер
createWebSocketServer(server);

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
