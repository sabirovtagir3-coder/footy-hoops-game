import React, { useState } from 'react';
import { hapticFeedback, showAlert } from '../utils/telegram';

function MainMenu({ user, setUser }) {
  const [selectedMode, setSelectedMode] = useState(null);

  const games = [
    {
      id: 'pvp',
      name: 'FOOTY LEGENDS',
      description: '⚽🏀 PvP батл в реальном времени',
      emoji: '⚔️',
      color: '#3498db',
      reward: '+50 токенов за победу'
    },
    {
      id: 'penalty',
      name: 'PENALTY SHOOTOUT',
      description: '🥅 Серия пенальти',
      emoji: '⚽',
      color: '#e74c3c',
      reward: '+100 токенов за победу'
    },
    {
      id: 'dunk',
      name: 'DUNK BATTLE',
      description: '🏀 Прыжковый батл',
      emoji: '🏀',
      color: '#f39c12',
      reward: '+80 токенов за победу'
    },
    {
      id: 'cards',
      name: 'CARD BATTLES',
      description: '🃏 Карточные батлы',
      emoji: '🃏',
      color: '#9b59b6',
      reward: '+80 токенов за победу'
    }
  ];

  const handleGameClick = (gameId) => {
    hapticFeedback('impact');
    showAlert(`Режим ${gameId.toUpperCase()} скоро будет доступен! 🚀`);
    // TODO: setSelectedMode(gameId); // Когда режимы будут готовы
  };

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
            className="game-card"
            style={{ borderLeftColor: game.color }}
            onClick={() => handleGameClick(game.id)}
          >
            <div className="game-icon">{game.emoji}</div>
            <div className="game-info">
              <h3>{game.name}</h3>
              <p>{game.description}</p>
              <span className="reward">💰 {game.reward}</span>
            </div>
            <div className="game-arrow">→</div>
          </div>
        ))}
      </div>

      {/* Нижние кнопки */}
      <div className="bottom-actions">
        <button className="action-btn">
          📊 Рейтинг
        </button>
        <button className="action-btn">
          💳 Вывод
        </button>
        <button className="action-btn">
          👥 Друзья
        </button>
      </div>
    </div>
  );
}

export default MainMenu;
