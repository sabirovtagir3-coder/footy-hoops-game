import React, { useState } from 'react';
import { authAPI } from '../utils/api';
import { showAlert, hapticFeedback } from '../utils/telegram';

function TeamChoice({ user, onTeamChosen }) {
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChoose = async () => {
    if (!selectedTeam) {
      showAlert('Выбери команду!');
      return;
    }

    hapticFeedback('impact');
    setLoading(true);

    try {
      const response = await authAPI.chooseTeam(user.telegram_id, selectedTeam);
      
      if (response.data.success) {
        hapticFeedback('success');
        onTeamChosen(response.data.user);
      }
    } catch (error) {
      hapticFeedback('error');
      showAlert(error.response?.data?.error || 'Ошибка выбора команды');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="team-choice">
      <div className="title-section">
        <h1>⚽ vs 🏀</h1>
        <h2>FOOTY vs HOOPS</h2>
        <p>Выбери свою команду!</p>
        <p className="warning">⚠️ Выбор НЕЛЬЗЯ изменить!</p>
      </div>

      <div className="teams-container">
        <div 
          className={`team-card footy ${selectedTeam === 'FOOTY' ? 'selected' : ''}`}
          onClick={() => {
            hapticFeedback('impact');
            setSelectedTeam('FOOTY');
          }}
        >
          <div className="team-emoji">⚽</div>
          <h3>FOOTY</h3>
          <p>Команда футбола</p>
          <ul>
            <li>💰 Зарабатывай $FOOTY токены</li>
            <li>🏆 Играй за футбол</li>
            <li>👥 Твоё сообщество</li>
          </ul>
        </div>

        <div 
          className={`team-card hoops ${selectedTeam === 'HOOPS' ? 'selected' : ''}`}
          onClick={() => {
            hapticFeedback('impact');
            setSelectedTeam('HOOPS');
          }}
        >
          <div className="team-emoji">🏀</div>
          <h3>HOOPS</h3>
          <p>Команда баскетбола</p>
          <ul>
            <li>💰 Зарабатывай $HOOPS токены</li>
            <li>🏆 Играй за баскетбол</li>
            <li>👥 Твоё сообщество</li>
          </ul>
        </div>
      </div>

      <button 
        className="confirm-button"
        onClick={handleChoose}
        disabled={!selectedTeam || loading}
      >
        {loading ? 'Подтверждение...' : 'ПОДТВЕРДИТЬ ВЫБОР'}
      </button>

      <div className="info-box">
        <h4>📋 Правила:</h4>
        <ul>
          <li>✅ Один аккаунт = один выбор</li>
          <li>✅ Заработок только СВОЕЙ команды</li>
          <li>✅ Играешь против ДРУГОЙ команды</li>
          <li>✅ Вывод только СВОИХ токенов</li>
        </ul>
      </div>
    </div>
  );
}

export default TeamChoice;
