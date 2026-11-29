import { Storage, DIFFICULTY_LABELS } from '../storage.js';
import { enableDrag, lastOf } from '../drag.js';

const SP_RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SP_SUIT_SETS = {
  beginner: [{ id: 'spades', sym: '♠', color: 'black' }],
  easy: [{ id: 'spades', sym: '♠', color: 'black' }],
  medium: [
    { id: 'spades', sym: '♠', color: 'black' },
    { id: 'hearts', sym: '♥', color: 'red' },
  ],
  hard: [
    { id: 'spades', sym: '♠', color: 'black' },
    { id: 'hearts', sym: '♥', color: 'red' },
    { id: 'clubs', sym: '♣', color: 'black' },
    { id: 'diamonds', sym: '♦', color: 'red' },
  ],
  extreme: [
    { id: 'spades', sym: '♠', color: 'black' },
    { id: 'hearts', sym: '♥', color: 'red' },
    { id: 'clubs', sym: '♣', color: 'black' },
    { id: 'diamonds', sym: '♦', color: 'red' },
  ],
};

function spCreateDeck(difficulty) {
  const suits = SP_SUIT_SETS[difficulty] || SP_SUIT_SETS.easy;
  const deck = [];
  const totalCopies = 8 / suits.length;
  for (let copy = 0; copy < totalCopies; copy++) {
    for (const s of suits) {
      for (let r = 1; r <= 13; r++) {
        deck.push({ suit: s.id, sym: s.sym, color: s.color, rank: r, faceUp: false });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export class SpiderGame {
  constructor({ hudEl, stageEl, toolbarEl, ui, gameDef, initialDifficulty }) {
    this.id = 'spider';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.gameDef = gameDef;
    this.initialDifficulty = initialDifficulty;
    this.selected = null; // { col, idx }
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (!this.initialDifficulty && saved && Array.isArray(saved.tableau) && !saved.won) {
      this.state = saved;
    } else {
      this.startNew(this.initialDifficulty || 'easy', false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  startNew(difficulty, renderNow = true) {
    const deck = spCreateDeck(difficulty);
    const tableau = Array.from({ length: 10 }, () => []);
    for (let c = 0; c < 10; c++) {
      const count = c < 4 ? 6 : 5;
      for (let i = 0; i < count; i++) {
        const card = deck.pop();
        card.faceUp = i === count - 1;
        tableau[c].push(card);
      }
    }
    this.state = {
      difficulty,
      tableau,
      stock: deck, // 50 cards (5 deals of 10)
      completed: 0,
      moves: 0,
      score: 500,
      history: [],
      won: false,
    };
    this.selected = null;
    this.save();
    if (renderNow) {
      this.buildDOM();
      this.render();
    }
  }

  save() {
    Storage.saveGameState(this.id, { ...this.state, history: this.state.history.slice(-25) });
  }

  _pushHistory() {
    this.state.history.push({
      tableau: this.state.tableau.map((col) => col.map((c) => ({ ...c }))),
      stock: this.state.stock.map((c) => ({ ...c })),
      completed: this.state.completed,
      moves: this.state.moves,
      score: this.state.score,
    });
    if (this.state.history.length > 30) this.state.history.shift();
  }

  _isMovableRun(col, idx) {
    const arr = this.state.tableau[col];
    if (!arr[idx] || !arr[idx].faceUp) return false;
    for (let i = idx; i < arr.length - 1; i++) {
      if (arr[i].suit !== arr[i + 1].suit || arr[i].rank !== arr[i + 1].rank + 1) return false;
    }
    return true;
  }

  _canMoveTo(card, destCol) {
    const target = this.state.tableau[destCol];
    if (target.length === 0) return true;
    const top = target[target.length - 1];
    return top.faceUp && top.rank === card.rank + 1;
  }

  moveRun(fromCol, fromIdx, destCol) {
    if (fromCol === destCol || !this._isMovableRun(fromCol, fromIdx)) return false;
    const moving = this.state.tableau[fromCol].slice(fromIdx);
    if (!this._canMoveTo(moving[0], destCol)) return false;

    this._pushHistory();
    this.state.tableau[fromCol].splice(fromIdx);
    const src = this.state.tableau[fromCol];
    if (src.length && !src[src.length - 1].faceUp) src[src.length - 1].faceUp = true;

    this.state.tableau[destCol].push(...moving);
    this.state.moves += 1;
    this.state.score = Math.max(0, this.state.score - 1);
    this.selected = null;
    this.ui.sound?.place();

    this._checkCompleteRun(destCol);
    this.save();
    this.render();
    return true;
  }

  _checkCompleteRun(colIdx) {
    const col = this.state.tableau[colIdx];
    if (col.length < 13) return;
    const tail = col.slice(-13);
    const suit = tail[0].suit;
    for (let i = 0; i < 13; i++) {
      if (!tail[i].faceUp || tail[i].suit !== suit || tail[i].rank !== 13 - i) return;
    }
    col.splice(-13);
    if (col.length && !col[col.length - 1].faceUp) col[col.length - 1].faceUp = true;
    this.state.completed += 1;
    this.state.score += 100;
    this.ui.sound?.clear(2);
    this.ui.showToast(`Seri Tamamlandı! (${this.state.completed}/8)`);

    if (this.state.completed === 8) {
      this.state.won = true;
      this.save();
      this.ui.showResultModal({
        title: 'Tebrikler! Spider Tamamlandı!',
        subtitle: `${DIFFICULTY_LABELS[this.state.difficulty]} • Skor: ${this.state.score} • Hamle: ${this.state.moves}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: 'Yeni Oyun',
        onPrimary: () => this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true)),
      });
    }
  }

  dealRow() {
    if (this.state.stock.length < 10) {
      this.ui.showToast('Destede kart kalmadı');
      return;
    }
    if (this.state.tableau.some((col) => col.length === 0)) {
      this.ui.showToast('Kart dağıtmak için boş sütun olmamalı!');
      return;
    }
    this._pushHistory();
    for (let c = 0; c < 10; c++) {
      const card = this.state.stock.pop();
      card.faceUp = true;
      this.state.tableau[c].push(card);
      this._checkCompleteRun(c);
    }
    this.state.moves += 1;
    this.selected = null;
    this.ui.sound?.tap();
    this.save();
    this.render();
  }

  undo() {
    if (!this.state.history.length) {
      this.ui.showToast('Geri alınacak hamle yok');
      return;
    }
    const prev = this.state.history.pop();
    this.state.tableau = prev.tableau;
    this.state.stock = prev.stock;
    this.state.completed = prev.completed;
    this.state.moves = prev.moves;
    this.state.score = prev.score;
    this.selected = null;
    this.save();
    this.render();
  }

  showHint() {
    for (let c = 0; c < 10; c++) {
      const col = this.state.tableau[c];
      for (let i = col.length - 1; i >= 0; i--) {
        if (!this._isMovableRun(c, i)) break;
        for (let d = 0; d < 10; d++) {
          if (d === c || !this.state.tableau[d].length) continue;
          if (this._canMoveTo(col[i], d)) {
            this.selected = { col: c, idx: i };
            this.render();
            this.ui.showToast(`İpucu: Sütun ${c + 1} → Sütun ${d + 1}`);
            return;
          }
        }
      }
    }
    this.ui.showToast(this.state.stock.length >= 10 ? 'Desteden yeni sıra dağıt' : 'Uygun hamle bulunamadı');
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SERİ</span><span class="hud-value" id="sp-comp">0/8</span></div>
      <button class="hud-tag" id="sp-diff" type="button">${DIFFICULTY_LABELS[this.state.difficulty]} ▾</button>
      <div class="hud-pill"><span class="hud-label">DESTE</span><span class="hud-value" id="sp-stock">5</span></div>
    `;
    this.hudEl.querySelector('#sp-diff').addEventListener('click', () =>
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true))
    );
    this.stageEl.innerHTML = `<div class="sp-wrap"><div class="sp-tableau" id="sp-tableau"></div></div>`;
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="sp-restart" type="button" title="Yeni Oyun">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="sp-hint" type="button" title="İpucu">${this.ui.toolbarIcons.hint}</button>
      <button class="hud-tag" id="sp-deal" type="button">+10 Kart Dağıt</button>
      <button class="tool-btn" id="sp-undo" type="button" title="Geri Al">${this.ui.toolbarIcons.undo}</button>
    `;
    this.toolbarEl.querySelector('#sp-restart').addEventListener('click', () =>
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true))
    );
    this.toolbarEl.querySelector('#sp-hint').addEventListener('click', () => this.showHint());
    this.toolbarEl.querySelector('#sp-deal').addEventListener('click', () => this.dealRow());
    this.toolbarEl.querySelector('#sp-undo').addEventListener('click', () => this.undo());
    enableDrag(this.stageEl, {
      source: '.sp-row',
      stack: '.sp-row',
      hasSel: () => !!this.selected,
      cancel: () => { this.selected = null; this.render(); },
      drop: (el) => lastOf(el.closest('.sp-col'), '.sp-stack', '.sp-row', '.sp-empty'),
    });
  }

  render() {
    this.hudEl.querySelector('#sp-comp').textContent = `${this.state.completed}/8`;
    this.hudEl.querySelector('#sp-stock').textContent = Math.floor(this.state.stock.length / 10);
    this.toolbarEl.querySelector('#sp-undo').disabled = this.state.history.length === 0;

    const tab = this.stageEl.querySelector('#sp-tableau');
    tab.innerHTML = '';
    for (let c = 0; c < 10; c++) {
      const col = this.state.tableau[c];
      const colEl = document.createElement('div');
      colEl.className = 'sp-col';
      if (col.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'sp-empty';
        empty.addEventListener('click', () => {
          if (this.selected) this.moveRun(this.selected.col, this.selected.idx, c);
        });
        colEl.appendChild(empty);
      } else {
        const downCount = col.filter((x) => !x.faceUp).length;
        if (downCount > 0) {
          const pill = document.createElement('div');
          pill.className = 'sp-down-pill';
          pill.textContent = downCount;
          colEl.appendChild(pill);
        }
        const stack = document.createElement('div');
        stack.className = 'sp-stack';
        col.forEach((card, idx) => {
          if (!card.faceUp) return;
          const row = document.createElement('div');
          row.className = 'sp-row';
          if (this.selected?.col === c && idx >= this.selected.idx) row.classList.add('selected');
          row.innerHTML = `<span class="suit-${card.color}">${SP_RANKS[card.rank]}${card.sym}</span>`;
          row.addEventListener('click', (e) => {
            e.stopPropagation();
            if (this.selected) {
              if (this.selected.col === c && this.selected.idx === idx) {
                this.selected = null;
                this.render();
                return;
              }
              if (this.moveRun(this.selected.col, this.selected.idx, c)) return;
            }
            if (this._isMovableRun(c, idx)) {
              this.selected = { col: c, idx };
              this.render();
            } else {
              this.ui.showToast('Yalnızca aynı türden sıralı seriler taşınabilir');
            }
          });
          stack.appendChild(row);
        });
        colEl.appendChild(stack);
      }
      tab.appendChild(colEl);
    }
  }
}
