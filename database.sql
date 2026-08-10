-- ============================================
-- FOOTY vs HOOPS - Полная БД схема
-- ============================================

-- Таблица пользователей
CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  telegram_id BIGINT UNIQUE NOT NULL,
  username VARCHAR(255),
  first_name VARCHAR(255),
  last_name VARCHAR(255),
  
  -- Выбор команды (нельзя менять!)
  team_choice VARCHAR(10) CHECK (team_choice IN ('FOOTY', 'HOOPS')),
  
  -- Балансы токенов
  footy_balance BIGINT DEFAULT 0,
  hoops_balance BIGINT DEFAULT 0,
  
  -- Рейтинги
  footy_rating INT DEFAULT 1000,
  hoops_rating INT DEFAULT 1000,
  
  -- Кошельки для вывода
  ton_wallet VARCHAR(255),
  ethereum_wallet VARCHAR(255),
  bnb_wallet VARCHAR(255),
  
  -- Реферальная система
  referral_code VARCHAR(255) UNIQUE,
  referred_by BIGINT REFERENCES users(id),
  
  -- Метаданные
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_played_at TIMESTAMP
);

CREATE INDEX idx_users_telegram_id ON users(telegram_id);
CREATE INDEX idx_users_team ON users(team_choice);
CREATE INDEX idx_users_footy_rating ON users(footy_rating DESC);
CREATE INDEX idx_users_hoops_rating ON users(hoops_rating DESC);

-- ============================================
-- Матчи PvP (Режим 1)
-- ============================================
CREATE TABLE pvp_matches (
  id BIGSERIAL PRIMARY KEY,
  match_id UUID UNIQUE NOT NULL,
  
  player1_id BIGINT REFERENCES users(id),
  player1_team VARCHAR(10),
  player1_score INT DEFAULT 0,
  player1_reward BIGINT,
  
  player2_id BIGINT REFERENCES users(id),
  player2_team VARCHAR(10),
  player2_score INT DEFAULT 0,
  player2_reward BIGINT,
  
  winner_id BIGINT REFERENCES users(id),
  winner_team VARCHAR(10),
  
  rounds_history JSONB,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

-- ============================================
-- Матчи Пенальти (Режим 2)
-- ============================================
CREATE TABLE penalty_matches (
  id BIGSERIAL PRIMARY KEY,
  match_id UUID UNIQUE NOT NULL,
  
  shooter_id BIGINT REFERENCES users(id),
  shooter_team VARCHAR(10),
  shooter_goals INT DEFAULT 0,
  shooter_reward BIGINT,
  
  goalkeeper_id BIGINT REFERENCES users(id),
  goalkeeper_team VARCHAR(10),
  goalkeeper_saves INT DEFAULT 0,
  goalkeeper_reward BIGINT,
  
  winner_id BIGINT REFERENCES users(id),
  winner_team VARCHAR(10),
  
  rounds_data JSONB,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

-- ============================================
-- Матчи Данк (Режим 3)
-- ============================================
CREATE TABLE dunk_matches (
  id BIGSERIAL PRIMARY KEY,
  match_id UUID UNIQUE NOT NULL,
  
  player1_id BIGINT REFERENCES users(id),
  player1_team VARCHAR(10),
  player1_score INT DEFAULT 0,
  player1_max_height DECIMAL(3,1),
  player1_reward BIGINT,
  
  player2_id BIGINT REFERENCES users(id),
  player2_team VARCHAR(10),
  player2_score INT DEFAULT 0,
  player2_max_height DECIMAL(3,1),
  player2_reward BIGINT,
  
  winner_id BIGINT REFERENCES users(id),
  winner_team VARCHAR(10),
  
  rounds_data JSONB,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

-- ============================================
-- Карточки (Режим 4)
-- ============================================
CREATE TABLE cards (
  id BIGSERIAL PRIMARY KEY,
  card_id UUID UNIQUE NOT NULL,
  
  player_name VARCHAR(255) NOT NULL,
  sport VARCHAR(10) CHECK (sport IN ('FOOTY', 'HOOPS')),
  
  attack INT,
  defense INT,
  speed INT,
  
  rarity VARCHAR(20) CHECK (rarity IN ('COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC')),
  special_ability VARCHAR(255),
  
  owner_id BIGINT REFERENCES users(id),
  level INT DEFAULT 1,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_cards_owner ON cards(owner_id);
CREATE INDEX idx_cards_rarity ON cards(rarity);

-- ============================================
-- Деки игроков (Режим 4)
-- ============================================
CREATE TABLE player_decks (
  id BIGSERIAL PRIMARY KEY,
  deck_id UUID UNIQUE NOT NULL,
  
  player_id BIGINT REFERENCES users(id),
  team VARCHAR(10),
  
  card_ids BIGINT[] DEFAULT ARRAY[]::BIGINT[],
  deck_name VARCHAR(255),
  total_power INT,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- Матчи карточек (Режим 4)
-- ============================================
CREATE TABLE card_battles (
  id BIGSERIAL PRIMARY KEY,
  match_id UUID UNIQUE NOT NULL,
  
  player1_id BIGINT REFERENCES users(id),
  player1_team VARCHAR(10),
  player1_deck_id BIGINT,
  player1_score INT DEFAULT 0,
  player1_reward BIGINT,
  
  player2_id BIGINT REFERENCES users(id),
  player2_team VARCHAR(10),
  player2_deck_id BIGINT,
  player2_score INT DEFAULT 0,
  player2_reward BIGINT,
  
  winner_id BIGINT REFERENCES users(id),
  winner_team VARCHAR(10),
  
  rounds_data JSONB,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

-- ============================================
-- Транзакции (выводы)
-- ============================================
CREATE TABLE withdrawals (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(id),
  
  amount BIGINT NOT NULL,
  commission BIGINT,
  final_amount BIGINT,
  crypto_tokens DECIMAL(20,8),
  
  token VARCHAR(10),
  chain VARCHAR(20),
  wallet_address VARCHAR(255),
  
  status VARCHAR(20) DEFAULT 'PENDING',
  tx_hash VARCHAR(255),
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

CREATE INDEX idx_withdrawals_user ON withdrawals(user_id);
CREATE INDEX idx_withdrawals_status ON withdrawals(status);

-- ============================================
-- Дневные лимиты
-- ============================================
CREATE TABLE daily_limits (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT UNIQUE REFERENCES users(id),
  
  pvp_matches_today INT DEFAULT 0,
  penalty_matches_today INT DEFAULT 0,
  dunk_matches_today INT DEFAULT 0,
  card_battles_today INT DEFAULT 0,
  
  footy_earned_today BIGINT DEFAULT 0,
  hoops_earned_today BIGINT DEFAULT 0,
  
  last_reset_date DATE DEFAULT CURRENT_DATE
);

-- ============================================
-- Успех!
-- ============================================
-- Если вы видите это - таблицы созданы успешно! ✅
