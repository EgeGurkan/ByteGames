import { Storage } from '../storage.js';
import { enableDrag, lastOf } from '../drag.js';

const FC_SUITS = [
  { id: 'spades', sym: '♠', color: 'black' },
  { id: 'hearts', sym: '♥', color: 'red' },
  { id: 'clubs', sym: '♣', color: 'black' },
  { id: 'diamonds', sym: '♦', color: 'red' },
];
const FC_RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export class FreeCellGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'freecell';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.selected = null; // { zone: 'free'|'tab', col, idx }
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.tableau) && !saved.won) {
      this.state = saved;
    } else {
      this.newGame(false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  newGame(renderNow = true) {
    const deck = [];
    for (const s of FC_SUITS) {
      for (let r = 1; r <= 13; r++) deck.push({ suit: s.id, sym: s.sym, color: s.color, rank: r });
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const tableau = Array.from({ length: 8 }, () => []);
    deck.forEach((c, i) => tableau[i % 8].push(c));
    this.state = {
      free: [null, null, null, null],
      foundations: [[], [], [], []],
      tableau,
      moves: 0,
      history: [],
      won: false,
    };
    this.selected = null;
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.saveGameState(this.id, { ...this.state, history: this.state.history.slice(-30) });
  }

  _pushHistory() {
    this.state.history.push({
      free: this.state.free.map((c) => (c ? { ...c } : null)),
      foundations: this.state.foundations.map((f) => f.map((c) => ({ ...c }))),
      tableau: this.state.tableau.map((col) => col.map((c) => ({ ...c }))),
      moves: this.state.moves,
    });
    if (this.state.history.length > 35) this.state.history.shift();
  }

  _isValidRun(colIdx, startIdx) {
    const col = this.state.tableau[colIdx];
    for (let i = startIdx; i < col.length - 1; i++) {
      if (col[i].color === col[i + 1].color || col[i].rank !== col[i + 1].rank + 1) return false;
    }
    return true;
  }

  _maxMovable(toEmptyCol = false) {
    const emptyFree = this.state.free.filter((x) => x === null).length;
    const emptyTab = this.state.tableau.filter((col) => col.length === 0).length - (toEmptyCol ? 1 : 0);
    return (1 + emptyFree) * Math.pow(2, Math.max(0, emptyTab));
  }

  _canFoundation(card, fIdx) {
    const pile = this.state.foundations[fIdx];
    if (!pile.length) return card.rank === 1;
    const top = pile[pile.length - 1];
    return top.suit === card.suit && card.rank === top.rank + 1;
  }

  _canTableau(card, colIdx) {
    const col = this.state.tableau[colIdx];
    if (!col.length) return true;
    const top = col[col.length - 1];
    return top.color !== card.color && card.rank === top.rank - 1;
  }

  move(from, toZone, toCol) {
    const cards =
      from.zone === 'free'
        ? this.state.free[from.col] ? [this.state.free[from.col]] : []
        : this.state.tableau[from.col].slice(from.idx);
    if (!cards.length) return false;

    if (toZone === 'free') {
      if (cards.length !== 1 || this.state.free[toCol] !== null) return false;
    } else if (toZone === 'foundation') {
      if (cards.length !== 1 || !this._canFoundation(cards[0], toCol)) return false;
    } else if (toZone === 'tab') {
      if (from.zone === 'tab' && from.col === toCol) return false;
      const toEmpty = this.state.tableau[toCol].length === 0;
      if (cards.length > this._maxMovable(toEmpty)) return false;
      if (!this._canTableau(cards[0], toCol)) return false;
    }

    this._pushHistory();
    if (from.zone === 'free') this.state.free[from.col] = null;
    else this.state.tableau[from.col].splice(from.idx);

    if (toZone === 'free') this.state.free[toCol] = cards[0];
    else if (toZone === 'foundation') this.state.foundations[toCol].push(cards[0]);
    else this.state.tableau[toCol].push(...cards);

    this.state.moves += 1;
    this.selected = null;
    this.ui.sound?.place();
    this._checkWin();
    this.save();
    this.render();
    return true;
  }

  _tryAuto(from) {
    const cards =
      from.zone === 'free'
        ? this.state.free[from.col] ? [this.state.free[from.col]] : []
        : this.state.tableau[from.col].slice(from.idx);
    if (cards.length === 1) {
      for (let f = 0; f < 4; f++) {
        if (this._canFoundation(cards[0], f)) return this.move(from, 'foundation', f);
      }
    }
    for (let c = 0; c < 8; c++) {
      if (this.state.tableau[c].length > 0 && this.move(from, 'tab', c)) return true;
    }
    if (cards.length === 1 && from.zone !== 'free') {
      const fIdx = this.state.free.indexOf(null);
      if (fIdx !== -1) return this.move(from, 'free', fIdx);
    }
    return false;
  }

  _checkWin() {
    if (this.state.foundations.reduce((s, f) => s + f.length, 0) === 52) {
      this.state.won = true;
      this.save();
      this.ui.showResultModal({
        title: 'Tebrikler! FreeCell Çözüldü!',
        subtitle: `Toplam Hamle: ${this.state.moves}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: 'Yeni Oyun',
        onPrimary: () => this.newGame(true),
      });
    }
  }

  undo() {
    if (!this.state.history.length) return;
    const prev = this.state.history.pop();
    this.state.free = prev.free;
    this.state.foundations = prev.foundations;
    this.state.tableau = prev.tableau;
    this.state.moves = prev.moves;
    this.selected = null;
    this.save();
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">TEMEL</span><span class="hud-value" id="fc-done">0/52</span></div>
      <div class="hud-pill"><span class="hud-label">HAMLE</span><span class="hud-value" id="fc-moves">0</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="fc-wrap">
        <div class="fc-top" id="fc-top"></div>
        <div class="fc-tab" id="fc-tab"></div>
      </div>
    `;
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="fc-restart" type="button" title="Yeni Oyun">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="fc-undo" type="button" title="Geri Al">${this.ui.toolbarIcons.undo}</button>
    `;
    this.toolbarEl.querySelector('#fc-restart').addEventListener('click', () => this.newGame(true));
    this.toolbarEl.querySelector('#fc-undo').addEventListener('click', () => this.undo());
    enableDrag(this.stageEl, {
      source: '.fc-row, .fc-slot:not(.fc-found)',
      stack: '.fc-row',
      hasSel: () => !!this.selected,
      cancel: () => { this.selected = null; this.render(); },
      drop: (el) => lastOf(el.closest('.fc-col'), '.fc-stack', '.fc-row', '.fc-empty') || el.closest('.fc-slot'),
    });
  }

  render() {
    const done = this.state.foundations.reduce((s, f) => s + f.length, 0);
    this.hudEl.querySelector('#fc-done').textContent = `${done}/52`;
    this.hudEl.querySelector('#fc-moves').textContent = this.state.moves;
    this.toolbarEl.querySelector('#fc-undo').disabled = this.state.history.length === 0;

    const topEl = this.stageEl.querySelector('#fc-top');
    topEl.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const card = this.state.free[i];
      const slot = document.createElement('div');
      slot.className = 'fc-slot';
      if (this.selected?.zone === 'free' && this.selected.col === i) slot.classList.add('selected');
      if (card) {
        slot.style.background = 'var(--surface)';
        slot.innerHTML = `<span class="suit-${card.color}">${FC_RANKS[card.rank]}<br>${card.sym}</span>`;
      } else {
        slot.textContent = '○';
        slot.style.color = 'var(--text-muted)';
      }
      slot.addEventListener('click', () => {
        if (this.selected) {
          if (this.selected.zone === 'free' && this.selected.col === i) {
            if (!this._tryAuto(this.selected)) { this.selected = null; this.render(); }
            return;
          }
          if (this.move(this.selected, 'free', i)) return;
        }
        if (card) { this.selected = { zone: 'free', col: i, idx: 0 }; this.render(); }
      });
      topEl.appendChild(slot);
    }
    for (let f = 0; f < 4; f++) {
      const pile = this.state.foundations[f];
      const slot = document.createElement('div');
      slot.className = 'fc-slot fc-found';
      if (pile.length) {
        const top = pile[pile.length - 1];
        slot.style.background = 'var(--surface)';
        slot.innerHTML = `<span class="suit-${top.color}">${FC_RANKS[top.rank]}<br>${top.sym}</span>`;
      } else {
        slot.textContent = 'A';
        slot.style.color = 'var(--accent)';
      }
      slot.addEventListener('click', () => {
        if (this.selected) this.move(this.selected, 'foundation', f);
      });
      topEl.appendChild(slot);
    }

    const tabEl = this.stageEl.querySelector('#fc-tab');
    tabEl.innerHTML = '';
    for (let c = 0; c < 8; c++) {
      const col = this.state.tableau[c];
      const colEl = document.createElement('div');
      colEl.className = 'fc-col';
      if (!col.length) {
        const empty = document.createElement('div');
        empty.className = 'fc-empty';
        empty.addEventListener('click', () => { if (this.selected) this.move(this.selected, 'tab', c); });
        colEl.appendChild(empty);
      } else {
        const stack = document.createElement('div');
        stack.className = 'fc-stack';
        col.forEach((card, idx) => {
          const row = document.createElement('div');
          row.className = 'fc-row';
          if (this.selected?.zone === 'tab' && this.selected.col === c && idx >= this.selected.idx) {
            row.classList.add('selected');
          }
          row.innerHTML = `<span class="suit-${card.color}">${FC_RANKS[card.rank]}${card.sym}</span>`;
          row.addEventListener('click', (e) => {
            e.stopPropagation();
            if (this.selected) {
              if (this.selected.zone === 'tab' && this.selected.col === c && this.selected.idx === idx) {
                if (!this._tryAuto(this.selected)) { this.selected = null; this.render(); }
                return;
              }
              if (this.move(this.selected, 'tab', c)) return;
            }
            if (this._isValidRun(c, idx)) {
              this.selected = { zone: 'tab', col: c, idx };
              this.render();
            }
          });
          stack.appendChild(row);
        });
        colEl.appendChild(stack);
      }
      tabEl.appendChild(colEl);
    }
  }
}
