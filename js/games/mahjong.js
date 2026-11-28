import { Storage, DIFFICULTY_LABELS } from '../storage.js';

const MJ_SYMBOLS = [
  { id: 'b1', label: '1', sub: '🎋', color: '#3ea35e' },
  { id: 'b2', label: '2', sub: '🎋', color: '#3ea35e' },
  { id: 'b3', label: '3', sub: '🎋', color: '#3ea35e' },
  { id: 'b4', label: '4', sub: '🎋', color: '#3ea35e' },
  { id: 'b5', label: '5', sub: '🎋', color: '#3ea35e' },
  { id: 'c1', label: '1', sub: '●', color: '#54b7e0' },
  { id: 'c2', label: '2', sub: '●', color: '#54b7e0' },
  { id: 'c3', label: '3', sub: '●', color: '#54b7e0' },
  { id: 'c4', label: '4', sub: '●', color: '#54b7e0' },
  { id: 'c5', label: '5', sub: '●', color: '#54b7e0' },
  { id: 'w1', label: '一', sub: '萬', color: '#e05a5a' },
  { id: 'w2', label: '二', sub: '萬', color: '#e05a5a' },
  { id: 'w3', label: '三', sub: '萬', color: '#e05a5a' },
  { id: 'w4', label: '四', sub: '萬', color: '#e05a5a' },
  { id: 'dr', label: '中', sub: '龍', color: '#e05a5a' },
  { id: 'dg', label: '發', sub: '龍', color: '#3ea35e' },
  { id: 'dw', label: '白', sub: '龍', color: '#6f8ec4' },
  { id: 'we', label: '東', sub: '風', color: '#e67e22' },
  { id: 'ws', label: '南', sub: '風', color: '#e67e22' },
  { id: 'ww', label: '西', sub: '風', color: '#e67e22' },
  { id: 'wn', label: '北', sub: '風', color: '#e67e22' },
];

const MJ_COUNTS = {
  beginner: 24,
  easy: 36,
  medium: 48,
  hard: 60,
  extreme: 72,
};

function mjBuildLayout(count) {
  const coords = [];
  // Layer 0 (6x6 base = 36), Layer 1 (4x4 = 16), Layer 2 (4x3 = 12), Layer 3 (2x4 = 8)
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) coords.push({ x: c, y: r, z: 0 });
  for (let r = 1; r < 5; r++) for (let c = 1; c < 5; c++) coords.push({ x: c, y: r, z: 1 });
  for (let r = 1; r < 5; r++) for (let c = 2; c < 5; c++) coords.push({ x: c - 0.5, y: r, z: 2 });
  for (let r = 2; r < 4; r++) for (let c = 1; c < 5; c++) coords.push({ x: c, y: r, z: 3 });
  const chosen = coords.slice(0, count - (count % 2));
  const make = (syms) =>
    chosen.map((pos, idx) => ({ id: idx, x: pos.x, y: pos.y, z: pos.z, sym: syms[idx], removed: false }));

  // Pair symbols in a random order (each symbol is used twice)
  const pairCount = chosen.length / 2;
  const pairSyms = [];
  for (let i = 0; i < pairCount; i++) pairSyms.push(MJ_SYMBOLS[i % MJ_SYMBOLS.length]);
  for (let i = pairSyms.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairSyms[i], pairSyms[j]] = [pairSyms[j], pairSyms[i]];
  }

  // Guarantee a solvable deal: remove random pairs of free tiles from the full layout and give
  // each removed pair the same symbol. Playing those removals in reverse order solves the board.
  for (let attempt = 0; attempt < 60; attempt++) {
    const tiles = make([]);
    let ok = true;
    for (let k = 0; k < pairCount; k++) {
      const free = tiles.filter((t) => !t.removed && mjIsFree(t, tiles));
      if (free.length < 2) { ok = false; break; }
      const a = free.splice(Math.floor(Math.random() * free.length), 1)[0];
      const b = free[Math.floor(Math.random() * free.length)];
      a.sym = pairSyms[k];
      b.sym = pairSyms[k];
      a.removed = true;
      b.removed = true;
    }
    if (ok) {
      tiles.forEach((t) => { t.removed = false; });
      return tiles;
    }
  }
  // Fallback: plain random deal
  const pool = pairSyms.flatMap((sym) => [sym, sym]);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return make(pool);
}

