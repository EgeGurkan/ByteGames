import { Storage, DIFFICULTY_LABELS } from '../storage.js';
import { enableDrag, lastOf } from '../drag.js';

const SUITS = [
  { id: 'spades', sym: '♠', color: 'black' },
  { id: 'hearts', sym: '♥', color: 'red' },
  { id: 'clubs', sym: '♣', color: 'black' },
  { id: 'diamonds', sym: '♦', color: 'red' },
];
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const SOL_CONFIG = {
  beginner: { drawCount: 1, maxPasses: Infinity, friendly: true },
  easy: { drawCount: 1, maxPasses: Infinity, friendly: false },
  medium: { drawCount: 3, maxPasses: Infinity, friendly: false },
  hard: { drawCount: 3, maxPasses: 3, friendly: false },
  extreme: { drawCount: 3, maxPasses: 1, friendly: false },
};

function createDeck(friendly = false) {
  const deck = [];
  for (const s of SUITS) {
    for (let r = 1; r <= 13; r++) {
      deck.push({ suit: s.id, sym: s.sym, color: s.color, rank: r, faceUp: false });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  if (friendly) {
    // Bias Aces & 2s toward the top-facing tableau cards and early stock
    deck.sort((a, b) => (a.rank <= 3 ? 1 : 0) - (b.rank <= 3 ? 1 : 0));
    // Lightly shuffle within halves so deals still feel varied
    for (let i = 0; i < 20; i++) {
      const a = Math.floor(Math.random() * 26);
      const b = Math.floor(Math.random() * 26);
      [deck[a], deck[b]] = [deck[b], deck[a]];
    }
  }
  return deck;
}

function cloneSolState(st) {
  return {
    stock: st.stock.map((c) => ({ ...c })),
    waste: st.waste.map((c) => ({ ...c })),
    foundations: st.foundations.map((f) => f.map((c) => ({ ...c }))),
    tableau: st.tableau.map((col) => col.map((c) => ({ ...c }))),
    score: st.score,
    moves: st.moves,
    passesUsed: st.passesUsed,
  };
}

export class SolitaireGame {
  constructor({ hudEl, stageEl, toolbarEl, ui, gameDef, initialDifficulty }) {
    this.id = 'solitaire';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.gameDef = gameDef;
    this.initialDifficulty = initialDifficulty;
    this.selected = null; // { zone: 'waste'|'tableau'|'foundation', col, idx }
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (
      !this.initialDifficulty &&
      saved &&
      saved.difficulty &&
      Array.isArray(saved.tableau) &&
      !saved.won
    ) {
      this.state = saved;
    } else {
      this.startNew(this.initialDifficulty || 'easy', false);
    }

    this.buildDOM();
    this.render();
  }

  destroy() {}

  startNew(difficulty, renderNow = true) {
    const cfg = SOL_CONFIG[difficulty] || SOL_CONFIG.easy;
    const deck = createDeck(cfg.friendly);
    const tableau = Array.from({ length: 7 }, () => []);

    for (let col = 0; col < 7; col++) {
      for (let row = 0; row <= col; row++) {
        const card = deck.pop();
        card.faceUp = row === col;
        tableau[col].push(card);
      }
    }

    this.state = {
      difficulty,
      drawCount: cfg.drawCount,
      maxPasses: cfg.maxPasses === Infinity ? 9999 : cfg.maxPasses,
      passesUsed: 1,
      stock: deck,
      waste: [],
      foundations: [[], [], [], []],
      tableau,
      score: 0,
      moves: 0,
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
    Storage.setHighScore(this.id, this.state.score);
    Storage.saveGameState(this.id, {
      ...this.state,
      history: this.state.history.slice(-40),
    });
  }

  pushHistory() {
    this.state.history.push(cloneSolState(this.state));
    if (this.state.history.length > 50) this.state.history.shift();
  }

  canPlaceOnFoundation(card, fIdx) {
    const pile = this.state.foundations[fIdx];
    if (pile.length === 0) return card.rank === 1;
    const top = pile[pile.length - 1];
    return top.suit === card.suit && card.rank === top.rank + 1;
  }

  canPlaceOnTableau(card, colIdx) {
    const col = this.state.tableau[colIdx];
    if (col.length === 0) return card.rank === 13;
    const top = col[col.length - 1];
    return top.faceUp && top.color !== card.color && card.rank === top.rank - 1;
  }

  drawFromStock() {
    if (this.state.won) return;
    this.selected = null;

    if (this.state.stock.length > 0) {
      this.pushHistory();
      const count = Math.min(this.state.drawCount, this.state.stock.length);
      for (let i = 0; i < count; i++) {
        const card = this.state.stock.pop();
        card.faceUp = true;
        this.state.waste.push(card);
      }
      this.state.moves += 1;
      this.save();
      this.render();
    } else if (this.state.waste.length > 0) {
      if (this.state.passesUsed >= this.state.maxPasses) {
        this.ui.showToast('Bu zorlukta deste turu hakkı doldu!');
        return;
      }
      this.pushHistory();
      while (this.state.waste.length > 0) {
        const card = this.state.waste.pop();
        card.faceUp = false;
        this.state.stock.push(card);
      }
      this.state.passesUsed += 1;
      this.state.moves += 1;
      this.save();
      this.render();
    }
  }

  getSelectedCards() {
    if (!this.selected) return [];
    const { zone, col, idx } = this.selected;
    if (zone === 'waste') {
      return this.state.waste.length ? [this.state.waste[this.state.waste.length - 1]] : [];
    }
    if (zone === 'foundation') {
      const pile = this.state.foundations[col];
      return pile.length ? [pile[pile.length - 1]] : [];
    }
    if (zone === 'tableau') {
      return this.state.tableau[col].slice(idx);
    }
    return [];
  }

  executeMove(from, toZone, toCol) {
    const cards = this._extractPreview(from);
    if (cards.length === 0) return false;

    if (toZone === 'foundation') {
      if (cards.length !== 1) return false;
      if (!this.canPlaceOnFoundation(cards[0], toCol)) return false;
    } else if (toZone === 'tableau') {
      if (!this.canPlaceOnTableau(cards[0], toCol)) return false;
    } else {
      return false;
    }

    this.pushHistory();

    // Remove from source
    if (from.zone === 'waste') {
      this.state.waste.pop();
    } else if (from.zone === 'foundation') {
      this.state.foundations[from.col].pop();
    } else if (from.zone === 'tableau') {
      this.state.tableau[from.col].splice(from.idx);
      const srcCol = this.state.tableau[from.col];
      if (srcCol.length > 0 && !srcCol[srcCol.length - 1].faceUp) {
        srcCol[srcCol.length - 1].faceUp = true;
        this.state.score += 5;
      }
    }

    // Add to destination
    if (toZone === 'foundation') {
      this.state.foundations[toCol].push(cards[0]);
      this.state.score += 10;
    } else {
      this.state.tableau[toCol].push(...cards);
      if (from.zone === 'waste') this.state.score += 5;
    }

    this.state.moves += 1;
    this.selected = null;
    this.ui.sound?.place();
    this._checkWin();
    this.save();
    this.render();
    return true;
  }

  _extractPreview(from) {
    if (from.zone === 'waste') {
      return this.state.waste.length ? [this.state.waste[this.state.waste.length - 1]] : [];
    }
    if (from.zone === 'foundation') {
      const f = this.state.foundations[from.col];
      return f.length ? [f[f.length - 1]] : [];
    }
    if (from.zone === 'tableau') {
      return this.state.tableau[from.col].slice(from.idx);
    }
    return [];
  }

  tryAutoMove(from) {
    const cards = this._extractPreview(from);
    if (cards.length === 0) return false;

    // 1. Try foundation first if single card
    if (cards.length === 1 && from.zone !== 'foundation') {
      for (let f = 0; f < 4; f++) {
        if (this.canPlaceOnFoundation(cards[0], f)) {
          return this.executeMove(from, 'foundation', f);
        }
      }
    }

    // 2. Try tableau
    for (let c = 0; c < 7; c++) {
      if (from.zone === 'tableau' && from.col === c) continue;
      if (this.canPlaceOnTableau(cards[0], c)) {
        return this.executeMove(from, 'tableau', c);
      }
    }
    return false;
  }

  canAutoComplete() {
    if (this.state.won) return false;
    if (this.state.stock.length > 0 || this.state.waste.length > 0) return false;
    return this.state.tableau.every((col) => col.every((c) => c.faceUp));
  }

  autoComplete() {
    const step = () => {
      if (this.state.won) return;
      for (let c = 0; c < 7; c++) {
        const col = this.state.tableau[c];
        if (col.length === 0) continue;
        const card = col[col.length - 1];
        for (let f = 0; f < 4; f++) {
          if (this.canPlaceOnFoundation(card, f)) {
            this.executeMove({ zone: 'tableau', col: c, idx: col.length - 1 }, 'foundation', f);
            setTimeout(step, 70);
            return;
          }
        }
      }
    };
    step();
  }

  _checkWin() {
    const total = this.state.foundations.reduce((sum, f) => sum + f.length, 0);
    if (total === 52) {
      this.state.won = true;
      this.save();
      this.ui.showResultModal({
        title: 'Tebrikler! Solitaire Tamamlandı!',
        subtitle: `${DIFFICULTY_LABELS[this.state.difficulty]} • Skor: ${this.state.score} • Hamle: ${this.state.moves}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: 'Yeni Oyun',
        onPrimary: () => this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true)),
      });
    }
  }

  undo() {
    if (this.state.history.length === 0) {
      this.ui.showToast('Geri alınacak hamle yok');
      return;
    }
    const prev = this.state.history.pop();
    this.state.stock = prev.stock;
    this.state.waste = prev.waste;
    this.state.foundations = prev.foundations;
    this.state.tableau = prev.tableau;
    this.state.score = prev.score;
    this.state.moves = prev.moves;
    this.state.passesUsed = prev.passesUsed;
    this.state.won = false;
    this.selected = null;
    this.save();
    this.render();
  }

  showHint() {
    // 1. Waste -> Foundation
    if (this.state.waste.length > 0) {
      const wCard = this.state.waste[this.state.waste.length - 1];
      for (let f = 0; f < 4; f++) {
        if (this.canPlaceOnFoundation(wCard, f)) {
          this.selected = { zone: 'waste', col: 0, idx: 0 };
          this.render();
          this.ui.showToast(`İpucu: ${RANKS[wCard.rank]}${wCard.sym} → Temel`);
          return;
        }
      }
    }
    // 2. Tableau top -> Foundation
    for (let c = 0; c < 7; c++) {
      const col = this.state.tableau[c];
      if (!col.length) continue;
      const top = col[col.length - 1];
      for (let f = 0; f < 4; f++) {
        if (this.canPlaceOnFoundation(top, f)) {
          this.selected = { zone: 'tableau', col: c, idx: col.length - 1 };
          this.render();
          this.ui.showToast(`İpucu: ${RANKS[top.rank]}${top.sym} → Temel`);
          return;
        }
      }
    }
    // 3. Tableau -> Tableau (meaningful move)
    for (let c = 0; c < 7; c++) {
      const col = this.state.tableau[c];
      const firstFaceUp = col.findIndex((x) => x.faceUp);
      if (firstFaceUp === -1) continue;
      const card = col[firstFaceUp];
      for (let dest = 0; dest < 7; dest++) {
        if (dest === c) continue;
        if (firstFaceUp === 0 && card.rank === 13 && this.state.tableau[dest].length === 0) continue;
        if (this.canPlaceOnTableau(card, dest)) {
          this.selected = { zone: 'tableau', col: c, idx: firstFaceUp };
          this.render();
          this.ui.showToast(`İpucu: ${RANKS[card.rank]}${card.sym} → Sütun ${dest + 1}`);
          return;
        }
      }
    }
    // 4. Waste -> Tableau
    if (this.state.waste.length > 0) {
      const wCard = this.state.waste[this.state.waste.length - 1];
      for (let dest = 0; dest < 7; dest++) {
        if (this.canPlaceOnTableau(wCard, dest)) {
          this.selected = { zone: 'waste', col: 0, idx: 0 };
          this.render();
          this.ui.showToast(`İpucu: ${RANKS[wCard.rank]}${wCard.sym} → Sütun ${dest + 1}`);
          return;
        }
      }
    }
    if (this.state.stock.length > 0 || this.state.waste.length > 0) {
      this.ui.showToast('İpucu: Desteden yeni kart çek');
    } else {
      this.ui.showToast('Uygun hamle bulunamadı');
    }
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill">
        <span class="hud-label">SKOR</span>
        <span class="hud-value" id="sol-score">0</span>
      </div>
      <button class="hud-tag" id="sol-diff-btn" type="button">${DIFFICULTY_LABELS[this.state.difficulty]} ▾</button>
      <div class="hud-pill">
        <span class="hud-label">HAMLE</span>
        <span class="hud-value" id="sol-moves">0</span>
      </div>
    `;

    this.hudEl.querySelector('#sol-diff-btn').addEventListener('click', () => {
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true));
    });

    this.stageEl.innerHTML = `
      <div class="sol-wrap">
        <div class="sol-top-row" id="sol-top-row"></div>
        <div class="sol-tableau" id="sol-tableau"></div>
      </div>
    `;

    this.topRowEl = this.stageEl.querySelector('#sol-top-row');
    this.tableauEl = this.stageEl.querySelector('#sol-tableau');

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="sol-restart" type="button" title="Yeni Oyun" aria-label="Yeni Oyun">
        ${this.ui.toolbarIcons.restart}
      </button>
      <button class="tool-btn" id="sol-hint" type="button" title="İpucu" aria-label="İpucu">
        ${this.ui.toolbarIcons.hint}
      </button>
      <button class="tool-btn" id="sol-undo" type="button" title="Geri Al" aria-label="Geri Al">
        ${this.ui.toolbarIcons.undo}
      </button>
    `;

    this.toolbarEl.querySelector('#sol-restart').addEventListener('click', () => {
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true));
    });
    this.toolbarEl.querySelector('#sol-hint').addEventListener('click', () => this.showHint());
    this.toolbarEl.querySelector('#sol-undo').addEventListener('click', () => this.undo());
    enableDrag(this.stageEl, {
      source: '.sol-card-row, .sol-waste-top',
      stack: '.sol-card-row',
      hasSel: () => !!this.selected,
      cancel: () => { this.selected = null; this.render(); },
      drop: (el) =>
        lastOf(el.closest('.sol-col'), '.sol-stack-card', '.sol-card-row', '.sol-col-empty') ||
        el.closest('.sol-slot:not(.stock-pile):not(.stock-empty)'),
    });
  }

  render() {
    this.hudEl.querySelector('#sol-score').textContent = this.state.score;
    this.hudEl.querySelector('#sol-moves').textContent = this.state.moves;
    this.toolbarEl.querySelector('#sol-undo').disabled = this.state.history.length === 0;

    // Top row: 4 foundations + 2-col waste + 1-col stock
    this.topRowEl.innerHTML = '';

    const selectedCards = this.getSelectedCards();

    for (let f = 0; f < 4; f++) {
      const pile = this.state.foundations[f];
      const slot = document.createElement('div');
      slot.className = 'sol-slot';
      if (this.selected?.zone === 'foundation' && this.selected.col === f) {
        slot.classList.add('selected');
      }
      if (selectedCards.length === 1 && this.canPlaceOnFoundation(selectedCards[0], f)) {
        slot.classList.add('valid-target');
      }
      if (pile.length > 0) {
        const top = pile[pile.length - 1];
        slot.style.background = 'var(--surface)';
        slot.innerHTML = `
          <span class="suit-${top.color}" style="font-size:1.02rem;line-height:1.1">${RANKS[top.rank]}</span>
          <span class="suit-${top.color}" style="font-size:1.05rem;line-height:1">${top.sym}</span>
        `;
      }
      slot.addEventListener('click', () => {
        if (this.selected) {
          if (this.selected.zone === 'foundation' && this.selected.col === f) {
            this.selected = null;
            this.render();
            return;
          }
          if (this.executeMove(this.selected, 'foundation', f)) return;
        }
        if (pile.length > 0) {
          this.selected = { zone: 'foundation', col: f, idx: pile.length - 1 };
          this.render();
        }
      });
      this.topRowEl.appendChild(slot);
    }

    // Waste (2 cols wide, shows up to 3 top cards matching screenshot)
    const wasteEl = document.createElement('div');
    wasteEl.className = 'sol-waste-area' + (this.state.waste.length === 0 ? ' empty' : '');
    if (this.state.waste.length > 0) {
      const visible = this.state.waste.slice(-3);
      visible.forEach((card, i) => {
        const isTop = i === visible.length - 1;
        const item = document.createElement('div');
        item.className = isTop ? 'sol-waste-top' : 'sol-waste-mini';
        if (isTop && this.selected?.zone === 'waste') item.classList.add('selected');
        item.innerHTML = `
          <span class="suit-${card.color}">${RANKS[card.rank]}</span>
          <span class="suit-${card.color}">${card.sym}</span>
        `;
        wasteEl.appendChild(item);
      });
      wasteEl.addEventListener('click', () => {
        if (this.selected?.zone === 'waste') {
          if (!this.tryAutoMove({ zone: 'waste', col: 0, idx: 0 })) {
            this.selected = null;
            this.render();
          }
        } else {
          this.selected = { zone: 'waste', col: 0, idx: 0 };
          this.render();
        }
      });
    }
    this.topRowEl.appendChild(wasteEl);

    // Stock pile
    const stockEl = document.createElement('div');
    stockEl.className = 'sol-slot ' + (this.state.stock.length > 0 ? 'stock-pile' : 'stock-empty');
    stockEl.textContent = this.state.stock.length > 0 ? String(this.state.stock.length) : '↻';
    stockEl.addEventListener('click', () => this.drawFromStock());
    this.topRowEl.appendChild(stockEl);

    // Tableau 7 columns
    this.tableauEl.innerHTML = '';
    for (let c = 0; c < 7; c++) {
      const col = this.state.tableau[c];
      const colEl = document.createElement('div');
      colEl.className = 'sol-col';

      const isValidColTarget =
        selectedCards.length > 0 &&
        !(this.selected?.zone === 'tableau' && this.selected.col === c) &&
        this.canPlaceOnTableau(selectedCards[0], c);

      if (col.length === 0) {
        const emptySlot = document.createElement('div');
        emptySlot.className = 'sol-col-empty' + (isValidColTarget ? ' valid-target' : '');
        emptySlot.addEventListener('click', () => {
          if (this.selected) {
            this.executeMove(this.selected, 'tableau', c);
          }
        });
        colEl.appendChild(emptySlot);
      } else {
        const faceDownCount = col.filter((card) => !card.faceUp).length;
        if (faceDownCount > 0) {
          const pill = document.createElement('div');
          pill.className = 'sol-facedown-pill';
          pill.textContent = String(faceDownCount);
          colEl.appendChild(pill);
        }

        const faceUpCards = col
          .map((card, idx) => ({ card, idx }))
          .filter((item) => item.card.faceUp);

        if (faceUpCards.length > 0) {
          const stack = document.createElement('div');
          stack.className = 'sol-stack-card' + (isValidColTarget ? ' valid-target' : '');
          faceUpCards.forEach(({ card, idx }) => {
            const row = document.createElement('div');
            row.className = 'sol-card-row';
            if (
              this.selected?.zone === 'tableau' &&
              this.selected.col === c &&
              idx >= this.selected.idx
            ) {
              row.classList.add('selected');
            }
            row.innerHTML = `
              <span class="suit-${card.color}">${RANKS[card.rank]}</span>
              <span class="suit-${card.color}">${card.sym}</span>
            `;
            row.addEventListener('click', (e) => {
              e.stopPropagation();
              if (this.selected) {
                // Same card tapped again -> smart auto-move!
                if (
                  this.selected.zone === 'tableau' &&
                  this.selected.col === c &&
                  this.selected.idx === idx
                ) {
                  if (!this.tryAutoMove(this.selected)) {
                    this.selected = null;
                    this.render();
                  }
                  return;
                }
                // Try moving selected onto this column
                if (this.executeMove(this.selected, 'tableau', c)) return;
              }
              this.selected = { zone: 'tableau', col: c, idx };
              this.render();
            });
            stack.appendChild(row);
          });
          colEl.appendChild(stack);
        }
      }
      this.tableauEl.appendChild(colEl);
    }

    // Auto-complete floating button when ready
    const existingAuto = this.stageEl.querySelector('.sol-autocomplete-btn');
    if (existingAuto) existingAuto.remove();
    if (this.canAutoComplete()) {
      const btn = document.createElement('button');
      btn.className = 'sol-autocomplete-btn';
      btn.type = 'button';
      btn.textContent = 'Otomatik Tamamla ✨';
      btn.addEventListener('click', () => this.autoComplete());
      this.stageEl.appendChild(btn);
    }
  }
}
