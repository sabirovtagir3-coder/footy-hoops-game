import React, { useState, useEffect, useRef } from 'react';
import { pvpAPI } from '../utils/api';
import { hapticFeedback, showAlert } from '../utils/telegram';
import '../styles/PvpGame.css';

function PvpGame({ user, onBack, onUserUpdate }) {
  const [screen, setScreen] = useState('menu');
  const [match, setMatch] = useState(null);
  const [selectedAction, setSelectedAction] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState(null);
  const [queueStatus, setQueueStatus] = useState({ footy: 0, hoops: 0 });
  
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  const isFooty = user.team_choice === 'FOOTY';
  const teamEmoji = isFooty ? '⚽' : '🏀';
  const teamColor = isFooty ? '#3498db' : '#e67e22';

  // ==================== WebSocket SETUP ====================

  useEffect(() => {
    connectWebSocket();
    loadQueueStatus();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  const connectWebSocket = () => {
    try {
      const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log('✅ WebSocket подключён');
        
        // Авторизация
        wsRef.current.send(JSON.stringify({
          type: 'AUTH',
          telegram_id: user.telegram_id
        }));
      };

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleWebSocketMessage(data);
        } catch (err) {
          console.error('WebSocket parse error:', err);
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
      };

      wsRef.current.onclose = () => {
        console.log('❌ WebSocket отключён, переподключаемся...');
        // Переподключиться через 3 секунды
        reconnectTimeoutRef.current = setTimeout(() => {
          connectWebSocket();
        }, 3000);
      };
    } catch (err) {
      console.error('WebSocket connection error:', err);
    }
  };

  const handleWebSocketMessage = (data) => {
    console.log('📩 WebSocket сообщение:', data.type);

    switch (data.type) {
      case 'AUTH_SUCCESS':
        console.log('✅ Авторизация успешна');
        break;

      case 'MATCH_FOUND':
        console.log('🎮 Матч найден!');
        hapticFeedback('success');
        setMatch(data.match);
        setScreen('match');
        break;

      case 'OPPONENT_ACTION_RECEIVED':
        console.log('🎯 Противник выполнил действие');
        hapticFeedback('impact');
        break;

      case 'ROUND_COMPLETE':
        console.log('✅ Раунд завершен');
        setMatch(data.match);
        setSelectedAction(null);
        setWaiting(false);
        break;

      case 'MATCH_END':
        console.log('🏆 Матч завершен');
        setMatch(data.match);
        setScreen('results');
        hapticFeedback('success');
        break;

      default:
        console.log('Unknown message type:', data.type);
    }
  };

  // ==================== ЗАГРУЗКА СТАТУСА ОЧЕРЕДИ ====================

  const loadQueueStatus = async () => {
    try {
      const res = await pvpAPI.getQueueStatus();
      setQueueStatus({
        footy: res.data.footy_in_queue,
        hoops: res.data.hoops_in_queue
      });
    } catch (err) {
      console.error('Queue status error:', err);
    }
  };

  // ==================== ПРИСОЕДИНИТЬСЯ К ОЧЕРЕДИ ====================

  const handleJoinQueue = async () => {
    hapticFeedback('impact');
    setError(null);
    setScreen('searching');

    try {
      const res = await pvpAPI.joinQueue(user.telegram_id);
      
      if (res.data.matched) {
        // Сразу нашли противника
        setMatch(res.data.match);
        setScreen('match');
        hapticFeedback('success');
      } else {
        // Ждём через WebSocket
        console.log('⏳ Ждём противника через WebSocket...');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка присоединения к очереди');
      setScreen('menu');
      hapticFeedback('error');
    }
  };

  // ==================== ПОКИНУТЬ ОЧЕРЕДЬ ====================

  const handleLeaveQueue = async () => {
    hapticFeedback('impact');
    
    try {
      await pvpAPI.leaveQueue(user.telegram_id);
    } catch (err) {
      console.error('Leave queue error:', err);
    }
    
    setScreen('menu');
  };

  // ==================== ВЫБОР ДЕЙСТВИЯ ====================

  const handleAction = async (action) => {
    if (waiting || selectedAction) return;

    hapticFeedback('impact');
    setSelectedAction(action);
    setWaiting(true);

    try {
      const res = await pvpAPI.makeAction(user.telegram_id, action);
      
      if (res.data.success) {
        console.log('✅ Действие отправлено');
        // WebSocket пришлёт обновление
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка отправки действия');
      setSelectedAction(null);
      setWaiting(false);
      hapticFeedback('error');
    }
  };

  // ==================== ВЕРНУТЬСЯ В МЕНЮ ====================

  const handleBackToMenu = () => {
    setMatch(null);
    setSelectedAction(null);
    setWaiting(false);
    setScreen('menu');
  };

  const handlePlayAgain = () => {
    setMatch(null);
    setSelectedAction(null);
    setWaiting(false);
    handleJoinQueue();
  };

  // ==================== РЕНДЕР ====================

  // ЭКРАН 1: МЕНЮ
  if (screen === 'menu') {
    return (
      <div className="pvp-container">
        <div className="pvp-header" style={{ backgroundColor: teamColor }}>
          <button className="back-btn" onClick={onBack}>← Назад</button>
          <h2>⚔️ FOOTY LEGENDS</h2>
        </div>

        <div className="pvp-menu">
          <div className="hero-section">
            <div className="hero-emoji">{teamEmoji} vs {isFooty ? '🏀' : '⚽'}</div>
            <h1>PvP БАТЛ</h1>
            <p>Играй против команды соперника!</p>
          </div>

          <div className="rules-card">
            <h3>📋 Правила:</h3>
            <ul>
              <li>⚔️ 3 раунда</li>
              <li>🎯 Выбор: Атака, Защита, Спец</li>
              <li>🏆 Победа: +50 токенов + рейтинг</li>
              <li>😢 Поражение: +20 токенов (утешение)</li>
              <li>🤝 Ничья: +30 токенов каждому</li>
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

  // ЭКРАН 2: ПОИСК
  if (screen === 'searching') {
    return (
      <div className="pvp-container">
        <div className="searching-screen">
          <div className="search-animation">
            <div className="spinner"></div>
            <div className="search-emoji">{teamEmoji}</div>
          </div>

          <h2>Ищем противника...</h2>
          <p>Ждём игрока из команды {isFooty ? 'HOOPS 🏀' : 'FOOTY ⚽'}</p>

          <div className="vs-preview">
            <div className="vs-card mine">
              <div className="team-emoji-big">{teamEmoji}</div>
              <p>{user.first_name}</p>
              <span>{user.team_choice}</span>
            </div>
            
            <div className="vs-text">VS</div>
            
            <div className="vs-card opponent">
              <div className="team-emoji-big loading">❓</div>
              <p>Поиск...</p>
              <span>{isFooty ? 'HOOPS' : 'FOOTY'}</span>
            </div>
          </div>

          <button className="cancel-btn" onClick={handleLeaveQueue}>
            ❌ Отмена
          </button>
        </div>
      </div>
    );
  }

  // ЭКРАН 3: МАТЧ
  if (screen === 'match' && match) {
    const me = match.player1.is_you ? match.player1 : match.player2;
    const opponent = match.player1.is_you ? match.player2 : match.player1;

    return (
      <div className="pvp-container">
        <div className="match-screen">
          <div className="match-header">
            <div className="match-round">
              Раунд {Math.min(match.current_round, match.total_rounds)} / {match.total_rounds}
            </div>
          </div>

          <div className="score-board">
            <div className="player-card mine">
              <div className="player-emoji">{me.team === 'FOOTY' ? '⚽' : '🏀'}</div>
              <p className="player-name">{me.first_name} (Ты)</p>
              <p className="player-team">{me.team}</p>
              <div className="player-score">{me.score}</div>
            </div>

            <div className="vs-badge">VS</div>

            <div className="player-card opponent">
              <div className="player-emoji">{opponent.team === 'FOOTY' ? '⚽' : '🏀'}</div>
              <p className="player-name">{opponent.first_name}</p>
              <p className="player-team">{opponent.team}</p>
              <div className="player-score">{opponent.score}</div>
            </div>
          </div>

          {match.rounds_history.length > 0 && (
            <div className="rounds-history">
              <h4>История раундов:</h4>
              {match.rounds_history.map((r, i) => (
                <div key={i} className="round-item">
                  <span>Раунд {r.round}:</span>
                  <span>
                    {r.player1_action} ({r.player1_score}) 
                    {r.player1_event && ` ${r.player1_event}`}
                    {' vs '}
                    {r.player2_action} ({r.player2_score})
                    {r.player2_event && ` ${r.player2_event}`}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="actions-section">
            {waiting ? (
              <div className="waiting-message">
                <div className="spinner-small"></div>
                <p>Ждём противника...</p>
                <p className="hint">Ты выбрал: <strong>{selectedAction}</strong></p>
              </div>
            ) : (
              <>
                <h3>Выбери действие:</h3>
                <div className="actions-grid">
                  <button 
                    className={`action-card attack ${selectedAction === 'ATTACK' ? 'selected' : ''}`}
                    onClick={() => handleAction('ATTACK')}
                    disabled={waiting}
                  >
                    <div className="action-emoji">⚔️</div>
                    <div className="action-name">АТАКА</div>
                    <div className="action-desc">Побеждает Защиту</div>
                  </button>

                  <button 
                    className={`action-card defend ${selectedAction === 'DEFEND' ? 'selected' : ''}`}
                    onClick={() => handleAction('DEFEND')}
                    disabled={waiting}
                  >
                    <div className="action-emoji">🛡️</div>
                    <div className="action-name">ЗАЩИТА</div>
                    <div className="action-desc">Побеждает Атаку</div>
                  </button>

                  <button 
                    className={`action-card special ${selectedAction === 'SPECIAL' ? 'selected' : ''}`}
                    onClick={() => handleAction('SPECIAL')}
                    disabled={waiting}
                  >
                    <div className="action-emoji">✨</div>
                    <div className="action-name">СПЕЦ</div>
                    <div className="action-desc">Побеждает Защиту</div>
                  </button>
                </div>

                <div className="hint-text">
                  ⚔️ Атака &gt; ✨ Спец &gt; 🛡️ Защита &gt; ⚔️ Атака
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ЭКРАН 4: РЕЗУЛЬТАТЫ
  if (screen === 'results' && match) {
    const me = match.player1.is_you ? match.player1 : match.player2;
    const opponent = match.player1.is_you ? match.player2 : match.player1;
    const myReward = match.player1.is_you ? match.player1_reward : match.player2_reward;
    
    const iWon = match.winner_id === user.telegram_id;
    const isDraw = !match.winner_id;

    return (
      <div className="pvp-container">
        <div className="results-screen">
          <div className={`result-banner ${iWon ? 'victory' : isDraw ? 'draw' : 'defeat'}`}>
            {iWon && (
              <>
                <div className="result-emoji">🏆</div>
                <h1>ПОБЕДА!</h1>
                <p>Команда {me.team} побеждает!</p>
              </>
            )}
            {isDraw && (
              <>
                <div className="result-emoji">🤝</div>
                <h1>НИЧЬЯ!</h1>
                <p>Отличный матч!</p>
              </>
            )}
            {!iWon && !isDraw && (
              <>
                <div className="result-emoji">😢</div>
                <h1>Поражение</h1>
                <p>В следующий раз получится!</p>
              </>
            )}
          </div>

          <div className="final-score-board">
            <div className="final-score">
              <div className="score-emoji">{me.team === 'FOOTY' ? '⚽' : '🏀'}</div>
              <p>{me.first_name}</p>
              <div className="big-score">{me.score}</div>
            </div>

            <div className="vs-final">:</div>

            <div className="final-score">
              <div className="score-emoji">{opponent.team === 'FOOTY' ? '⚽' : '🏀'}</div>
              <p>{opponent.first_name}</p>
              <div className="big-score">{opponent.score}</div>
            </div>
          </div>

          <div className="reward-card">
            <h3>💰 Твоя награда:</h3>
            <div className="reward-amount">
              +{myReward} {me.team === 'FOOTY' ? '$FOOTY' : '$HOOPS'}
            </div>
            {iWon && (
              <div className="rating-change positive">+50 рейтинга</div>
            )}
            {!iWon && !isDraw && (
              <div className="rating-change negative">-10 рейтинга</div>
            )}
            {isDraw && (
              <div className="rating-change">Рейтинг не изменился</div>
            )}
          </div>

          <div className="results-actions">
            <button className="play-again-btn" onClick={handlePlayAgain}>
              🎮 Играть снова
            </button>
            <button className="menu-btn" onClick={handleBackToMenu}>
              🏠 В меню
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default PvpGame;
