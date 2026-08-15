const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../utils/db');

// ==================== ИСПОЛЬЗОВАТЬ ГЛОБАЛЬНУЮ MAP ДЛЯ WEBSOCKET ====================

// Используем ГЛОБАЛЬНУЮ map из server.js
const userWebSockets = global.userWebSockets || new Map();

// Безопасная отправка сообщений через WebSocket
function safeSend(telegramId, payload) {
  try {
    const ws = userWebSockets.get(telegramId);
    if (!ws) {
      console.log(`⚠️ WS не найдена для ${telegramId}`);
      return false;
    }
    if (ws.readyState !== 1) { // 1 = OPEN
      console.log(`⚠️ WS закрыта для ${telegramId} (readyState=${ws.readyState})`);
      userWebSockets.delete(telegramId);
      return false;
    }
    ws.send(JSON.stringify(payload));
    console.log(`✅ Отправлено сообщение типа ${payload.type} для ${telegramId}`);
    return true;
  } catch (err) {
    console.error('❌ WS send error:', err.message);
    userWebSockets.delete(telegramId);
    return false;
  }
}

// ==================== СИСТЕМА ОЧЕРЕДИ ====================

const matchQueue = { FOOTY: [], HOOPS: [] };
const activeMatches = new Map();       
const userToMatch = new Map();

