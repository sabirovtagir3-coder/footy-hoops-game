const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../utils/db');
const { safeSend } = require('../utils/websocket');

// ============================================================
// PENALTY SHOOTOUT — серия пенальти
//
// Упрощение относительно полной концепции: направление удара/прыжка —
// 9 позиций (как часы), БЕЗ отдельной "силы удара". Это снижает число
// комбинаций и делает исход предсказуемым/тестируемым. Зрелищность даёт
// небольшая случайность через события FIRE_BALL / SUPER_SAVE.
//
// Правила:
// - 5 обычных раундов. В каждом раунде ОБА игрока одновременно:
//     а) бьют по воротам соперника (выбирают направление удара 1-9)
//     б) отбивают удар соперника (выбирают направление прыжка 1-9)
//   Оба события раунда резолвятся одновременно.
// - После 5 раундов, если счёт равный — доп. раунды (по 1 удару на
//   игрока), пока не определится победитель ("сери пенальти").
// - Приоритет исходов удара: SUPER_SAVE > FIRE_BALL > совпадение
//   направлений (SAVE) > GOAL.
// ============================================================

const matchQueue = { FOOTY: [], HOOPS: [] };
const activeMatches = new Map();
const userToMatch = new Map();

const REGULAR_ROUNDS = 5;
const WIN_REWARD = 100;
const LOSS_REWARD = 30;

