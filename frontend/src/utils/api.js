import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// ==================== AUTH ====================

export const authAPI = {
  login: (telegramUser) => api.post('/auth/login', {
    telegram_id: telegramUser.id,
    first_name: telegramUser.first_name,
    last_name: telegramUser.last_name,
    username: telegramUser.username
  }),
  
  chooseTeam: (telegram_id, team) => api.post('/auth/choose-team', {
    telegram_id,
    team
  }),
  
  getUser: (telegram_id) => api.get(`/auth/user/${telegram_id}`)
};

// ==================== GAMES ====================

export const gamesAPI = {
  getFootyLeaderboard: (limit = 50) => api.get(`/games/leaderboard/footy?limit=${limit}`),
  getHoopsLeaderboard: (limit = 50) => api.get(`/games/leaderboard/hoops?limit=${limit}`),
  getStats: () => api.get('/games/stats')
};

// ==================== PVP ====================

export const pvpAPI = {
  joinQueue: (telegram_id) => api.post('/pvp/join-queue', { telegram_id }),
  leaveQueue: (telegram_id) => api.post('/pvp/leave-queue', { telegram_id }),
  checkMatch: (telegram_id) => api.get(`/pvp/check-match/${telegram_id}`),
  getMatch: (match_id, telegram_id) => api.get(`/pvp/match/${match_id}?telegram_id=${telegram_id}`),
  makeAction: (telegram_id, action) => api.post('/pvp/action', { telegram_id, action }),
  getQueueStatus: () => api.get('/pvp/queue-status')
};

export const penaltyAPI = {
  joinQueue: (telegram_id) => api.post('/penalty/join-queue', { telegram_id }),
  leaveQueue: (telegram_id) => api.post('/penalty/leave-queue', { telegram_id }),
  getMatch: (match_id, telegram_id) => api.get(`/penalty/match/${match_id}?telegram_id=${telegram_id}`),
  makeAction: (telegram_id, shoot_direction, dive_direction) =>
    api.post('/penalty/action', { telegram_id, shoot_direction, dive_direction }),
  getQueueStatus: () => api.get('/penalty/queue-status')
};
export default api;
