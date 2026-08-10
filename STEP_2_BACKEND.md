# 🔧 ШАГ 2: BACKEND (1 час)

## 🎯 ЧТО СДЕЛАЕМ

1. Создать SQL таблицы в Supabase
2. Настроить Express сервер
3. Создать API аутентификации
4. Создать API для выбора команды

---

## 1️⃣ СОЗДАТЬ ТАБЛИЦЫ В SUPABASE (10 минут)

1. Открой свой проект в Supabase
2. Слева → **SQL Editor**
3. Нажми **"New query"**
4. Скопируй ВЕСЬ SQL код ниже и вставь
5. Нажми **"Run"** ▶️

**⬇️ SQL КОД (полная схема БД):**

Скопируй содержимое файла `backend/database.sql` (создан ниже)

---

## 2️⃣ СОЗДАТЬ BACKEND ФАЙЛЫ (30 минут)

Все файлы созданы автоматически! Просто скопируй их в свой проект.

### Файлы для backend:

1. **`backend/package.json`** - зависимости
2. **`backend/.env`** - настройки (заполни своими данными!)
3. **`backend/server.js`** - главный сервер
4. **`backend/utils/db.js`** - работа с БД
5. **`backend/routes/auth.js`** - аутентификация
6. **`backend/routes/games.js`** - основные API игр

---

## 3️⃣ УСТАНОВИТЬ ЗАВИСИМОСТИ (5 минут)

Открой терминал в папке `backend`:

```bash
cd backend
npm install
```

Подожди 1-2 минуты пока установятся все пакеты.

---

## 4️⃣ ЗАПОЛНИТЬ .ENV (5 минут)

Открой файл `backend/.env` и заполни:

```env
# Telegram Bot
TELEGRAM_BOT_TOKEN=ВСТАВЬ_СЮДА_ТОКЕН_ОТ_BOTFATHER

# Supabase
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJhbGciOiJIUzI1NiI...

# Server
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# JWT (придумай случайную строку минимум 32 символа)
JWT_SECRET=my_super_secret_key_for_footy_hoops_2026_change_it

# Игровые настройки
MIN_WITHDRAW=500
WITHDRAW_COMMISSION=0.02
GAME_TOKEN_TO_CRYPTO_RATIO=1000
```

---

## 5️⃣ ЗАПУСТИТЬ BACKEND (2 минуты)

```bash
cd backend
npm run dev
```

Должен вывести:
```
✅ FOOTY vs HOOPS Backend running on http://localhost:3000
✅ Database connected
```

---

## 6️⃣ ПРОТЕСТИРОВАТЬ (5 минут)

Открой новый терминал и выполни:

```bash
# Проверка сервера
curl http://localhost:3000/health

# Должен вернуть:
# {"status":"ok","timestamp":"..."}
```

Или открой в браузере: http://localhost:3000/health

---

## 📋 ЧЕК-ЛИСТ ЭТАПА 2

- [ ] SQL таблицы созданы в Supabase
- [ ] Все backend файлы скопированы
- [ ] `npm install` выполнен
- [ ] `.env` заполнен реальными данными
- [ ] Backend запускается (`npm run dev`)
- [ ] http://localhost:3000/health работает

---

## ✅ ГОТОВО!

Ты завершил **ШАГ 2**! 🎉

Теперь переходи к **`docs/STEP_3_FRONTEND.md`** - создание frontend! 🚀
