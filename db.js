const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// ==================== ПОЛЬЗОВАТЕЛИ ====================

async function getUser(telegramId) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('telegram_id', telegramId)
    .single();
  
  if (error && error.code !== 'PGRST116') throw error;
  return data;
}

async function getOrCreateUser(telegramId, firstName, lastName, username) {
  let user = await getUser(telegramId);
  
  if (!user) {
    const referralCode = `ref_${telegramId}_${Date.now()}`;
    const { data, error } = await supabase
      .from('users')
      .insert([{
        telegram_id: telegramId,
        first_name: firstName || 'Player',
        last_name: lastName || '',
        username: username || `player_${telegramId}`,
        footy_balance: 0,
        hoops_balance: 0,
        footy_rating: 1000,
        hoops_rating: 1000,
        referral_code: referralCode
      }])
      .select()
      .single();
    
    if (error) throw error;
    user = data;
  }
  
  return user;
}

async function setTeamChoice(telegramId, team) {
  if (!['FOOTY', 'HOOPS'].includes(team)) {
    throw new Error('Invalid team. Choose FOOTY or HOOPS');
  }

  // Проверить, не выбрана ли уже команда
  const user = await getUser(telegramId);
  if (user.team_choice) {
    throw new Error('Team already chosen! Cannot change.');
  }

  const { data, error } = await supabase
    .from('users')
    .update({ team_choice: team, updated_at: new Date() })
    .eq('telegram_id', telegramId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// ==================== БАЛАНСЫ ====================

async function addTokens(telegramId, team, amount) {
  const field = team === 'FOOTY' ? 'footy_balance' : 'hoops_balance';
  
  const user = await getUser(telegramId);
  const newBalance = user[field] + amount;
  
  const { data, error } = await supabase
    .from('users')
    .update({ [field]: newBalance, updated_at: new Date() })
    .eq('telegram_id', telegramId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

async function updateRating(telegramId, team, change) {
  const field = team === 'FOOTY' ? 'footy_rating' : 'hoops_rating';
  
  const user = await getUser(telegramId);
  const newRating = Math.max(0, user[field] + change);
  
  const { data, error } = await supabase
    .from('users')
    .update({ [field]: newRating, updated_at: new Date() })
    .eq('telegram_id', telegramId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// ==================== МАТЧИ ====================

async function savePvpMatch(matchData) {
  const { data, error } = await supabase
    .from('pvp_matches')
    .insert([matchData])
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

async function savePenaltyMatch(matchData) {
  const { data, error } = await supabase
    .from('penalty_matches')
    .insert([matchData])
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

async function saveDunkMatch(matchData) {
  const { data, error } = await supabase
    .from('dunk_matches')
    .insert([matchData])
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

async function saveCardBattle(matchData) {
  const { data, error } = await supabase
    .from('card_battles')
    .insert([matchData])
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// ==================== ЛИДЕРБОРД ====================

async function getFootyLeaderboard(limit = 100) {
  const { data, error } = await supabase
    .from('users')
    .select('id, username, first_name, footy_balance, footy_rating')
    .eq('team_choice', 'FOOTY')
    .order('footy_rating', { ascending: false })
    .limit(limit);
  
  if (error) throw error;
  return data;
}

async function getHoopsLeaderboard(limit = 100) {
  const { data, error } = await supabase
    .from('users')
    .select('id, username, first_name, hoops_balance, hoops_rating')
    .eq('team_choice', 'HOOPS')
    .order('hoops_rating', { ascending: false })
    .limit(limit);
  
  if (error) throw error;
  return data;
}

// ==================== ЭКСПОРТ ====================

module.exports = {
  supabase,
  getUser,
  getOrCreateUser,
  setTeamChoice,
  addTokens,
  updateRating,
  savePvpMatch,
  savePenaltyMatch,
  saveDunkMatch,
  saveCardBattle,
  getFootyLeaderboard,
  getHoopsLeaderboard
};
