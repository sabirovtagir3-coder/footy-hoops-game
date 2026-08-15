import React, { useState, useEffect } from 'react';
import { penaltyAPI } from '../utils/api';
import { hapticFeedback } from '../utils/telegram';
import { subscribe } from '../utils/wsManager';
import '../styles/PenaltyGame.css';

// 9 направлений как часы на воротах: 1=верх-лево ... 9=низ-право
const DIRECTIONS = [
  { id: 1, label: '↖️' }, { id: 2, label: '⬆️' }, { id: 3, label: '↗️' },
  { id: 4, label: '⬅️' }, { id: 5, label: '⏺️' }, { id: 6, label: '➡️' },
  { id: 7, label: '↙️' }, { id: 8, label: '⬇️' }, { id: 9, label: '↘️' }
];

function PenaltyGame({ user, onBack, onUserUpdate }) {
  const [screen, setScreen] = useState('menu');
  const [match, setMatch] = useState(null);
  const [shootDir, setShootDir] = useState(null);
  const [diveDir, setDiveDir] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState(null);
  const [queueStatus, setQueueStatus] = useState({ footy: 0, hoops: 0 });
  const [lastRoundResult, setLastRoundResult] = useState(null);

  const isFooty = user.team_choice === 'FOOTY';
  const teamEmoji = isFooty ? '⚽' : '🏀';
  const teamColor = isFooty ? '#e74c3c' : '#e67e22';

  // ==================== WEBSOCKET ПОДПИСКИ (общее соединение) ====================

  useEffect(() => {
    loadQueueStatus();

    const unsubscribers = [
      subscribe('PENALTY_MATCH_FOUND', (data) => {
        hapticFeedback('success');
        setMatch(data.match);
        setScreen('match');
      }),
      subscribe('PENALTY_OPPONENT_ACTION_RECEIVED', () => {
        hapticFeedback('impact');
      }),
      subscribe('PENALTY_ROUND_COMPLETE', (data) => {
        // Достаём результат последнего раунда для показа анимации/текста
        const history = data.match.rounds_history;
        const last = history[history.length - 1];
        setLastRoundResult(last);
        setMatch(data.match);
        setShootDir(null);
        setDiveDir(null);
        setWaiting(false);
      }),
      subscribe('PENALTY_MATCH_END', (data) => {
        setMatch(data.match);
        setScreen('results');
        hapticFeedback('success');
      })
    ];

    return () => unsubscribers.forEach((unsub) => unsub());
  }, []);

  const loadQueueStatus = async () => {
    try {
      const res = await penaltyAPI.getQueueStatus();
      setQueueStatus({ footy: res.data.footy_in_queue, hoops: res.data.hoops_in_queue });
    } catch (err) {
      console.error('Queue status error:', err);
    }
  };

  const handleJoinQueue = async () => {
    hapticFeedback('impact');
    setError(null);
    setScreen('searching');

    try {
      const res = await penaltyAPI.joinQueue(user.telegram_id);
      if (res.data.matched) {
        setMatch(res.data.match);
        setScreen('match');
        hapticFeedback('success');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка присоединения к очереди');
      setScreen('menu');
      hapticFeedback('error');
    }
  };

  const handleLeaveQueue = async () => {
    hapticFeedback('impact');
    try {
      await penaltyAPI.leaveQueue(user.telegram_id);
    } catch (err) {
      console.error(err);
    }
    setScreen('menu');
  };

  const handleSubmit = async () => {
    if (waiting || shootDir === null || diveDir === null) return;

    hapticFeedback('impact');
    setWaiting(true);

    try {
      await penaltyAPI.makeAction(user.telegram_id, shootDir, diveDir);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка отправки действия');
      setWaiting(false);
      hapticFeedback('error');
    }
  };

  const handleBackToMenu = () => {
    setMatch(null);
    setShootDir(null);
    setDiveDir(null);
    setWaiting(false);
    setLastRoundResult(null);
    setScreen('menu');
  };

  const handlePlayAgain = () => {
    handleBackToMenu();
    handleJoinQueue();
  };

  // ==================== РЕНДЕР ====================

  if (screen === 'menu') {
    return (
      <div className="penalty-container">
        <div className="penalty-header" style={{ backgroundColor: teamColor }}>
          <button className="back-btn" onClick={onBack}>← Назад</button>
          <h2>🥅 PENALTY SHOOTOUT</h2>
        </div>

        <div className="penalty-menu">
          <div className="hero-section">
            <div className="hero-emoji">⚽🧤</div>
            <h1>СЕРИЯ ПЕНАЛЬТИ</h1>
            <p>Бей и отражай одновременно!</p>
          </div>

          <div className="rules-card">
            <h3>📋 Правила:</h3>
            <ul>
              <li>🥅 5 раундов, при ничьей — доп. раунды</li>
              <li>🎯 Каждый раунд: выбери направление УДАРА и ПРЫЖКА</li>
              <li>🧤 Совпало направление прыжка с ударом соперника — сейв!</li>
              <li>🏆 Победа: +100 токенов + рейтинг</li>
              <li>😢 Поражение: +30 токенов (утешение)</li>
            </ul>
          </div>

          <div className="queue-info">
            <p>🟢 В очереди сейчас:</p>
            <div className="queue-stats">
              <div className="queue-stat">
                <span>⚽ FOOTY:</span>
                <strong>{queueStatus.footy}</strong>
              </div>
              <div className="queue-stat">
                <span>🏀 HOOPS:</span>
                <strong>{queueStatus.hoops}</strong>
              </div>
            </div>
          </div>

          {error && <div className="error-msg">{error}</div>}

          <button className="play-btn" onClick={handleJoinQueue}>
            🎮 НАЙТИ ПРОТИВНИКА
          </button>
        </div>
      </div>
    );
  }

  if (screen === 'searching') {
    return (
      <div className="penalty-container">
        <div className="searching-screen">
          <div className="search-animation">
            <div className="spinner"></div>
            <div className="search-emoji">{teamEmoji}</div>
          </div>
          <h2>Ищем противника...</h2>
          <button className="cancel-btn" onClick={handleLeaveQueue}>❌ Отмена</button>
        </div>
      </div>
    );
  }

  if (screen === 'match' && match) {
    const me = match.player1.is_you ? match.player1 : match.player2;
    const opponent = match.player1.is_you ? match.player2 : match.player1;

    return (
      <div className="penalty-container">
        <div className="penalty-match-screen">
          <div className="match-header">
            <div className="match-round">
              {match.sudden_death
                ? `⚡ Доп. раунд ${match.current_round - match.regular_rounds}`
                : `Раунд ${Math.min(match.current_round, match.regular_rounds)} / ${match.regular_rounds}`}
            </div>
          </div>

          <div className="score-board">
            <div className="player-card mine">
              <div className="player-emoji">{me.team === 'FOOTY' ? '⚽' : '🏀'}</div>
              <p className="player-name">{me.first_name} (Ты)</p>
              <div className="player-score">{me.score}</div>
            </div>
            <div className="vs-badge">:</div>
            <div className="player-card opponent">
              <div className="player-emoji">{opponent.team === 'FOOTY' ? '⚽' : '🏀'}</div>
              <p className="player-name">{opponent.first_name}</p>
              <div className="player-score">{opponent.score}</div>
            </div>
          </div>

          {lastRoundResult && (() => {
            const myShot = match.player1.is_you ? lastRoundResult.player1_shot : lastRoundResult.player2_shot;
            const opponentShot = match.player1.is_you ? lastRoundResult.player2_shot : lastRoundResult.player1_shot;
            return (
              <div className="last-round-banner">
                <span>Твой удар: {myShot?.result === 'GOAL' ? '⚽ ГОЛ!' : '🧤 ОТБИТО'}{myShot?.event ? ` ${myShot.event}` : ''}</span>
                <span>Удар соперника: {opponentShot?.result === 'GOAL' ? '⚽ ГОЛ' : '🧤 ТЫ ОТБИЛ!'}{opponentShot?.event ? ` ${opponentShot.event}` : ''}</span>
              </div>
            );
          })()}

          <div className="penalty-actions-section">
            {waiting ? (
              <div className="waiting-message">
                <div className="spinner-small"></div>
                <p>Ждём противника...</p>
              </div>
            ) : (
              <>
                <div className="direction-picker">
                  <h3>⚽ Куда бьёшь?</h3>
                  <div className="direction-grid">
                    {DIRECTIONS.map((d) => (
                      <button
                        key={`shoot-${d.id}`}
                        className={`direction-btn ${shootDir === d.id ? 'selected' : ''}`}
                        onClick={() => { hapticFeedback('impact'); setShootDir(d.id); }}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="direction-picker">
                  <h3>🧤 Куда прыгаешь (защита)?</h3>
                  <div className="direction-grid">
                    {DIRECTIONS.map((d) => (
                      <button
                        key={`dive-${d.id}`}
                        className={`direction-btn dive ${diveDir === d.id ? 'selected' : ''}`}
                        onClick={() => { hapticFeedback('impact'); setDiveDir(d.id); }}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  className="confirm-shot-btn"
                  disabled={shootDir === null || diveDir === null}
                  onClick={handleSubmit}
                >
                  ✅ ПОДТВЕРДИТЬ
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'results' && match) {
    const me = match.player1.is_you ? match.player1 : match.player2;
    const opponent = match.player1.is_you ? match.player2 : match.player1;
    const myReward = match.player1.is_you ? match.player1_reward : match.player2_reward;
    const iWon = match.winner_id === user.telegram_id;

    return (
      <div className="penalty-container">
        <div className="results-screen">
          <div className={`result-banner ${iWon ? 'victory' : 'defeat'}`}>
            <div className="result-emoji">{iWon ? '🏆' : '😢'}</div>
            <h1>{iWon ? 'ПОБЕДА!' : 'Поражение'}</h1>
          </div>

          <div className="final-score-board">
            <div className="final-score">
              <p>{me.first_name}</p>
              <div className="big-score">{me.score}</div>
            </div>
            <div className="vs-final">:</div>
            <div className="final-score">
              <p>{opponent.first_name}</p>
              <div className="big-score">{opponent.score}</div>
            </div>
          </div>

          <div className="reward-card">
            <h3>💰 Твоя награда:</h3>
            <div className="reward-amount">
              +{myReward} {me.team === 'FOOTY' ? '$FOOTY' : '$HOOPS'}
            </div>
          </div>

          <div className="results-actions">
            <button className="play-again-btn" onClick={handlePlayAgain}>🎮 Играть снова</button>
            <button className="menu-btn" onClick={handleBackToMenu}>🏠 В меню</button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default PenaltyGame;
