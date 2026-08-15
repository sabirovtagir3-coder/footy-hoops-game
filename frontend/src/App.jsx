import React, { useState, useEffect } from 'react';
import { initTelegram, getTelegramUser, showAlert } from './utils/telegram';
import { authAPI } from './utils/api';
import TeamChoice from './pages/TeamChoice';
import MainMenu from './pages/MainMenu';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    try {
      // Инициализация Telegram
      initTelegram();
      
      // Получить данные пользователя
      const telegramUser = getTelegramUser();
      
      // Логин на сервере
      const response = await authAPI.login(telegramUser);
      
      if (response.data.success) {
        setUser(response.data.user);
      } else {
        setError('Ошибка входа');
      }
    } catch (err) {
      console.error('Init error:', err);
      setError(err.message || 'Не удалось подключиться к серверу');
    } finally {
      setLoading(false);
    }
  };

  const handleTeamChosen = (updatedUser) => {
    setUser({ ...user, ...updatedUser });
  };

  if (loading) {
    return (
      <div className="app-loading">
        <div className="loader">
          <h1>⚽ vs 🏀</h1>
          <p>Загрузка...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-error">
        <h1>😢 Ошибка</h1>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Попробовать снова
        </button>
      </div>
    );
  }

  // Если команда не выбрана - показать выбор
  if (!user?.team_choice) {
    return <TeamChoice user={user} onTeamChosen={handleTeamChosen} />;
  }

  // Иначе - главное меню
  return <MainMenu user={user} setUser={setUser} />;
}

export default App;
