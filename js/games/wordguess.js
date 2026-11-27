import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Single-Word Focus Word Guess: One prominent 5-letter secret word bar in the center + compact attempt history chips!
const WG_WORDS_TR = [
  'KALEM', 'KİTAP', 'DENİZ', 'GÜNEŞ', 'BAHAR', 'ÇİÇEK', 'BULUT', 'DALGA',
  'ORMAN', 'ŞEHİR', 'ZAMAN', 'MÜZİK', 'KAHVE', 'SEVGİ', 'BİLGİ', 'ASLAN',
  'ŞAHİN', 'BALIK', 'MEYVE', 'EKMEK', 'SABAH', 'AKŞAM', 'LODOS', 'ELMAS',
  'ALTIN', 'GÜMÜŞ', 'DEMİR', 'TABLO', 'SAHNE', 'ROMAN', 'MASAL', 'ÇANTA',
  'SINIF', 'KÖPRÜ', 'LİMAN', 'SOKAK', 'DUVAR', 'TAVAN', 'ZEMİN',
].filter((w) => [...w].length === 5);

const WG_WORDS_EN = [
  'APPLE', 'BEACH', 'BRAIN', 'BREAD', 'CHAIR', 'CLOUD', 'DANCE', 'DREAM',
  'EARTH', 'FLAME', 'FRUIT', 'GHOST', 'GRAPE', 'GREEN', 'HEART', 'HOUSE',
  'LIGHT', 'LEMON', 'MAGIC', 'MUSIC', 'NIGHT', 'OCEAN', 'PEARL', 'PIANO',
  'PLANT', 'POWER', 'QUEEN', 'RIVER', 'SMILE', 'SNAKE', 'SPACE', 'SPARK',
  'STORM', 'TIGER', 'TOWER', 'TRAIN', 'WATER', 'WORLD',
];

const KB_ROWS_TR = [
  ['E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'Ğ', 'Ü'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ş', 'İ'],
  ['ENTER', 'Z', 'C', 'V', 'B', 'N', 'M', 'Ö', 'Ç', '⌫'],
];

const KB_ROWS_EN = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫'],
];

function wgEvaluate(guess, target) {
  const res = Array(5).fill('absent');
  const rem = [...target];
  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) {
      res[i] = 'correct';
      rem[i] = null;
    }
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === 'correct') continue;
    const idx = rem.indexOf(guess[i]);
    if (idx !== -1) {
      res[i] = 'present';
      rem[idx] = null;
    }
  }
  return res;
}