// POST /api/pvp/join-queue
router.post('/join-queue', async (req, res) => {
  try {
    const { telegram_id } = req.body;

    if (!telegram_id) {
      return res.status(400).json({ success: false, error: 'telegram_id required' });
    }

    const user = await db.getUser(telegram_id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (!user.team_choice) {
      return res.status(400).json({ success: false, error: 'Choose team first!' });
    }

    if (userToMatch.has(telegram_id)) {
      const matchId = userToMatch.get(telegram_id);
      const match = activeMatches.get(matchId);
      
      return res.json({
        success: true,
        matched: true,
        match_id: matchId,
        match: getMatchInfo(match, telegram_id)
      });
    }

    const team = user.team_choice;
    const queue = matchQueue[team];

    const queueEntry = {
      telegram_id: user.telegram_id,
      username: user.username,
      first_name: user.first_name,
      rating: team === 'FOOTY' ? user.footy_rating : user.hoops_rating,
      joined_at: Date.now()
    };

    queue.push(queueEntry);
    console.log(`👤 ${user.username} (${team}) присоединился к очереди. Очередь: ${queue.length}`);

    const match = await tryCreateMatch();

    if (match && (match.player1.telegram_id === telegram_id || match.player2.telegram_id === telegram_id)) {
      return res.json({
        success: true,
        matched: true,
        match_id: match.match_id,
        match: getMatchInfo(match, telegram_id)
      });
    }

    res.json({
      success: true,
      matched: false,
      queue_position: queue.length,
      team: team,
      message: 'Ищем противника...'
    });

  } catch (error) {
    console.error('Join queue error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/pvp/leave-queue
router.post('/leave-queue', async (req, res) => {
  try {
    const { telegram_id } = req.body;

    matchQueue.FOOTY = matchQueue.FOOTY.filter(p => p.telegram_id !== telegram_id);
    matchQueue.HOOPS = matchQueue.HOOPS.filter(p => p.telegram_id !== telegram_id);

    res.json({ success: true, message: 'Left queue' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/pvp/check-match/:telegram_id
router.get('/check-match/:telegram_id', async (req, res) => {
  try {
    const telegram_id = parseInt(req.params.telegram_id);

    await tryCreateMatch();

    const matchId = userToMatch.get(telegram_id);
    
    if (!matchId) {
      const inFooty = matchQueue.FOOTY.find(p => p.telegram_id === telegram_id);
      const inHoops = matchQueue.HOOPS.find(p => p.telegram_id === telegram_id);
      
      if (inFooty || inHoops) {
        return res.json({
          success: true,
          matched: false,
          in_queue: true,
          queue_size: inFooty ? matchQueue.FOOTY.length : matchQueue.HOOPS.length
        });
      }

      return res.json({
        success: true,
        matched: false,
        in_queue: false
      });
    }

    const match = activeMatches.get(matchId);
    if (!match) {
      userToMatch.delete(telegram_id);
      return res.json({ success: true, matched: false, in_queue: false });
    }

    res.json({
      success: true,
      matched: true,
      match_id: matchId,
      match: getMatchInfo(match, telegram_id)
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== СОЗДАНИЕ МАТЧА ====================

async function tryCreateMatch() {
  if (matchQueue.FOOTY.length === 0 || matchQueue.HOOPS.length === 0) {
    return null;
  }

  const footyPlayer = matchQueue.FOOTY.shift();
  const hoopsPlayer = matchQueue.HOOPS.shift();

  const match_id = uuidv4();
  const match = {
    match_id,
    player1: footyPlayer,
    player2: hoopsPlayer,
    current_round: 1,
    total_rounds: 3,
    player1_score: 0,
    player2_score: 0,
    round_actions: {},
    rounds_history: [],
    status: 'ACTIVE',
    winner_id: null,
    winner_team: null,
    created_at: Date.now(),
    completed_at: null
  };

  activeMatches.set(match_id, match);
  userToMatch.set(footyPlayer.telegram_id, match_id);
  userToMatch.set(hoopsPlayer.telegram_id, match_id);

  console.log(`⚔️ Матч создан: ${footyPlayer.username} (FOOTY) vs ${hoopsPlayer.username} (HOOPS)`);

  const ws1 = userWebSockets.get(footyPlayer.telegram_id);
  const ws2 = userWebSockets.get(hoopsPlayer.telegram_id);

  safeSend(footyPlayer.telegram_id, {
    type: 'MATCH_FOUND',
    match_id: match_id,
    match: getMatchInfo(match, footyPlayer.telegram_id)
  });

  safeSend(hoopsPlayer.telegram_id, {
    type: 'MATCH_FOUND',
    match_id: match_id,
    match: getMatchInfo(match, hoopsPlayer.telegram_id)
  });

  return match;
}

// ==================== ЛОГИКА РАУНДА ====================

// POST /api/pvp/action
router.post('/action', async (req, res) => {
  try {
    const { telegram_id, action } = req.body;

    if (!['ATTACK', 'DEFEND', 'SPECIAL'].includes(action)) {
      return res.status(400).json({ success: false, error: 'Invalid action' });
    }

    const matchId = userToMatch.get(telegram_id);
    if (!matchId) {
      return res.status(404).json({ success: false, error: 'No active match' });
    }

    const match = activeMatches.get(matchId);
    if (!match || match.status !== 'ACTIVE') {
      return res.status(400).json({ success: false, error: 'Match not active' });
    }

    const isPlayer1 = match.player1.telegram_id === telegram_id;
    const playerNum = isPlayer1 ? 'player1' : 'player2';

    if (match.round_actions[playerNum]) {
      return res.status(400).json({ success: false, error: 'Already made action this round' });
    }

    match.round_actions[playerNum] = action;

    console.log(`🎯 ${match[playerNum].username}: ${action}`);

    const opponentId = isPlayer1 ? match.player2.telegram_id : match.player1.telegram_id;
    
    safeSend(opponentId, {
      type: 'OPPONENT_ACTION_RECEIVED',
      match_id: matchId,
      message: 'Противник выполнил действие'
    });

    // Если оба сделали ход - разрешить раунд
    if (match.round_actions.player1 && match.round_actions.player2) {
      const roundResult = resolveRound(match);

      // Отправить результат раунда обоим
      const matchInfo1 = getMatchInfo(match, match.player1.telegram_id);
      const matchInfo2 = getMatchInfo(match, match.player2.telegram_id);

      safeSend(match.player1.telegram_id, {
        type: 'ROUND_COMPLETE',
        match_id: matchId,
        match: matchInfo1
      });

      safeSend(match.player2.telegram_id, {
        type: 'ROUND_COMPLETE',
        match_id: matchId,
        match: matchInfo2
      });

      // Если матч закончился
      if (roundResult === 'MATCH_END') {
        console.log(`🏆 НАЧИНАЕМ ПРОЦЕСС ЗАВЕРШЕНИЯ МАТЧА`);
        
        await endMatch(match);

        // Отправить результаты
        const resultsInfo1 = getMatchInfo(match, match.player1.telegram_id);
        const resultsInfo2 = getMatchInfo(match, match.player2.telegram_id);

        safeSend(match.player1.telegram_id, {
          type: 'MATCH_END',
          match_id: matchId,
          match: resultsInfo1
        });

        safeSend(match.player2.telegram_id, {
          type: 'MATCH_END',
          match_id: matchId,
          match: resultsInfo2
        });
      }
    }

    res.json({
      success: true,
      action_registered: true,
      opponent_waiting: !match.round_actions[isPlayer1 ? 'player2' : 'player1']
    });

  } catch (error) {
    console.error('Action error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== РАЗРЕШЕНИЕ РАУНДА ====================

const EVENTS = [
  { name: '🔥 FIRE', chance: 0.05, bonus: 10 },
  { name: '⚡ LIGHTNING', chance: 0.03, bonus: 20 },
  { name: '🛡️ SHIELD', chance: 0.05, bonus: 5 },
  { name: '⭐ STAR', chance: 0.02, bonus: 30 }
];

function getRandomEvent() {
  const rand = Math.random();
  let cumulative = 0;
  for (const event of EVENTS) {
    cumulative += event.chance;
    if (rand < cumulative) return event;
  }
  return null;
}

function resolveRound(match) {
  const action1 = match.round_actions.player1;
  const action2 = match.round_actions.player2;
  const event1 = getRandomEvent();
  const event2 = getRandomEvent();
  let score1 = 0;
  let score2 = 0;
  if (action1 === action2) {
    score1 = 5;
    score2 = 5;
  } else if (
    (action1 === 'ATTACK' && action2 === 'SPECIAL') ||
    (action1 === 'DEFEND' && action2 === 'ATTACK') ||
    (action1 === 'SPECIAL' && action2 === 'DEFEND')
  ) {
    score1 = 15;
    score2 = 3;
  } else {
    score1 = 3;
    score2 = 15;
  }
  if (event1) score1 += event1.bonus;
  if (event2) score2 += event2.bonus;
  match.player1_score += score1;
  match.player2_score += score2;
  match.rounds_history.push({
    round: match.current_round,
    player1_action: action1,
    player2_action: action2,
    player1_score: score1,
    player2_score: score2,
    player1_event: event1?.name,
    player2_event: event2?.name,
    player1_total: match.player1_score,
    player2_total: match.player2_score
  });
  console.log(`📊 Раунд ${match.current_round}: ${match.player1.username} ${score1} - ${score2} ${match.player2.username}`);
  console.log(`📊 Счет после раунда: ${match.player1_score} - ${match.player2_score}`);
  console.log(`📊 Текущий раунд: ${match.current_round}, всего: ${match.total_rounds}`);
  match.round_actions = {};
  match.current_round++;
  // ✅ КРИТИЧЕСКИЙ КОД - ПРОВЕРКА ЗАВЕРШЕНИЯ
  console.log(`📊 Следующий раунд будет: ${match.current_round}`);
  console.log(`📊 Проверка: ${match.current_round} > ${match.total_rounds}? ${match.current_round > match.total_rounds}`);
  if (match.current_round > match.total_rounds) {
    console.log(`🏆 МАТЧ ЗАВЕРШАЕТСЯ!`);
    return 'MATCH_END';
  }
  return 'CONTINUE';

}

// ==================== КОНЕЦ МАТЧА ====================

async function endMatch(match) {
  console.log(`🏆 endMatch() вызвана для матча ${match.match_id}`);
  
  match.status = 'COMPLETED';
  match.completed_at = Date.now();

  let isDraw = match.player1_score === match.player2_score;

  if (isDraw) {
    match.winner_id = null;
    match.winner_team = 'DRAW';
  } else if (match.player1_score > match.player2_score) {
    match.winner_id = match.player1.telegram_id;
    match.winner_team = 'FOOTY';
  } else {
    match.winner_id = match.player2.telegram_id;
    match.winner_team = 'HOOPS';
  }

  const WIN_REWARD = 50;
  const LOSS_REWARD = 20;
  const DRAW_REWARD = 30;

  let player1Reward, player2Reward;

  if (isDraw) {
    player1Reward = DRAW_REWARD;
    player2Reward = DRAW_REWARD;
  } else if (match.winner_id === match.player1.telegram_id) {
    player1Reward = WIN_REWARD;
    player2Reward = LOSS_REWARD;
  } else {
    player1Reward = LOSS_REWARD;
    player2Reward = WIN_REWARD;
  }

  console.log(`💰 Награды: ${match.player1.username} ${player1Reward}, ${match.player2.username} ${player2Reward}`);

  // Начислить токены
  try {
    await db.addTokens(match.player1.telegram_id, 'FOOTY', player1Reward);
    await db.addTokens(match.player2.telegram_id, 'HOOPS', player2Reward);
    console.log(`✅ Токены начислены`);
  } catch (err) {
    console.error('❌ Ошибка при начислении токенов:', err);
  }

  // Обновить рейтинг
  if (!isDraw) {
    try {
      if (match.winner_id === match.player1.telegram_id) {
        await db.updateRating(match.player1.telegram_id, 'FOOTY', 50);
        await db.updateRating(match.player2.telegram_id, 'HOOPS', -10);
      } else {
        await db.updateRating(match.player1.telegram_id, 'FOOTY', -10);
        await db.updateRating(match.player2.telegram_id, 'HOOPS', 50);
      }
      console.log(`✅ Рейтинг обновлен`);
    } catch (err) {
      console.error('❌ Ошибка при обновлении рейтинга:', err);
    }
  }

  // Сохранить в БД
  try {
    await db.savePvpMatch({
      match_id: match.match_id,
      player1_id: match.player1.telegram_id,
      player1_team: 'FOOTY',
      player1_score: match.player1_score,
      player1_reward: player1Reward,
      player2_id: match.player2.telegram_id,
      player2_team: 'HOOPS',
      player2_score: match.player2_score,
      player2_reward: player2Reward,
      winner_id: match.winner_id,
      winner_team: match.winner_team,
      rounds_history: match.rounds_history,
      completed_at: new Date()
    });
    console.log(`✅ Матч сохранен в БД`);
  } catch (err) {
    console.error('❌ Ошибка при сохранении матча:', err);
  }

  match.player1_reward = player1Reward;
  match.player2_reward = player2Reward;

  console.log(`🏆 Матч закончен: ${match.winner_team} побеждает!`);

  // Удалить из активных через 30 секунд
  setTimeout(() => {
    console.log(`🗑️ Очистка матча ${match.match_id}`);
    userToMatch.delete(match.player1.telegram_id);
    userToMatch.delete(match.player2.telegram_id);
    activeMatches.delete(match.match_id);
  }, 30000);
}

// ==================== ИНФОРМАЦИЯ О МАТЧЕ ====================

function getMatchInfo(match, viewer_telegram_id = null) {
  const isPlayer1 = viewer_telegram_id === match.player1.telegram_id;
  
  return {
    match_id: match.match_id,
    status: match.status,
    current_round: match.current_round,
    total_rounds: match.total_rounds,
    player1: {
      telegram_id: match.player1.telegram_id,
      username: match.player1.username,
      first_name: match.player1.first_name,
      team: 'FOOTY',
      score: match.player1_score,
      rating: match.player1.rating,
      is_you: isPlayer1
    },
    player2: {
      telegram_id: match.player2.telegram_id,
      username: match.player2.username,
      first_name: match.player2.first_name,
      team: 'HOOPS',
      score: match.player2_score,
      rating: match.player2.rating,
      is_you: !isPlayer1
    },
    rounds_history: match.rounds_history,
    winner_id: match.winner_id,
    winner_team: match.winner_team,
    player1_reward: match.player1_reward,
    player2_reward: match.player2_reward
  };
}

// GET /api/pvp/match/:match_id
router.get('/match/:match_id', async (req, res) => {
  try {
    const match = activeMatches.get(req.params.match_id);
    
    if (!match) {
      return res.status(404).json({ success: false, error: 'Match not found' });
    }

    const telegram_id = req.query.telegram_id ? parseInt(req.query.telegram_id) : null;

    res.json({
      success: true,
      match: getMatchInfo(match, telegram_id)
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/pvp/queue-status
router.get('/queue-status', (req, res) => {
  res.json({
    success: true,
    footy_in_queue: matchQueue.FOOTY.length,
    hoops_in_queue: matchQueue.HOOPS.length,
    active_matches: activeMatches.size
  });
});

// ==================== WebSocket HELPERS ====================

router.registerWebSocket = (telegram_id, ws) => {
  userWebSockets.set(telegram_id, ws);
  console.log(`🔌 WebSocket registered for user ${telegram_id}`);
};

router.unregisterWebSocket = (telegram_id) => {
  userWebSockets.delete(telegram_id);
  console.log(`🔌 WebSocket unregistered for user ${telegram_id}`);
};

module.exports = router;