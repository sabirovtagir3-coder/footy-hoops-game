import React, { useState, useEffect } from 'react';
import { hapticFeedback, showAlert } from '../utils/telegram';
import { connectWebSocket, disconnectWebSocket } from '../utils/wsManager';
import PvpGame from './PvpGame';
import PenaltyGame from './PenaltyGame';

function MainMenu({ user, setUser }) {
  const [currentGame, setCurrentGame] = useState(null);

  // ✅ ЕДИНОЕ WebSocket-подключение на весь сеанс пользователя
  useEffect(() => {
    connectWebSocket(user.telegram_id);
    
    return () => {
      disconnectWebSocket();
    };
  }, [user.telegram_id]); 

  const games = [
    {
      id: 'pvp',
      name: 'FOOTY LEGENDS',
      description: '⚽🏀 PvP батл в реальном времени',
      emoji: '⚔️',
      color: '#3498db',
      reward: '+50 токенов за победу',
      available: true  // ✅ ДОСТУПНО
    },
    {
      id: 'penalty',
      name: 'PENALTY SHOOTOUT',
      description: '🥅 Серия пенальти',
      emoji: '⚽',
      color: '#e74c3c',
      reward: '+100 токенов за победу',
      available: true  // ✅ ДОСТУПНО
    },
    {
      id: 'dunk',
      name: 'DUNK BATTLE',
      description: '🏀 Прыжковый батл',
      emoji: '🏀',
      color: '#f39c12',
      reward: '+80 токенов за победу',
      available: false
    },
    {
      id: 'cards',
      name: 'CARD BATTLES',
      description: '🃏 Карточные батлы',
      emoji: '🃏',
      color: '#9b59b6',
      reward: '+80 токенов за победу',
      available: false
    }
  ];

  const handleGameClick = (game) => {
    hapticFeedback('impact');
    
    if (!game.available) {
      showAlert(`Режим "${game.name}" скоро будет доступен! 🚀`);
      return;
    }
    
    setCurrentGame(game.id);
  };

  const handleUserUpdate = async () => {
    // Обновить данные пользователя
    try {
      const { authAPI } = await import('../utils/api');
      const res = await authAPI.getUser(user.telegram_id);
      if (res.data.success) {
        setUser(res.data.user);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Если играет в PvP
  if (currentGame === 'pvp') {
    return (
      <PvpGame 
        user={user} 
        onBack={() => {
          setCurrentGame(null);
          handleUserUpdate();
        }}
        onUserUpdate={handleUserUpdate}
      />
    );
  }

  // Если играет в Penalty
  if (currentGame === 'penalty') {
    return (
      <PenaltyGame
        user={user}
        onBack={() => {
          setCurrentGame(null);
          handleUserUpdate();
        }}
        onUserUpdate={handleUserUpdate}
      />
    );
  }

  const isFooty = user.team_choice === 'FOOTY';
  const teamEmoji = isFooty ? '⚽' : '🏀';
  const teamColor = isFooty ? '#3498db' : '#e67e22';
  const balance = isFooty ? user.footy_balance : user.hoops_balance;
  const rating = isFooty ? user.footy_rating : user.hoops_rating;
  const tokenName = isFooty ? '$FOOTY' : '$HOOPS';

  return (
    <div className="main-menu">
      {/* Хедер с профилем */}
      <div className="profile-header" style={{ backgroundColor: teamColor }}>
        <div className="profile-info">
          <div className="team-badge">{teamEmoji}</div>
          <div className="player-info">
            <h3>{user.first_name}</h3>
            <p>Команда: {user.team_choice}</p>
          </div>
        </div>
        
        <div className="stats-row">
          <div className="stat">
            <span className="label">Баланс</span>
            <span className="value">{balance} {tokenName}</span>
          </div>
          <div className="stat">
            <span className="label">Рейтинг</span>
            <span className="value">{rating}</span>
          </div>
        </div>
      </div>

      {/* Список игр */}
      <div className="games-list">
        <h2>🎮 ВЫБЕРИ РЕЖИМ</h2>
        
        {games.map(game => (
          <div 
            key={game.id}
            className={`game-card ${!game.available ? 'disabled' : ''}`}
            style={{ borderLeftColor: game.color }}
            onClick={() => handleGameClick(game)}
          >
            <div className="game-icon">{game.emoji}</div>
            <div className="game-info">
              <h3>
                {game.name}
                {game.available && <span className="badge-new">🔥 ДОСТУПНО</span>}
              </h3>
              <p>{game.description}</p>
              <span className="reward">💰 {game.reward}</span>
            </div>
            <div className="game-arrow">→</div>
          </div>
        ))}
      </div>

      {/* Нижние кнопки */}
      <div className="bottom-actions">
        <button className="action-btn" onClick={() => showAlert('Скоро!')}>
          📊 Рейтинг
        </button>
        <button className="action-btn" onClick={() => showAlert('Скоро!')}>
          💳 Вывод
        </button>
        <button className="action-btn" onClick={() => showAlert('Скоро!')}>
          👥 Друзья
        </button>
      </div>
    </div>
  );
}

export default MainMenu;
