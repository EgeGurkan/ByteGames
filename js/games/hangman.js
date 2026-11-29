import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Hangman with two modes:
//  - AI: the app secretly picks a word from a built-in offline word bank (with a category hint) and you guess it.
//  - Host: a friend types a hidden word and operates the board while others guess aloud.
const HM_ALPHA_TR = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'.split('');
const HM_ALPHA_EN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const HM_BANK_TR = {
  'Hayvanlar': ['ZÜRAFA', 'PENGUEN', 'KAPLUMBAĞA', 'TİMSAH', 'KELEBEK', 'YUNUS', 'KARTAL', 'SİNCAP', 'ÖRDEK', 'AHTAPOT', 'KANGURU', 'BAYKUŞ', 'ZEBRA', 'GERGEDAN'],
  'Meyve ve Sebze': ['KARPUZ', 'ÇİLEK', 'ŞEFTALİ', 'PATLICAN', 'ISPANAK', 'MANDALİNA', 'ENGİNAR', 'KAYISI', 'BROKOLİ', 'SALATALIK', 'ANANAS', 'BEZELYE'],
  'Şehirler': ['İSTANBUL', 'ANKARA', 'İZMİR', 'TRABZON', 'ESKİŞEHİR', 'GAZİANTEP', 'ÇANAKKALE', 'DİYARBAKIR', 'BURSA', 'ANTALYA', 'EDİRNE', 'MARDİN'],
  'Meslekler': ['ÖĞRETMEN', 'MÜHENDİS', 'HEMŞİRE', 'İTFAİYECİ', 'ASTRONOT', 'MİMAR', 'PİLOT', 'KUAFÖR', 'BAHÇIVAN', 'ECZACI', 'FOTOĞRAFÇI', 'AVUKAT'],
  'Eşyalar': ['ŞEMSİYE', 'BUZDOLABI', 'TELESKOP', 'PUSULA', 'MERDİVEN', 'GÖZLÜK', 'ANAHTAR', 'YASTIK', 'BİLGİSAYAR', 'SAKSAFON', 'ÇEKİÇ', 'MAKAS'],
  'Doğa': ['GÖKKUŞAĞI', 'ŞELALE', 'VOLKAN', 'BUZUL', 'YILDIRIM', 'KASIRGA', 'MAĞARA', 'VADİ', 'ADA', 'YAĞMUR', 'ÇÖL', 'DENİZ'],
};

const HM_BANK_EN = {
  'Animals': ['GIRAFFE', 'PENGUIN', 'TURTLE', 'CROCODILE', 'BUTTERFLY', 'DOLPHIN', 'EAGLE', 'SQUIRREL', 'OCTOPUS', 'KANGAROO', 'ZEBRA', 'RHINOCEROS'],
  'Fruits & Vegetables': ['WATERMELON', 'STRAWBERRY', 'PINEAPPLE', 'BROCCOLI', 'SPINACH', 'APRICOT', 'CUCUMBER', 'AVOCADO', 'TANGERINE', 'EGGPLANT'],
  'Cities': ['LONDON', 'ISTANBUL', 'TOKYO', 'SYDNEY', 'TORONTO', 'BARCELONA', 'AMSTERDAM', 'VIENNA', 'NAIROBI', 'WARSAW'],
  'Jobs': ['TEACHER', 'ENGINEER', 'ASTRONAUT', 'FIREFIGHTER', 'ARCHITECT', 'PILOT', 'BAKER', 'GARDENER', 'PHARMACIST', 'LAWYER'],
  'Objects': ['UMBRELLA', 'TELESCOPE', 'COMPASS', 'LADDER', 'KEYBOARD', 'BACKPACK', 'CANDLE', 'PILLOW', 'SAXOPHONE', 'SCISSORS'],
  'Nature': ['RAINBOW', 'WATERFALL', 'VOLCANO', 'GLACIER', 'THUNDER', 'DESERT', 'ISLAND', 'CANYON', 'HURRICANE', 'JUNGLE'],
};

