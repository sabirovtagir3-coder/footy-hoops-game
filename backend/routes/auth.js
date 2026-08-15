const express = require('express');
const router = express.Router();
const db = require('../utils/db');

// POST /api/auth/login - Логин через Telegram
router.post('/login', async (req, res) => {
  try {
    const { telegram_id, first_name, last_name, username } = req.body;

    if (!telegram_id) {
      return res.status(400).json({ 
        success: false, 
        error: 'telegram_id required' 
      });
    }

    const user = await db.getOrCreateUser(
      telegram_id,
      first_name,
      last_name,
      username
    );

    res.json({
      success: true,
      user: {
        id: user.id,
        telegram_id: user.telegram_id,
        username: user.username,
        first_name: user.first_name,
        team_choice: user.team_choice,
        footy_balance: user.footy_balance,
        hoops_balance: user.hoops_balance,
        footy_rating: user.footy_rating,
        hoops_rating: user.hoops_rating,
        referral_code: user.referral_code
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/auth/choose-team - Выбор команды
router.post('/choose-team', async (req, res) => {
  try {
    const { telegram_id, team } = req.body;

    if (!telegram_id || !team) {
      return res.status(400).json({ 
        success: false, 
        error: 'telegram_id and team required' 
      });
    }

    const user = await db.setTeamChoice(telegram_id, team);

    res.json({
      success: true,
      message: `You chose ${team}! 🎉`,
      user: {
        team_choice: user.team_choice,
        footy_rating: user.footy_rating,
        hoops_rating: user.hoops_rating
      }
    });
  } catch (error) {
    console.error('Choose team error:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// GET /api/auth/user/:telegram_id - Получить профиль
router.get('/user/:telegram_id', async (req, res) => {
  try {
    const user = await db.getUser(parseInt(req.params.telegram_id));
    
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        telegram_id: user.telegram_id,
        username: user.username,
        first_name: user.first_name,
        team_choice: user.team_choice,  
        footy_balance: user.footy_balance,
        hoops_balance: user.hoops_balance,
        footy_rating: user.footy_rating,
        hoops_rating: user.hoops_rating
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
