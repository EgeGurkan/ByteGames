// LocalStorage persistence helper & shared constants for Byte Games (5-in-1 Games Hub)
const PREFIX = 'mgh_v1_';

export const DIFFICULTIES = ['beginner', 'easy', 'medium', 'hard', 'extreme'];
export const DIFFICULTY_LABELS = {
  beginner: 'Beginner',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  extreme: 'Extreme',
};

export const Storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      // ignore
    }
  },

  saveGameState(gameId, state) {
    return this.set(`state_${gameId}`, {
      ...state,
      savedAt: Date.now(),
    });
  },

  loadGameState(gameId) {
    return this.get(`state_${gameId}`, null);
  },

  clearGameState(gameId) {
    this.remove(`state_${gameId}`);
  },

  getHighScore(gameId) {
    return this.get(`highscore_${gameId}`, 0);
  },

  setHighScore(gameId, score) {
    const prev = this.getHighScore(gameId);
    if (score > prev) {
      this.set(`highscore_${gameId}`, score);
      return score;
    }
    return prev;
  },

  getBestTime(gameId, difficulty) {
    return this.get(`besttime_${gameId}_${difficulty}`, null);
  },

  setBestTime(gameId, difficulty, seconds) {
    if (typeof seconds !== 'number' || seconds <= 0) return null;
    const prev = this.getBestTime(gameId, difficulty);
    if (prev === null || seconds < prev) {
      this.set(`besttime_${gameId}_${difficulty}`, seconds);
      return seconds;
    }
    return prev;
  },

  getStats() {
    return this.get('stats', {
      totalWins: 0,
      gamesPlayed: 0,
      perGameWins: {},
    });
  },

  recordWin(gameId) {
    const stats = this.getStats();
    stats.totalWins = (stats.totalWins || 0) + 1;
    stats.perGameWins = stats.perGameWins || {};
    stats.perGameWins[gameId] = (stats.perGameWins[gameId] || 0) + 1;
    this.set('stats', stats);
    return stats;
  },

  recordGameStart() {
    const stats = this.getStats();
    stats.gamesPlayed = (stats.gamesPlayed || 0) + 1;
    this.set('stats', stats);
  },

  getTheme() {
    return this.get('theme', 'light-blue');
  },

  setTheme(themeId) {
    this.set('theme', themeId);
  },

  getSoundEnabled() {
    return this.get('sound_enabled', true);
  },

  setSoundEnabled(enabled) {
    this.set('sound_enabled', !!enabled);
  },

  getLang() {
    return this.get('lang', 'tr');
  },

  setLang(lang) {
    this.set('lang', lang === 'en' ? 'en' : 'tr');
  },
};
