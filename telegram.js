// Утилиты для работы с Telegram Web App

export function initTelegram() {
  if (window.Telegram?.WebApp) {
    const webApp = window.Telegram.WebApp;
    webApp.ready();
    webApp.expand();
    webApp.setHeaderColor('#667eea');
    webApp.setBackgroundColor('#764ba2');
    return webApp;
  }
  return null;
}

export function getTelegramUser() {
  const webApp = window.Telegram?.WebApp;
  
  if (webApp?.initDataUnsafe?.user) {
    return webApp.initDataUnsafe.user;
  }
  
  // Для тестирования в браузере (без Telegram)
  return {
    id: 123456789,
    first_name: 'Test',
    last_name: 'User',
    username: 'test_user'
  };
}

export function showAlert(message) {
  if (window.Telegram?.WebApp?.showAlert) {
    window.Telegram.WebApp.showAlert(message);
  } else {
    alert(message);
  }
}

export function showConfirm(message, callback) {
  if (window.Telegram?.WebApp?.showConfirm) {
    window.Telegram.WebApp.showConfirm(message, callback);
  } else {
    const result = window.confirm(message);
    callback(result);
  }
}

export function hapticFeedback(type = 'impact') {
  if (window.Telegram?.WebApp?.HapticFeedback) {
    if (type === 'impact') {
      window.Telegram.WebApp.HapticFeedback.impactOccurred('medium');
    } else if (type === 'success') {
      window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
    } else if (type === 'error') {
      window.Telegram.WebApp.HapticFeedback.notificationOccurred('error');
    }
  }
}
