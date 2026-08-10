# 🎨 ШАГ 3: FRONTEND (1 час)

## 🎯 ЧТО СДЕЛАЕМ

1. Создать React приложение
2. Настроить Telegram Web App SDK
3. Экран выбора команды (FOOTY или HOOPS)
4. Главное меню с 4 режимами игр

---

## 1️⃣ СОЗДАТЬ REACT ПРИЛОЖЕНИЕ (10 минут)

Открой терминал в папке `frontend`:

```bash
cd frontend
npm init -y
```

Установи зависимости:

```bash
npm install react react-dom react-router-dom axios
npm install -D @vitejs/plugin-react vite
```

---

## 2️⃣ СКОПИРУЙ ГОТОВЫЕ ФАЙЛЫ

Все файлы созданы! Просто скопируй их в свой проект:

### Файлы:

1. **`frontend/package.json`** - зависимости
2. **`frontend/vite.config.js`** - настройки Vite
3. **`frontend/index.html`** - HTML с Telegram SDK
4. **`frontend/.env.local`** - настройки
5. **`frontend/src/main.jsx`** - точка входа
6. **`frontend/src/App.jsx`** - главное приложение
7. **`frontend/src/pages/TeamChoice.jsx`** - выбор команды
8. **`frontend/src/pages/MainMenu.jsx`** - главное меню
9. **`frontend/src/utils/api.js`** - API клиент
10. **`frontend/src/utils/telegram.js`** - Telegram SDK
11. **`frontend/src/styles/App.css`** - стили

---

## 3️⃣ УСТАНОВИТЬ ЗАВИСИМОСТИ

```bash
cd frontend
npm install
```

---

## 4️⃣ ЗАПОЛНИТЬ .ENV.LOCAL

Создай файл `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:3000/api
VITE_WS_URL=ws://localhost:3000
```

---

## 5️⃣ ЗАПУСТИТЬ FRONTEND

```bash
cd frontend
npm run dev
```

Откроется на http://localhost:5173

---

## 6️⃣ ПРОТЕСТИРОВАТЬ

Открой браузер:
1. http://localhost:5173
2. Должен появиться экран выбора команды
3. Выбери FOOTY или HOOPS
4. Перейдёт в главное меню с 4 играми

---

## 📋 ЧЕК-ЛИСТ ЭТАПА 3

- [ ] Frontend файлы скопированы
- [ ] `npm install` выполнен
- [ ] `.env.local` создан
- [ ] Frontend запускается
- [ ] Экран выбора команды работает
- [ ] Главное меню отображается

---

## ✅ ГОТОВО!

Теперь переходи к **`docs/STEP_4_PVP.md`** - создание PvP режима! 🎮