const upper = (s, lang) => (lang === 'en' ? s.toUpperCase() : s.toLocaleUpperCase('tr-TR'));

export class HangmanHostGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'hangman';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this._keyHandler = (e) => this._onKey(e);
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.slots)) {
      this.state = { mode: 'host', streak: 0, recent: [], lang: I18n.lang(), ...saved };
      // A saved AI round from the other language would show the wrong keyboard: start a fresh AI word instead.
      if (this.state.mode === 'ai' && this.state.phase === 'display' && this.state.lang !== I18n.lang()) this.state.phase = 'setup';
    } else {
      this.state = this._emptyState('setup');
    }
    this.buildDOM();
    this.render();
    document.addEventListener('keydown', this._keyHandler);
  }

  destroy() {
    document.removeEventListener('keydown', this._keyHandler);
  }

  save() {
    Storage.saveGameState(this.id, this.state);
  }

  _emptyState(phase) {
    return {
      phase, // setup | display
      mode: this.state?.mode || 'ai',
      lang: I18n.lang(),
      secret: '',
      category: '',
      slots: [], // array of { char, revealed }
      wrongLetters: [],
      wrongCount: 0,
      maxWrong: 6,
      over: false,
      streak: this.state?.streak || 0,
      recent: this.state?.recent || [],
    };
  }

  _alphabet() {
    const base = this.state.lang === 'en' ? HM_ALPHA_EN : HM_ALPHA_TR;
    // Make sure every letter of the secret can be typed (e.g. Q/W/X typed by a host in Turkish mode).
    const extra = [...new Set(this.state.slots.map((s) => s.char))].filter((c) => /\p{L}/u.test(c) && !base.includes(c));
    return [...base, ...extra];
  }

  _begin(secret, mode, category = '') {
    const lang = I18n.lang();
    this.state = {
      ...this._emptyState('display'),
      mode,
      lang,
      secret,
      category,
      slots: [...secret].map((ch) => ({ char: ch, revealed: !/\p{L}/u.test(ch) })),
    };
    this.ui.sound?.place();
    this.buildDOM();
    this.save();
    this.render();
  }

  startAI() {
    const lang = I18n.lang();
    const bank = lang === 'en' ? HM_BANK_EN : HM_BANK_TR;
    const pool = [];
    for (const [cat, words] of Object.entries(bank)) for (const w of words) pool.push([cat, w]);
    const recent = this.state?.recent || [];
    const fresh = pool.filter(([, w]) => !recent.includes(w));
    const [category, word] = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
    if (this.state) this.state.recent = [...recent, word].slice(-15);
    this._begin(word, 'ai', category);
  }

  startHost(secretRaw) {
    const cleaned = upper(secretRaw.trim(), I18n.lang());
    if (!cleaned) {
      this.ui.showToast(I18n.t('Lütfen aklındaki kelimeyi yaz!', 'Please type your secret word!'));
      return;
    }
    this._begin(cleaned, 'host');
  }

  newRound() {
    if (this.state.mode === 'ai') this.startAI();
    else this.resetToSetup();
  }

  _onKey(e) {
    if (this.state?.phase !== 'display' || this.state.over) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const ch = upper(e.key, this.state.lang);
    if (this._alphabet().includes(ch)) {
      e.preventDefault();
      this.tapLetter(ch);
    }
  }

  tapLetter(ch) {
    if (this.state.phase !== 'display' || this.state.over) return;
    if (this.state.wrongLetters.includes(ch)) return;
    if (this.state.slots.some((s) => s.char === ch && s.revealed)) return;

    let hit = false;
    this.state.slots.forEach((s) => {
      if (s.char === ch) {
        s.revealed = true;
        hit = true;
      }
    });

    if (hit) {
      this.ui.sound?.place();
      if (this.state.slots.every((s) => s.revealed)) this._finish(true);
    } else {
      this.state.wrongLetters.push(ch);
      this.state.wrongCount = Math.min(this.state.maxWrong, this.state.wrongCount + 1);
      this.ui.sound?.error();
      if (this.state.wrongCount >= this.state.maxWrong) this._finish(false);
    }
    this.save();
    this.render();
  }

  _finish(won) {
    this.state.over = true;
    if (this.state.mode !== 'ai') {
      if (won) {
        this.ui.sound?.win();
        this.ui.showToast(I18n.t('Kelime Bulundu! 🎉', 'Word found! 🎉'), 2500);
      } else {
        this.ui.sound?.lose();
        this.ui.showToast(I18n.t('Adam Asıldı! Kelimeyi Göster’e basabilirsin', 'Hanged! Tap Show Word to reveal it'), 2500);
      }
      return;
    }
    this.state.streak = won ? (this.state.streak || 0) + 1 : 0;
    this.state.slots.forEach((s) => { s.revealed = true; });
    this.save();
    this.render();
    this.ui.showResultModal({
      title: won ? I18n.t('Tebrikler! Kelimeyi Buldun!', 'Well done! You found it!') : I18n.t('Adam Asıldı!', 'Hanged!'),
      subtitle: `${I18n.t('Kelime', 'Word')}: ${this.state.secret} • ${I18n.t('Kategori', 'Category')}: ${this.state.category}${won ? ` • ${I18n.t('Seri', 'Streak')}: ${this.state.streak}` : ''}`,
      isWin: won,
      gameId: this.id,
      primaryLabel: I18n.t('Yeni Kelime', 'New Word'),
      onPrimary: () => this.startAI(),
    });
  }

  revealAll() {
    if (this.state.phase !== 'display') return;
    if (this.state.mode === 'ai' && !this.state.over) {
      this._finish(false);
      return;
    }
    this.state.slots.forEach((s) => { s.revealed = true; });
    this.save();
    this.render();
  }

  resetToSetup() {
    this.state = this._emptyState('setup');
    this.buildDOM();
    this.save();
    this.render();
  }

  _gallowsSVG(w) {
    return `<svg viewBox="0 0 180 150" width="165" height="135" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round">
      <line x1="20" y1="140" x2="110" y2="140"/>
      <line x1="50" y1="140" x2="50" y2="15"/>
      <line x1="50" y1="15" x2="120" y2="15"/>
      <line x1="120" y1="15" x2="120" y2="34"/>
      ${w >= 1 ? '<circle cx="120" cy="48" r="14" stroke="var(--danger)"/>' : ''}
      ${w >= 2 ? '<line x1="120" y1="62" x2="120" y2="100" stroke="var(--danger)"/>' : ''}
      ${w >= 3 ? '<line x1="120" y1="72" x2="98" y2="88" stroke="var(--danger)"/>' : ''}
      ${w >= 4 ? '<line x1="120" y1="72" x2="142" y2="88" stroke="var(--danger)"/>' : ''}
      ${w >= 5 ? '<line x1="120" y1="100" x2="102" y2="124" stroke="var(--danger)"/>' : ''}
      ${w >= 6 ? '<line x1="120" y1="100" x2="138" y2="124" stroke="var(--danger)"/>' : ''}
    </svg>`;
  }

  buildDOM() {
    const ai = this.state.mode === 'ai';
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('HATA', 'MISSES')}</span><span class="hud-value" id="hm-err">0 / 6</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('MOD', 'MODE')}</span><span class="hud-value" id="hm-mode">${ai ? '🤖 AI' : I18n.t('👥 Arkadaşla', '👥 Friends')}</span></div>
      ${ai ? `<div class="hud-pill"><span class="hud-label">${I18n.t('SERİ', 'STREAK')}</span><span class="hud-value" id="hm-streak">0</span></div>` : ''}
    `;
    this.stageEl.innerHTML = `<div class="hm-wrap" id="hm-wrap"></div>`;
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="hm-new" type="button" title="${I18n.t('Yeni Kelime', 'New Word')}">${this.ui.toolbarIcons.restart}</button>
      <button class="hud-tag" id="hm-mode-btn" type="button">${I18n.t('Mod Değiştir', 'Change Mode')}</button>
      <button class="hud-tag" id="hm-reveal" type="button">${ai ? I18n.t('Pes Et', 'Give Up') : I18n.t('Kelimeyi Göster', 'Show Word')}</button>
    `;
    this.toolbarEl.querySelector('#hm-new').addEventListener('click', () => this.newRound());
    this.toolbarEl.querySelector('#hm-mode-btn').addEventListener('click', () => this.resetToSetup());
    this.toolbarEl.querySelector('#hm-reveal').addEventListener('click', () => this.revealAll());
  }

  render() {
    this.hudEl.querySelector('#hm-err').textContent = `${this.state.wrongCount} / ${this.state.maxWrong}`;
    const streakEl = this.hudEl.querySelector('#hm-streak');
    if (streakEl) streakEl.textContent = String(this.state.streak || 0);
    const wrap = this.stageEl.querySelector('#hm-wrap');

    if (this.state.phase === 'setup') {
      wrap.innerHTML = `
        <div class="hm-setup">
          <h3>${I18n.t('Adam Asmaca', 'Hangman')}</h3>
          <p>${I18n.t('Tek başına oyna: AI gizli bir kelime seçer, sen harfleri tahmin edersin.', 'Play solo: the AI picks a secret word and you guess the letters.')}</p>
          <button class="btn-primary hm-mode-btn" id="hm-ai" type="button">🤖 ${I18n.t('AI Kelime Seçsin', 'AI Picks the Word')}</button>
          <div class="hm-divider"><span>${I18n.t('veya arkadaşlarınla', 'or with friends')}</span></div>
          <p>${I18n.t('Aklındaki gizli kelimeyi yaz (ekranda gizli kalır), sonra ekranı arkadaşlarına göstererek söyledikleri harflere dokun!', 'Type your secret word (it stays hidden), then show the screen to your friends and tap the letters they call out!')}</p>
          <input id="hm-input" type="password" class="hm-input" placeholder="${I18n.t('Gizli kelimeyi yaz...', 'Type the secret word...')}" autocomplete="off" />
          <button class="btn-secondary hm-mode-btn" id="hm-go" type="button">👥 ${I18n.t('Ekranı Başlat', 'Start the Board')}</button>
        </div>
      `;
      const inp = wrap.querySelector('#hm-input');
      wrap.querySelector('#hm-ai').addEventListener('click', () => this.startAI());
      wrap.querySelector('#hm-go').addEventListener('click', () => this.startHost(inp.value));
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.startHost(inp.value); });
      return;
    }

    const slotsHtml = this.state.slots
      .map((s) =>
        s.char === ' '
          ? `<span class="hm-space"></span>`
          : `<span class="hm-slot ${s.revealed ? 'open' : ''}">${s.revealed ? s.char : ''}</span>`
      )
      .join('');

    const keysHtml = this._alphabet().map((ch) => {
      const isWrong = this.state.wrongLetters.includes(ch);
      const isRight = this.state.slots.some((s) => s.char === ch && s.revealed);
      return `<button type="button" class="hm-key ${isWrong ? 'wrong' : isRight ? 'right' : ''}" data-ch="${ch}">${ch}</button>`;
    }).join('');

    const hint = this.state.mode === 'ai' && this.state.category
      ? `<div class="hm-hint">${I18n.t('Kategori', 'Category')}: <strong>${this.state.category}</strong> · ${[...this.state.secret].filter((c) => /\p{L}/u.test(c)).length} ${I18n.t('harf', 'letters')}</div>`
      : '';

    wrap.innerHTML = `
      <div class="hm-gallows">${this._gallowsSVG(this.state.wrongCount)}</div>
      ${hint}
      <div class="hm-word">${slotsHtml}</div>
      <div class="hm-kb">${keysHtml}</div>
    `;
    wrap.querySelectorAll('.hm-key').forEach((b) =>
      b.addEventListener('click', () => this.tapLetter(b.dataset.ch))
    );
  }
}
