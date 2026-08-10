# 📦 ШАГ 1: ПОДГОТОВКА (30 минут)

## 🎯 ЧТО НУЖНО СДЕЛАТЬ

1. Установить Node.js
2. Создать Telegram бота
3. Создать Supabase проект
4. Создать GitHub репозиторий
5. Настроить рабочую папку

---

## 1️⃣ УСТАНОВИТЬ NODE.JS (5 минут)

### Windows / Mac / Linux

1. Перейти на https://nodejs.org/
2. Скачать **LTS версию** (18+ или 20+)
3. Установить
4. Проверить в терминале:

```bash
node --version
# Должно вывести: v18.x.x или выше

npm --version
# Должно вывести: 9.x.x или выше
```

✅ **Готово!** Node.js установлен.

---

## 2️⃣ СОЗДАТЬ TELEGRAM БОТА (5 минут)

### Инструкция:

1. Открой Telegram
2. Найди **@BotFather**
3. Отправь команду: `/newbot`
4. Введи имя бота: `FOOTY vs HOOPS Game`
5. Введи username (должен заканчиваться на _bot):
   - Пример: `footy_vs_hoops_game_bot`
6. **Сохрани токен!** Выглядит так:
   ```
   1234567890:ABCdefGhIjKlMnOpQrStUvWxYz
   ```

### Настроить Web App:
1. Отправь **@BotFather**: `/setmenubutton`
2. Выбери своего бота
3. Отправь: `🎮 Играть`
4. Отправь URL: `https://your-app.vercel.app` (пока пропусти, потом настроим)

✅ **Готово!** Бот создан. Сохрани токен - он понадобится!

---

## 3️⃣ СОЗДАТЬ SUPABASE ПРОЕКТ (10 минут)

### Инструкция:

1. Перейти на https://supabase.com
2. Нажать **"Start your project"**
3. Sign in через **GitHub** (проще всего)
4. Нажать **"New project"**:
   - **Name:** `footy-hoops-game`
   - **Database Password:** придумай надёжный (сохрани!)
   - **Region:** выбери ближайший (Frankfurt для EU/RU)
5. Нажать **"Create new project"**
6. Подождать ~2 минуты пока создаётся

### Получить ключи:

1. Слева в меню → **Settings** ⚙️
2. Раздел **API**
3. Скопировать:
   - **Project URL** (например: `https://abcdefg.supabase.co`)
   - **anon public key** (длинный ключ начинающийся с `eyJ...`)
4. **Сохрани оба ключа** - они понадобятся!

✅ **Готово!** База данных создана.

---

## 4️⃣ СОЗДАТЬ GITHUB РЕПОЗИТОРИЙ (5 минут)

### Инструкция:

1. Перейти на https://github.com
2. Sign up / Sign in
3. Нажать **"+"** → **"New repository"**
4. **Repository name:** `footy-hoops-game`
5. **Public** (или Private)
6. НЕ ставь галочки "Add README" и другие
7. **Create repository**

### Скопируй URL репо:
```
https://github.com/YOUR_USERNAME/footy-hoops-game.git
```

✅ **Готово!** GitHub репо создан.

---

## 5️⃣ СОЗДАТЬ РАБОЧУЮ ПАПКУ (5 минут)

### Windows:
```powershell
# Открой PowerShell
cd C:\
mkdir footy-hoops-game
cd footy-hoops-game
```

### Mac / Linux:
```bash
cd ~
mkdir footy-hoops-game
cd footy-hoops-game
```

### Инициализация Git:
```bash
git init
git remote add origin https://github.com/YOUR_USERNAME/footy-hoops-game.git
```

### Создать структуру папок:

**Windows PowerShell:**
```powershell
mkdir backend, frontend, docs
mkdir backend\routes, backend\middleware, backend\utils
mkdir frontend\src, frontend\public
mkdir frontend\src\pages, frontend\src\components, frontend\src\styles, frontend\src\utils, frontend\src\i18n
```

**Mac / Linux:**
```bash
mkdir -p backend/{routes,middleware,utils}
mkdir -p frontend/{src/{pages,components,styles,utils,i18n},public}
mkdir docs
```

### Создать `.gitignore`:
```bash
# В корне проекта создай файл .gitignore и вставь:
```

Содержимое `.gitignore`:
```
node_modules/
.env
.env.local
build/
dist/
.DS_Store
*.log
.vscode/
```

✅ **Готово!** Структура создана.

---

## 📋 ЧЕК-ЛИСТ ЭТАПА 1

Перед переходом к ШАГ 2 убедись что:

- [ ] Node.js установлен (`node --version`)
- [ ] Telegram бот создан
- [ ] Токен бота сохранён где-то безопасно
- [ ] Supabase проект создан
- [ ] Ключи Supabase сохранены (URL + anon key)
- [ ] GitHub репозиторий создан
- [ ] Локальная папка `footy-hoops-game` создана
- [ ] Структура папок создана (backend, frontend, docs)
- [ ] Git инициализирован
- [ ] `.gitignore` создан

---

## 🎯 СОХРАНИ ЭТИ ДАННЫЕ

Создай файл на компьютере `credentials.txt` (или заметку):

```
=== TELEGRAM ===
Bot Token: 1234567890:ABCdefGhIjKlMnOpQrStUvWxYz
Bot Username: @footy_vs_hoops_game_bot

=== SUPABASE ===
Project URL: https://xxx.supabase.co
Anon Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Database Password: your_password

=== GITHUB ===
Repo URL: https://github.com/USERNAME/footy-hoops-game.git
```

⚠️ **НИКОГДА не выкладывай эти данные в GitHub!**

---

## ✅ ГОТОВО!

Ты завершил **ШАГ 1**! 🎉

Теперь переходи к **`docs/STEP_2_BACKEND.md`** - создание backend! 🚀