// ==================== ОЧЕРЕДЬ ====================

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
    console.log(`🥅 ${user.username} (${team}) в очереди Penalty. Очередь: ${queue.length}`);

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
    console.error('Penalty join-queue error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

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

router.get('/queue-status', (req, res) => {
  res.json({
    success: true,
    footy_in_queue: matchQueue.FOOTY.length,
    hoops_in_queue: matchQueue.HOOPS.length,
    active_matches: activeMatches.size
  });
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
    regular_rounds: REGULAR_ROUNDS,
    sudden_death: false,
    player1_score: 0,
    player2_score: 0,
    player1_attempts: 0,
    player2_attempts: 0,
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

  console.log(`🥅 Penalty матч создан: ${footyPlayer.username} (FOOTY) vs ${hoopsPlayer.username} (HOOPS)`);

  safeSend(footyPlayer.telegram_id, {
    type: 'PENALTY_MATCH_FOUND',
    match_id,
    match: getMatchInfo(match, footyPlayer.telegram_id)
  });

  safeSend(hoopsPlayer.telegram_id, {
    type: 'PENALTY_MATCH_FOUND',
    match_id,
    match: getMatchInfo(match, hoopsPlayer.telegram_id)
  });

  return match;
}

// ==================== ДЕЙСТВИЕ ИГРОКА ====================

// POST /api/penalty/action
// body: { telegram_id, shoot_direction: 1-9, dive_direction: 1-9 }
router.post('/action', async (req, res) => {
  try {
    const { telegram_id, shoot_direction, dive_direction } = req.body;

    const dirs = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    if (!dirs.includes(shoot_direction) || !dirs.includes(dive_direction)) {
      return res.status(400).json({ success: false, error: 'Invalid direction (1-9 required)' });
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

    match.round_actions[playerNum] = { shoot_direction, dive_direction };

    console.log(`🎯 ${match[playerNum].username}: удар→${shoot_direction}, прыжок→${dive_direction}`);

    const opponentId = isPlayer1 ? match.player2.telegram_id : match.player1.telegram_id;
    safeSend(opponentId, {
      type: 'PENALTY_OPPONENT_ACTION_RECEIVED',
      match_id: matchId,
      message: 'Противник готов'
    });

    if (match.round_actions.player1 && match.round_actions.player2) {
      const roundResult = resolveRound(match);

      const matchInfo1 = getMatchInfo(match, match.player1.telegram_id);
      const matchInfo2 = getMatchInfo(match, match.player2.telegram_id);

      safeSend(match.player1.telegram_id, {
        type: 'PENALTY_ROUND_COMPLETE',
        match_id: matchId,
        match: matchInfo1
      });

      safeSend(match.player2.telegram_id, {
        type: 'PENALTY_ROUND_COMPLETE',
        match_id: matchId,
        match: matchInfo2
      });

      if (roundResult === 'MATCH_END') {
        console.log(`🏆 Penalty матч завершается`);
        await endMatch(match);

        const resultsInfo1 = getMatchInfo(match, match.player1.telegram_id);
        const resultsInfo2 = getMatchInfo(match, match.player2.telegram_id);

        safeSend(match.player1.telegram_id, {
          type: 'PENALTY_MATCH_END',
          match_id: matchId,
          match: resultsInfo1
        });

        safeSend(match.player2.telegram_id, {
          type: 'PENALTY_MATCH_END',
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
    console.error('Penalty action error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== РАЗРЕШЕНИЕ УДАРА ====================

const EVENTS = [
  { name: '🔥 FIRE_BALL', chance: 0.08, type: 'shooter' },  // неберущийся удар
  { name: '🧤 SUPER_SAVE', chance: 0.08, type: 'keeper' }   // берёт всё
];

function rollEvent(type) {
  const rand = Math.random();
  let cumulative = 0;
  for (const event of EVENTS) {
    if (event.type !== type) continue;
    cumulative += event.chance;
    if (rand < cumulative) return event;
  }
  return null;
}

/**
 * Резолвит один удар: shooter бьёт в shootDir, keeper прыгает в diveDir.
 * Приоритет: SUPER_SAVE > FIRE_BALL > совпадение направлений (SAVE) > GOAL.
 */
function resolveKick(shootDir, diveDir) {
  const keeperEvent = rollEvent('keeper');
  if (keeperEvent) {
    return { result: 'SAVE', event: keeperEvent.name };
  }

  const shooterEvent = rollEvent('shooter');
  if (shooterEvent) {
    return { result: 'GOAL', event: shooterEvent.name };
  }

  if (shootDir === diveDir) {
    return { result: 'SAVE', event: null };
  }

  return { result: 'GOAL', event: null };
}

function resolveRound(match) {
  const a1 = match.round_actions.player1;
  const a2 = match.round_actions.player2;

  // Удар player1 по воротам player2 (player2 прыгает своим dive_direction)
  const kick1 = resolveKick(a1.shoot_direction, a2.dive_direction);
  // Удар player2 по воротам player1 (player1 прыгает своим dive_direction)
  const kick2 = resolveKick(a2.shoot_direction, a1.dive_direction);

  match.player1_attempts++;
  match.player2_attempts++;

  if (kick1.result === 'GOAL') match.player1_score++;
  if (kick2.result === 'GOAL') match.player2_score++;

  match.rounds_history.push({
    round: match.current_round,
    sudden_death: match.sudden_death,
    player1_shot: { direction: a1.shoot_direction, result: kick1.result, event: kick1.event },
    player2_shot: { direction: a2.shoot_direction, result: kick2.result, event: kick2.event },
    player1_score: match.player1_score,
    player2_score: match.player2_score
  });

  console.log(`🥅 Раунд ${match.current_round}${match.sudden_death ? ' (доп.)' : ''}: ` +
    `${match.player1.username} ${kick1.result} | ${match.player2.username} ${kick2.result} ` +
    `— счёт ${match.player1_score}:${match.player2_score}`);

  match.round_actions = {};
  match.current_round++;

  // Проверка завершения серии
  if (!match.sudden_death) {
    if (match.player1_attempts >= match.regular_rounds && match.player2_attempts >= match.regular_rounds) {
      if (match.player1_score !== match.player2_score) {
        return 'MATCH_END';
      }
      // Ничья после 5 раундов — доп. раунды до победителя
      match.sudden_death = true;
      console.log(`⚡ Ничья после ${match.regular_rounds} раундов — начинаем доп. раунды!`);
    }
  } else {
    // В доп. раундах обе команды бьют по одному разу за раунд;
    // как только счёт разошёлся при равном числе попыток — конец
    if (match.player1_score !== match.player2_score) {
      return 'MATCH_END';
    }
  }

  return 'CONTINUE';
}

// ==================== КОНЕЦ МАТЧА ====================

async function endMatch(match) {
  match.status = 'COMPLETED';
  match.completed_at = Date.now();

  if (match.player1_score > match.player2_score) {
    match.winner_id = match.player1.telegram_id;
    match.winner_team = 'FOOTY';
  } else {
    match.winner_id = match.player2.telegram_id;
    match.winner_team = 'HOOPS';
  }

  const player1Reward = match.winner_id === match.player1.telegram_id ? WIN_REWARD : LOSS_REWARD;
  const player2Reward = match.winner_id === match.player2.telegram_id ? WIN_REWARD : LOSS_REWARD;

  try {
    await db.addTokens(match.player1.telegram_id, 'FOOTY', player1Reward);
    await db.addTokens(match.player2.telegram_id, 'HOOPS', player2Reward);
    console.log(`✅ Penalty: токены начислены`);
  } catch (err) {
    console.error('❌ Ошибка при начислении токенов (penalty):', err);
  }

  try {
    if (match.winner_id === match.player1.telegram_id) {
      await db.updateRating(match.player1.telegram_id, 'FOOTY', 50);
      await db.updateRating(match.player2.telegram_id, 'HOOPS', -10);
    } else {
      await db.updateRating(match.player1.telegram_id, 'FOOTY', -10);
      await db.updateRating(match.player2.telegram_id, 'HOOPS', 50);
    }
    console.log(`✅ Penalty: рейтинг обновлён`);
  } catch (err) {
    console.error('❌ Ошибка при обновлении рейтинга (penalty):', err);
  }

  try {
    await db.savePenaltyMatch({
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
    console.log(`✅ Penalty матч сохранён в БД`);
  } catch (err) {
    console.error('❌ Ошибка при сохранении penalty-матча:', err);
  }

  match.player1_reward = player1Reward;
  match.player2_reward = player2Reward;

  console.log(`🏆 Penalty матч закончен: ${match.winner_team} побеждает (${match.player1_score}:${match.player2_score})!`);

  // ✅ Мгновенная очистка (см. конвенции проекта) — результат уже отправлен
  // обоим игрокам через safeSend() до вызова этого блока.
  userToMatch.delete(match.player1.telegram_id);
  userToMatch.delete(match.player2.telegram_id);
  activeMatches.delete(match.match_id);
}

// ==================== ИНФОРМАЦИЯ О МАТЧЕ ====================

function getMatchInfo(match, viewer_telegram_id = null) {
  const isPlayer1 = viewer_telegram_id === match.player1.telegram_id;

  return {
    match_id: match.match_id,
    status: match.status,
    current_round: match.current_round,
    regular_rounds: match.regular_rounds,
    sudden_death: match.sudden_death,
    player1: {
      telegram_id: match.player1.telegram_id,
      username: match.player1.username,
      first_name: match.player1.first_name,
      team: 'FOOTY',
      score: match.player1_score,
      attempts: match.player1_attempts,
      rating: match.player1.rating,
      is_you: isPlayer1
    },
    player2: {
      telegram_id: match.player2.telegram_id,
      username: match.player2.username,
      first_name: match.player2.first_name,
      team: 'HOOPS',
      score: match.player2_score,
      attempts: match.player2_attempts,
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

router.get('/match/:match_id', async (req, res) => {
  try {
    const match = activeMatches.get(req.params.match_id);
    if (!match) {
      return res.status(404).json({ success: false, error: 'Match not found' });
    }
    const telegram_id = req.query.telegram_id ? parseInt(req.query.telegram_id) : null;
    res.json({ success: true, match: getMatchInfo(match, telegram_id) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