// A tile is free when nothing lies on top of it and at least one of its left/right sides is open.
function mjIsFree(tile, tiles) {
  if (tile.removed) return false;
  const active = tiles.filter((t) => !t.removed && t.id !== tile.id);
  const covered = active.some(
    (o) => o.z > tile.z && Math.abs(o.x - tile.x) < 0.9 && Math.abs(o.y - tile.y) < 0.9
  );
  if (covered) return false;
  const leftBlocked = active.some(
    (o) => o.z === tile.z && Math.abs(o.y - tile.y) < 0.6 && o.x < tile.x && tile.x - o.x <= 1.05
  );
  const rightBlocked = active.some(
    (o) => o.z === tile.z && Math.abs(o.y - tile.y) < 0.6 && o.x > tile.x && o.x - tile.x <= 1.05
  );
  return !(leftBlocked && rightBlocked);
}

export class MahjongGame {
  constructor({ hudEl, stageEl, toolbarEl, ui, gameDef, initialDifficulty }) {
    this.id = 'mahjong';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.gameDef = gameDef;
    this.initialDifficulty = initialDifficulty;
    this.selectedId = null;
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (!this.initialDifficulty && saved && Array.isArray(saved.tiles) && !saved.won) {
      this.state = saved;
    } else {
      this.startNew(this.initialDifficulty || 'easy', false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  startNew(difficulty, renderNow = true) {
    const count = MJ_COUNTS[difficulty] || 36;
    this.state = {
      difficulty,
      tiles: mjBuildLayout(count),
      moves: 0,
      history: [],
      won: false,
    };
    this.selectedId = null;
    this.save();
    if (renderNow) {
      this.buildDOM();
      this.render();
    }
  }

  save() {
    Storage.saveGameState(this.id, { ...this.state, history: this.state.history.slice(-30) });
  }

  isFree(tile) {
    return mjIsFree(tile, this.state.tiles);
  }

  tapTile(id) {
    const tile = this.state.tiles.find((t) => t.id === id);
    if (!tile || !this.isFree(tile)) {
      this.ui.sound?.error();
      this.ui.showToast('Bu taş kilitli (sağ/sol veya üstü dolu)', 1300);
      return;
    }
    if (this.selectedId === null) {
      this.selectedId = id;
      this.ui.sound?.tap();
      this.render();
      return;
    }
    if (this.selectedId === id) {
      this.selectedId = null;
      this.render();
      return;
    }
    const prev = this.state.tiles.find((t) => t.id === this.selectedId);
    if (prev && prev.sym.id === tile.sym.id) {
      this.state.history.push([prev.id, tile.id]);
      prev.removed = true;
      tile.removed = true;
      this.state.moves += 1;
      this.selectedId = null;
      this.ui.sound?.clear(1);
      const rem = this.state.tiles.filter((t) => !t.removed).length;
      if (rem === 0) {
        this.state.won = true;
        this.save();
        this.render();
        this.ui.showResultModal({
          title: 'Tebrikler! Mahjong Bitti!',
          subtitle: `${DIFFICULTY_LABELS[this.state.difficulty]} • Hamle: ${this.state.moves}`,
          isWin: true,
          gameId: this.id,
          primaryLabel: 'Yeni Oyun',
          onPrimary: () => this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true)),
        });
        return;
      }
      this.save();
      this.render();
    } else {
      this.selectedId = id;
      this.ui.sound?.tap();
      this.render();
    }
  }

  shuffleRemaining() {
    const active = this.state.tiles.filter((t) => !t.removed);
    const syms = active.map((t) => t.sym);
    for (let i = syms.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [syms[i], syms[j]] = [syms[j], syms[i]];
    }
    active.forEach((t, i) => { t.sym = syms[i]; });
    this.selectedId = null;
    this.ui.sound?.tap();
    this.ui.showToast('Kalan taşlar karıştırıldı');
    this.save();
    this.render();
  }

  showHint() {
    const freeTiles = this.state.tiles.filter((t) => this.isFree(t));
    for (let i = 0; i < freeTiles.length; i++) {
      for (let j = i + 1; j < freeTiles.length; j++) {
        if (freeTiles[i].sym.id === freeTiles[j].sym.id) {
          this.selectedId = freeTiles[i].id;
          this.render();
          this.ui.showToast(`İpucu: "${freeTiles[i].sym.label}" çifti eşleşiyor`);
          return;
        }
      }
    }
    this.ui.showToast('Eşleşen açık çift yok — Karıştır butonunu kullan!');
  }

  undo() {
    if (!this.state.history.length) return;
    const [id1, id2] = this.state.history.pop();
    const t1 = this.state.tiles.find((t) => t.id === id1);
    const t2 = this.state.tiles.find((t) => t.id === id2);
    if (t1) t1.removed = false;
    if (t2) t2.removed = false;
    this.selectedId = null;
    this.save();
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">TAŞ</span><span class="hud-value" id="mj-rem">0</span></div>
      <button class="hud-tag" id="mj-diff" type="button">${DIFFICULTY_LABELS[this.state.difficulty]} ▾</button>
      <div class="hud-pill"><span class="hud-label">HAMLE</span><span class="hud-value" id="mj-moves">0</span></div>
    `;
    this.hudEl.querySelector('#mj-diff').addEventListener('click', () =>
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true))
    );
    this.stageEl.innerHTML = `<div class="mj-board" id="mj-board"></div>`;
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="mj-restart" type="button" title="Yeni Oyun">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="mj-hint" type="button" title="İpucu">${this.ui.toolbarIcons.hint}</button>
      <button class="hud-tag" id="mj-shuffle" type="button">Karıştır</button>
      <button class="tool-btn" id="mj-undo" type="button" title="Geri Al">${this.ui.toolbarIcons.undo}</button>
    `;
    this.toolbarEl.querySelector('#mj-restart').addEventListener('click', () =>
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true))
    );
    this.toolbarEl.querySelector('#mj-hint').addEventListener('click', () => this.showHint());
    this.toolbarEl.querySelector('#mj-shuffle').addEventListener('click', () => this.shuffleRemaining());
    this.toolbarEl.querySelector('#mj-undo').addEventListener('click', () => this.undo());
  }

  render() {
    const rem = this.state.tiles.filter((t) => !t.removed).length;
    this.hudEl.querySelector('#mj-rem').textContent = rem;
    this.hudEl.querySelector('#mj-moves').textContent = this.state.moves;
    this.toolbarEl.querySelector('#mj-undo').disabled = this.state.history.length === 0;

    const board = this.stageEl.querySelector('#mj-board');
    board.innerHTML = '';
    const tileW = 50, tileH = 60;
    const sorted = [...this.state.tiles]
      .filter((t) => !t.removed)
      .sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);

    for (const tile of sorted) {
      const free = this.isFree(tile);
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'mj-tile' + (free ? ' free' : ' locked') + (this.selectedId === tile.id ? ' selected' : '');
      el.style.left = `${14 + tile.x * (tileW + 4) - tile.z * 4}px`;
      el.style.top = `${14 + tile.y * (tileH + 4) - tile.z * 5}px`;
      el.style.zIndex = String(10 + tile.z * 10 + Math.floor(tile.y));
      el.innerHTML = `<span class="mj-lbl" style="color:${tile.sym.color}">${tile.sym.label}</span><span class="mj-sub">${tile.sym.sub}</span>`;
      el.addEventListener('click', () => this.tapTile(tile.id));
      board.appendChild(el);
    }
  }
}
