// Bilingual (TR / EN) Localization Helper for Byte Games
import { Storage } from './storage.js';

const HUD_DICT_TR_TO_EN = {
  'SKOR': 'SCORE',
  'YÜKSEK SKOR': 'BEST',
  'EN YÜKSEK': 'BEST',
  'REKOR': 'BEST',
  'HAMLE': 'MOVES',
  'SEVİYE': 'LEVEL',
  'SÜRE': 'TIME',
  'MAYIN': 'MINES',
  'HATA': 'ERRORS',
  'SATIR': 'LINES',
  'CAN': 'LIVES',
  'TOP': 'BALLS',
  'SAHNE': 'STAGE',
  'FİŞ': 'CHIPS',
  'BAHİS': 'BET',
  'SERİ': 'STREAK',
  'DESTE': 'DECK',
  'TEMEL': 'FOUND.',
  'TAŞ': 'TILES',
  'SIRA': 'TURN',
  'EL PUANI': 'POINTS',
  'CEZA': 'PENALTY',
  'YÜKSEKLİK': 'HEIGHT',
  'KULE': 'TOWER',
  'KAT': 'FLOOR',
  'MOD': 'MODE',
  'RENK': 'COLOR',
  'BEYAZ': 'WHITE',
  'SİYAH': 'BLACK',
  'MAVİ': 'BLUE',
  'KIRMIZI': 'RED',
  'CEP': 'POCKET',
  'VURUŞ': 'SHOTS',
  'SAYI': 'POINTS',
  'SEN (ALT)': 'YOU (BOT)',
  'RAKİP (ÜST)': 'OPP (TOP)',
  'X SKOR': 'X SCORE',
  'O SKOR': 'O SCORE',
  'KELİME': 'WORDS',
  'DOLULUK': 'FILLED',
  'KUTU': 'BOXES',
  'DENEME': 'TRIES',
  'HAK': 'LEFT',
  'HIZ': 'SPEED',
  'ALTIN': 'COINS',
  'KASA': 'CASH',
  'YAZI': 'HEADS',
  'TURA': 'TAILS',
  'DALGA': 'WAVE',
  'ENERJİ': 'ENERGY',
  'SEN': 'YOU',
  '1. OYUNCU': 'PLAYER 1',
  '2. OYUNCU': 'PLAYER 2',
};

const BTN_DICT_TR_TO_EN = {
  'Kart Dağıt': 'Deal',
  'Kart Çek': 'Hit',
  'Kal': 'Stand',
  '2× Katla': 'Double',
  '+10 Kart Dağıt': '+10 Deal',
  'Karıştır': 'Shuffle',
  'Seri Diz': 'Sort Runs',
  'Per Diz': 'Sort Sets',
  'Yere At': 'Discard',
  'Bitir!': 'Finish!',
  'Taş Çek': 'Draw Tile',
  'Sırala': 'Sort',
  'El Aç (101+)': 'Open (101+)',
  'Başla': 'Start',
  'Ekranı Başlat': 'Start Display',
  'Kelimeyi Göster': 'Reveal Word',
  '🎲 Zar At': '🎲 Roll Dice',
  'SOL PALET': 'LEFT FLIPPER',
  'SAĞ PALET': 'RIGHT FLIPPER',
  '2 Kişilik ⇄': '2 Players ⇄',
  'ÇEK': 'DRAW',
};

// Reverse maps for EN -> TR live toggling
const HUD_DICT_EN_TO_TR = Object.fromEntries(
  Object.entries(HUD_DICT_TR_TO_EN).map(([k, v]) => [v, k])
);
const BTN_DICT_EN_TO_TR = Object.fromEntries(
  Object.entries(BTN_DICT_TR_TO_EN).map(([k, v]) => [v, k])
);

export const I18n = {
  lang() {
    return Storage.getLang();
  },

  isEn() {
    return Storage.getLang() === 'en';
  },

  t(tr, en) {
    return Storage.getLang() === 'en' ? en : tr;
  },

  toggle() {
    const next = Storage.getLang() === 'en' ? 'tr' : 'en';
    Storage.setLang(next);
    document.documentElement.setAttribute('lang', next);
    return next;
  },

  translateActiveGameDOM(rootEl) {
    if (!rootEl) return;
    const isEn = this.isEn();
    const hudMap = isEn ? HUD_DICT_TR_TO_EN : HUD_DICT_EN_TO_TR;
    const btnMap = isEn ? BTN_DICT_TR_TO_EN : BTN_DICT_EN_TO_TR;

    rootEl.querySelectorAll('.hud-label').forEach((el) => {
      const cur = el.textContent.trim();
      if (hudMap[cur]) el.textContent = hudMap[cur];
    });

    rootEl.querySelectorAll('button').forEach((el) => {
      if (el.children.length > 0) return;
      const cur = el.textContent.trim();
      if (btnMap[cur]) el.textContent = btnMap[cur];
    });
  },
};