export class WordGuessGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'wordguess';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this._onKey = this._onKey.bind(this);
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && saved.target && saved.lang === I18n.lang() && !saved.over) {
      this.state = saved;
    } else {
      this.newGame(false);
    }
    this.buildDOM();
    this.render();
    window.addEventListener('keydown', this._onKey);
  }

  destroy() {
    window.removeEventListener('keydown', this._onKey);
  }

  newGame(renderNow = true) {
    const lang = I18n.lang();
    const bank = lang === 'en' ? WG_WORDS_EN : WG_WORDS_TR;
    const word = bank[Math.floor(Math.random() * bank.length)];
    this.state = {
      lang,
      target: [...word],
      known: [null, null, null, null, null], // locked-in green letters on the single word bar!
      guesses: [],
      current: [],
      streak: this.state?.streak || 0,
      over: false,
      won: false,
    };
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.setHighScore(this.id, this.state.streak);
    Storage.saveGameState(this.id, this.state);
  }

  inputKey(k) {
    if (this.state.over) return;
    if (k === '⌫' || k === 'BACKSPACE') {
      if (this.state.current.length > 0) {
        this.state.current.pop();
        this.ui.sound?.tap();
        this.render();
      }
      return;
    }
    if (k === 'ENTER') {
      if (this.state.current.length < 5) {
        this.ui.sound?.error();
        this.ui.showToast(I18n.t('5 harfli tek bir kelime yaz!', 'Enter a 5-letter word!'), 1200);
        return;
      }
      const guess = [...this.state.current];
      const states = wgEvaluate(guess, this.state.target);
      if (!this.state.known) this.state.known = [null, null, null, null, null];
      states.forEach((st, i) => {
        if (st === 'correct') this.state.known[i] = guess[i];
      });
      this.state.guesses.push({ letters: guess, states });
      this.state.current = [];

      if (states.every((s) => s === 'correct')) {
        this.state.over = true;
        this.state.won = true;
        this.state.streak += 1;
        this.save();
        this.render();
        this.ui.showResultModal({
          title: I18n.t('Tebrikler! Kelime Bulundu!', 'Splendid! Word Found!'),
          subtitle: `${I18n.t('Kelime', 'Word')}: ${this.state.target.join('')} • ${I18n.t('Deneme', 'Tries')}: ${this.state.guesses.length}/6`,
          isWin: true,
          gameId: this.id,
          primaryLabel: I18n.t('Yeni Kelime', 'New Word'),
          onPrimary: () => this.newGame(true),
        });
        return;
      }

      if (this.state.guesses.length >= 6) {
        this.state.over = true;
        this.state.streak = 0;
        this.save();
        this.render();
        this.ui.showResultModal({
          title: I18n.t('Deneme Hakkı Bitti!', 'Out of Tries!'),
          subtitle: `${I18n.t('Doğru Kelime', 'Correct Word')}: ${this.state.target.join('')}`,
          primaryLabel: I18n.t('Tekrar Oyna', 'Play Again'),
          onPrimary: () => this.newGame(true),
        });
        return;
      }

      this.ui.sound?.place();
      this.save();
      this.render();
      return;
    }

    if (this.state.current.length < 5 && [...k].length === 1) {
      const up = this.state.lang === 'tr' ? k.toLocaleUpperCase('tr-TR') : k.toUpperCase();
      this.state.current.push(up);
      this.ui.sound?.tap();
      this.render();
    }
  }

  showHint() {
    if (this.state.over) return;
    if (!this.state.known) this.state.known = [null, null, null, null, null];
    const hiddenIdx = this.state.known.findIndex((x) => x === null);
    const idx = hiddenIdx !== -1 ? hiddenIdx : 0;
    const ch = this.state.target[idx];
    this.state.known[idx] = ch;
    this.ui.sound?.place();
    this.ui.showToast(`${I18n.t('İpucu', 'Hint')}: ${idx + 1}. ${I18n.t('harf', 'letter')} "${ch}"`, 1500);
    this.save();
    this.render();
  }

  _onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace') { e.preventDefault(); this.inputKey('⌫'); }
    else if (e.key === 'Enter') { e.preventDefault(); this.inputKey('ENTER'); }
    else if (/^[a-zA-ZçğıöşüÇĞİÖŞÜ]$/.test(e.key)) {
      this.inputKey(e.key);
    }
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('HAK', 'LEFT')}</span><span class="hud-value" id="wg-try">6</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('REKOR', 'BEST')}</span><span class="hud-value" id="wg-str">0</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="wg-wrap">
        <div class="wg-single-card">
          <div class="wg-prompt" id="wg-prompt"></div>
          <div class="wg-row wg-main-row" id="wg-main-row"></div>
          <div class="wg-history" id="wg-history"></div>
        </div>
        <div class="wg-kb" id="wg-kb"></div>
      </div>
    `;
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="wg-restart" type="button" title="Yeni Kelime">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="wg-hint" type="button" title="İpucu">${this.ui.toolbarIcons.hint}</button>
    `;
    this.toolbarEl.querySelector('#wg-restart').addEventListener('click', () => this.newGame(true));
    this.toolbarEl.querySelector('#wg-hint').addEventListener('click', () => this.showHint());
  }

  render() {
    if (this.state.lang !== I18n.lang()) {
      this.newGame(false);
    }
    if (!this.state.known) this.state.known = [null, null, null, null, null];

    const triesLeft = Math.max(0, 6 - this.state.guesses.length);
    this.hudEl.querySelector('#wg-try').textContent = triesLeft;
    this.hudEl.querySelector('#wg-str').textContent = Math.max(this.state.streak, Storage.getHighScore(this.id));
    this.stageEl.querySelector('#wg-prompt').textContent = I18n.t(
      `5 Harfli Gizli Kelimeyi Bul (${triesLeft} Hakkın Kaldı)`,
      `Find the 5-Letter Secret Word (${triesLeft} Tries Left)`
    );

    const keyStates = {};
    for (const g of this.state.guesses) {
      g.letters.forEach((ch, i) => {
        const st = g.states[i];
        const prev = keyStates[ch];
        if (st === 'correct' || (st === 'present' && prev !== 'correct') || (!prev && st === 'absent')) {
          keyStates[ch] = st;
        }
      });
    }

    // Single prominent 5-letter word bar!
    const mainRow = this.stageEl.querySelector('#wg-main-row');
    mainRow.innerHTML = '';
    const lastSubmitted = this.state.over && this.state.guesses.length ? this.state.guesses[this.state.guesses.length - 1] : null;
    for (let c = 0; c < 5; c++) {
      const tile = document.createElement('div');
      tile.className = 'wg-tile wg-single-tile';
      if (lastSubmitted) {
        tile.textContent = lastSubmitted.letters[c];
        tile.classList.add(lastSubmitted.states[c]);
      } else if (this.state.current[c]) {
        tile.textContent = this.state.current[c];
        tile.classList.add('filled');
      } else if (this.state.known[c]) {
        tile.textContent = this.state.known[c];
        tile.classList.add('known-ghost');
      }
      mainRow.appendChild(tile);
    }

    // Compact previous guess chips (only shown once at least 1 guess is made)
    const histEl = this.stageEl.querySelector('#wg-history');
    histEl.innerHTML = this.state.guesses
      .map(
        (g) =>
          `<div class="wg-hist-pill">${g.letters
            .map((ch, i) => `<span class="wg-mini ${g.states[i]}">${ch}</span>`)
            .join('')}</div>`
      )
      .join('');

    const rows = this.state.lang === 'en' ? KB_ROWS_EN : KB_ROWS_TR;
    const kbEl = this.stageEl.querySelector('#wg-kb');
    kbEl.innerHTML = '';
    rows.forEach((rArr) => {
      const rDiv = document.createElement('div');
      rDiv.className = 'wg-kb-row';
      rArr.forEach((k) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wg-key' + (k.length > 1 ? ' wide' : '') + (keyStates[k] ? ` ${keyStates[k]}` : '');
        btn.textContent = k === 'ENTER' ? '✓' : k;
        btn.addEventListener('click', () => this.inputKey(k));
        rDiv.appendChild(btn);
      });
      kbEl.appendChild(rDiv);
    });
  }
}
