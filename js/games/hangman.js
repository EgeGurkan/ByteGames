import { Storage } from '../storage.js';

// Hangman Host / Operator Display Screen:
// The host thinks of a word (can type it hidden or set letter count), and operates the display screen for players!
const HM_ALPHA = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'.split('');

export class HangmanHostGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'hangman';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.slots)) {
      this.state = saved;
    } else {
      this.state = {
        phase: 'setup', // setup | display
        secret: '',
        slots: [], // array of { char, revealed }
        wrongLetters: [],
        wrongCount: 0,
        maxWrong: 6,
      };
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  save() {
    Storage.saveGameState(this.id, this.state);
  }

  startDisplay(secretRaw) {
    const cleaned = secretRaw.trim().toLocaleUpperCase('tr-TR');
    if (!cleaned) {
      this.ui.showToast('Lütfen aklındaki kelimeyi yaz!');
      return;
    }
    this.state = {
      phase: 'display',
      secret: cleaned,
      slots: cleaned.split('').map((ch) => ({
        char: ch,
        revealed: ch === ' ' || ch === '-',
      })),
      wrongLetters: [],
      wrongCount: 0,
      maxWrong: 6,
    };
    this.ui.sound?.place();
    this.save();
    this.render();
  }

  tapLetter(ch) {
    if (this.state.phase !== 'display') return;
    if (this.state.wrongLetters.includes(ch)) return;

    let hit = false;
    this.state.slots.forEach((s) => {
      if (s.char === ch) {
        s.revealed = true;
        hit = true;
      }
    });

    if (hit) {
      this.ui.sound?.place();
      if (this.state.slots.every((s) => s.revealed)) {
        this.ui.sound?.win();
        this.ui.showToast('Kelime Bulundu! 🎉', 2500);
      }
    } else {
      this.state.wrongLetters.push(ch);
      this.state.wrongCount = Math.min(this.state.maxWrong, this.state.wrongCount + 1);
      this.ui.sound?.error();
      if (this.state.wrongCount >= this.state.maxWrong) {
        this.ui.sound?.lose();
        this.ui.showToast('Adam Asıldı! Kelimeyi Göster’e basabilirsin', 2500);
      }
    }
    this.save();
    this.render();
  }

  revealAll() {
    this.state.slots.forEach((s) => { s.revealed = true; });
    this.save();
    this.render();
  }

  resetToSetup() {
    this.state.phase = 'setup';
    this.state.secret = '';
    this.state.slots = [];
    this.state.wrongLetters = [];
    this.state.wrongCount = 0;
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
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">HATA</span><span class="hud-value" id="hm-err">0 / 6</span></div>
      <div class="hud-pill"><span class="hud-label">MOD</span><span class="hud-value">Gösterim Ekranı</span></div>
    `;
    this.stageEl.innerHTML = `<div class="hm-wrap" id="hm-wrap"></div>`;
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="hm-new" type="button" title="Yeni Kelime">${this.ui.toolbarIcons.restart}</button>
      <button class="hud-tag" id="hm-reveal" type="button">Kelimeyi Göster</button>
    `;
    this.toolbarEl.querySelector('#hm-new').addEventListener('click', () => this.resetToSetup());
    this.toolbarEl.querySelector('#hm-reveal').addEventListener('click', () => this.revealAll());
  }

  render() {
    this.hudEl.querySelector('#hm-err').textContent = `${this.state.wrongCount} / ${this.state.maxWrong}`;
    const wrap = this.stageEl.querySelector('#hm-wrap');

    if (this.state.phase === 'setup') {
      wrap.innerHTML = `
        <div class="hm-setup">
          <h3>Yönetici Ekranı</h3>
          <p>Aklındaki gizli kelimeyi yaz (ekranda gizli kalır), sonra ekranı arkadaşlarına göstererek söyledikleri harflere dokun!</p>
          <input id="hm-input" type="password" class="hm-input" placeholder="Gizli kelimeyi yaz..." autocomplete="off" />
          <button class="btn-primary" id="hm-go" type="button">Ekranı Başlat</button>
        </div>
      `;
      const inp = wrap.querySelector('#hm-input');
      wrap.querySelector('#hm-go').addEventListener('click', () => this.startDisplay(inp.value));
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.startDisplay(inp.value); });
      return;
    }

    const slotsHtml = this.state.slots
      .map((s) =>
        s.char === ' '
          ? `<span class="hm-space"></span>`
          : `<span class="hm-slot ${s.revealed ? 'open' : ''}">${s.revealed ? s.char : ''}</span>`
      )
      .join('');

    const keysHtml = HM_ALPHA.map((ch) => {
      const isWrong = this.state.wrongLetters.includes(ch);
      const isRight = this.state.slots.some((s) => s.char === ch && s.revealed);
      return `<button type="button" class="hm-key ${isWrong ? 'wrong' : isRight ? 'right' : ''}" data-ch="${ch}">${ch}</button>`;
    }).join('');

    wrap.innerHTML = `
      <div class="hm-gallows">${this._gallowsSVG(this.state.wrongCount)}</div>
      <div class="hm-word">${slotsHtml}</div>
      <div class="hm-kb">${keysHtml}</div>
    `;
    wrap.querySelectorAll('.hm-key').forEach((b) =>
      b.addEventListener('click', () => this.tapLetter(b.dataset.ch))
    );
  }
}
