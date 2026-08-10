const express = require('express');
const router = express.Router();
const db = require('../utils/db');

// GET /api/games/leaderboard/footy - Лидерборд FOOTY
router.get('/leaderboard/footy', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const leaderboard = await db.getFootyLeaderboard(limit);

    res.json({
      success: true,
      leaderboard: leaderboard.map((user, index) => ({
        rank: index + 1,
        username: user.username || user.first_name,
        rating: user.footy_rating,
        balance: user.footy_balance
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/games/leaderboard/hoops - Лидерборд HOOPS
router.get('/leaderboard/hoops', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const leaderboard = await db.getHoopsLeaderboard(limit);

    res.json({
      success: true,
      leaderboard: leaderboard.map((user, index) => ({
        rank: index + 1,
        username: user.username || user.first_name,
        rating: user.hoops_rating,
        balance: user.hoops_balance
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/games/stats - Общая статистика
router.get('/stats', async (req, res) => {
  try {
    const { count: totalUsers } = await db.supabase
      .from('users')
      .select('*', { count: 'exact', head: true });
    
    const { count: footyPlayers } = await db.supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('team_choice', 'FOOTY');
    
    const { count: hoopsPlayers } = await db.supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('team_choice', 'HOOPS');

    res.json({
      success: true,
      stats: {
        total_users: totalUsers || 0,
        footy_players: footyPlayers || 0,
        hoops_players: hoopsPlayers || 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
