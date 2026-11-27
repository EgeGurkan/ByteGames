import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Multi Color Fill (Flow Free / Numberlink): Connect matching color endpoints without crossing other lines!
const CL_PALETTE = ['#e05a5a', '#3b82c4', '#f7c948', '#45a86b', '#a579d6', '#f09349', '#4ecdc4'];

function clGenerateHamiltonian(size) {
  // Base serpentine Hamiltonian path, then apply random grid symmetries + local backbite perturbations
  let path = [];
  for (let r = 0; r < size; r++) {
    for (let k = 0; k < size; k++) {
      path.push([r, r % 2 === 0 ? k : size - 1 - k]);
    }
  }

  // Backbite moves create rich, non-trivial winding Hamiltonian paths across the entire N×N grid!
  for (let step = 0; step < 120; step++) {
    const rev = Math.random() < 0.5;
    if (rev) path.reverse();
    const [hr, hc] = path[0];
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const [dr, dc] = dirs[Math.floor(Math.random() * 4)];
    const nr = hr + dr, nc = hc + dc;
    const idx = path.findIndex(([pr, pc]) => pr === nr && pc === nc);
    if (idx > 1) {
      // Reverse prefix 0..idx-1 to form a new valid Hamiltonian path!
      const prefix = path.slice(0, idx).reverse();
      path = [...prefix, ...path.slice(idx)];
    }
  }
  return path;
}

function clGeneratePuzzle(level) {
  const size = level < 4 ? 5 : level < 9 ? 6 : 7;
  const numColors = Math.min(CL_PALETTE.length, size - 1 + (level % 2));

  for (let attempt = 0; attempt < 25; attempt++) {
    const fullPath = clGenerateHamiltonian(size);
    const total = fullPath.length;
    // Partition fullPath into `numColors` segments each of length >= 3
    const cuts = [0];
    let rem = numColors - 1;
    let cursor = 0;
    let ok = true;
    while (rem > 0) {
      const minNext = cursor + 3;
      const maxNext = total - rem * 3;
      if (maxNext < minNext) { ok = false; break; }
      const span = Math.min(maxNext, cursor + Math.max(3, Math.floor((total - cursor) / (rem + 1)) + Math.floor(Math.random() * 3) - 1));
      cursor = Math.max(minNext, span);
      cuts.push(cursor);
      rem--;
    }
    cuts.push(total);
    if (!ok) continue;

    const pairs = [];
    for (let i = 0; i < numColors; i++) {
      const seg = fullPath.slice(cuts[i], cuts[i + 1]);
      if (seg.length < 3) { ok = false; break; }
      pairs.push({
        colorId: i,
        hex: CL_PALETTE[i],
        start: seg[0],
        end: seg[seg.length - 1],
        solution: seg,
      });
    }
    if (ok) return { size, pairs };
  }

  // Fallback simple 5x5
  const fallback = clGenerateHamiltonian(5);
  return {
    size: 5,
    pairs: [0, 1, 2, 3, 4].map((i) => ({
      colorId: i,
      hex: CL_PALETTE[i],
      start: fallback[i * 5],
      end: fallback[i * 5 + 4],
      solution: fallback.slice(i * 5, i * 5 + 5),
    })),
  };
}

export class ColorLinkGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'colorlink';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.activeColor = null;
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.pairs) && !saved.won) {
      this.state = saved;
    } else {
      this.startLevel(saved?.level || 1, false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  startLevel(level = 1, renderNow = true) {
    const { size, pairs } = clGeneratePuzzle(level);
    const paths = {};
    pairs.forEach((p) => { paths[p.colorId] = []; });
    this.state = {
      level,
      size,
      pairs,
      paths,
      moves: 0,
      won: false,
    };
    this.activeColor = null;
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.setHighScore(this.id, this.state.level);
    Storage.saveGameState(this.id, this.state);
  }

  _endpointAt(r, c) {
    return this.state.pairs.find(
      (p) => (p.start[0] === r && p.start[1] === c) || (p.end[0] === r && p.end[1] === c)
    );
  }

  _colorOccupying(r, c) {
    for (const p of this.state.pairs) {
      const arr = this.state.paths[p.colorId] || [];
      if (arr.some(([pr, pc]) => pr === r && pc === c)) return p.colorId;
    }
    return null;
  }

  _isPairComplete(colorId) {
    const pair = this.state.pairs.find((p) => p.colorId === colorId);
    const arr = this.state.paths[colorId] || [];
    if (arr.length < 2) return false;
    const a = arr[0], b = arr[arr.length - 1];
    return (
      (a[0] === pair.start[0] && a[1] === pair.start[1] && b[0] === pair.end[0] && b[1] === pair.end[1]) ||
      (a[0] === pair.end[0] && a[1] === pair.end[1] && b[0] === pair.start[0] && b[1] === pair.start[1])
    );
  }

  startDraw(r, c) {
    if (this.state.won) return;
    const ep = this._endpointAt(r, c);
    if (ep) {
      this.activeColor = ep.colorId;
      this.state.paths[ep.colorId] = [[r, c]];
      this.ui.sound?.tap();
      this.render();
      return;
    }
    const occ = this._colorOccupying(r, c);
    if (occ !== null) {
      this.activeColor = occ;
      const arr = this.state.paths[occ];
      const idx = arr.findIndex(([pr, pc]) => pr === r && pc === c);
      this.state.paths[occ] = arr.slice(0, idx + 1);
      this.ui.sound?.tap();
      this.render();
    }
  }

  moveDraw(r, c) {
    if (this.activeColor === null || this.state.won) return;
    if (r < 0 || r >= this.state.size || c < 0 || c >= this.state.size) return;

    const colId = this.activeColor;
    const arr = this.state.paths[colId];
    if (!arr.length) return;
    const head = arr[arr.length - 1];
    if (head[0] === r && head[1] === c) return;
    if (Math.abs(head[0] - r) + Math.abs(head[1] - c) !== 1) return;

    // Cannot step onto another color's fixed endpoint!
    const ep = this._endpointAt(r, c);
    if (ep && ep.colorId !== colId) return;

    // If pair is already completed and head is the second endpoint, stop extending unless backtracking
    const selfIdx = arr.findIndex(([pr, pc]) => pr === r && pc === c);
    if (selfIdx !== -1) {
      this.state.paths[colId] = arr.slice(0, selfIdx + 1);
      this.render();
      return;
    }
    if (this._isPairComplete(colId)) return;

    // If stepping onto another color's drawn pipe, truncate that pipe so lines never overlap!
    const otherCol = this._colorOccupying(r, c);
    if (otherCol !== null && otherCol !== colId) {
      const otherArr = this.state.paths[otherCol];
      const cutIdx = otherArr.findIndex(([pr, pc]) => pr === r && pc === c);
      this.state.paths[otherCol] = otherArr.slice(0, cutIdx);
    }

    arr.push([r, c]);
    this.ui.sound?.tap();
    if (this._isPairComplete(colId)) {
      this.activeColor = null;
      this.state.moves += 1;
      this.ui.sound?.place();
      this._checkWin();
    }
    this.save();
    this.render();
  }

  _checkWin() {
    const allConnected = this.state.pairs.every((p) => this._isPairComplete(p.colorId));
    if (allConnected) {
      this.state.won = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: I18n.t('Tebrikler! Tüm Renkler Bağlandı!', 'All Colors Connected!'),
        subtitle: `${I18n.t('Seviye', 'Level')} ${this.state.level}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: `${I18n.t('Seviye', 'Level')} ${this.state.level + 1}`,
        onPrimary: () => this.startLevel(this.state.level + 1, true),
      });
    }
  }

  showHint() {
    if (this.state.won) return;
    const unsolved = this.state.pairs.find((p) => !this._isPairComplete(p.colorId));
    if (!unsolved) return;
    const solSet = new Set(unsolved.solution.map(([r, c]) => `${r},${c}`));
    // Clear any conflicting pipe segments from other colors
    for (const p of this.state.pairs) {
      if (p.colorId === unsolved.colorId) continue;
      const arr = this.state.paths[p.colorId];
      const conflictIdx = arr.findIndex(([r, c]) => solSet.has(`${r},${c}`));
      if (conflictIdx !== -1) this.state.paths[p.colorId] = arr.slice(0, conflictIdx);
    }
    this.state.paths[unsolved.colorId] = unsolved.solution.map((pt) => [...pt]);
    this.ui.sound?.clear(1);
    this._checkWin();
    this.save();
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SEVİYE', 'LEVEL')}</span><span class="hud-value" id="cl-lvl">1</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('RENK', 'COLOR')}</span><span class="hud-value" id="cl-cnt">0/5</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('DOLULUK', 'FILLED')}</span><span class="hud-value" id="cl-pct">0%</span></div>
    `;
    this.stageEl.innerHTML = `<div class="cl-board" id="cl-board"></div>`;
    this.boardEl = this.stageEl.querySelector('#cl-board');

    const getCell = (e) => {
      const rect = this.boardEl.getBoundingClientRect();
      const c = Math.floor(((e.clientX - rect.left) / rect.width) * this.state.size);
      const r = Math.floor(((e.clientY - rect.top) / rect.height) * this.state.size);
      return [r, c];
    };

    this.boardEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const [r, c] = getCell(e);
      if (r >= 0 && r < this.state.size && c >= 0 && c < this.state.size) this.startDraw(r, c);
    });
    this.boardEl.addEventListener('pointermove', (e) => {
      if (this.activeColor === null) return;
      const [r, c] = getCell(e);
      this.moveDraw(r, c);
    });
    window.addEventListener('pointerup', () => { this.activeColor = null; });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="cl-restart" type="button" title="Sıfırla">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="cl-hint" type="button" title="İpucu">${this.ui.toolbarIcons.hint}</button>
    `;
    this.toolbarEl.querySelector('#cl-restart').addEventListener('click', () => {
      this.state.pairs.forEach((p) => { this.state.paths[p.colorId] = []; });
      this.save();
      this.render();
    });
    this.toolbarEl.querySelector('#cl-hint').addEventListener('click', () => this.showHint());
  }

  render() {
    const N = this.state.size;
    const donePairs = this.state.pairs.filter((p) => this._isPairComplete(p.colorId)).length;
    let filledCells = 0;
    this.state.pairs.forEach((p) => { filledCells += (this.state.paths[p.colorId] || []).length; });
    const pct = Math.min(100, Math.round((filledCells / (N * N)) * 100));

    this.hudEl.querySelector('#cl-lvl').textContent = this.state.level;
    this.hudEl.querySelector('#cl-cnt').textContent = `${donePairs}/${this.state.pairs.length}`;
    this.hudEl.querySelector('#cl-pct').textContent = `${pct}%`;

    this.boardEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
    this.boardEl.style.gridTemplateRows = `repeat(${N}, 1fr)`;
    this.boardEl.innerHTML = '';

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const cell = document.createElement('div');
        cell.className = 'cl-cell';
        const ep = this._endpointAt(r, c);
        const occ = this._colorOccupying(r, c);
        if (occ !== null) {
          const hex = CL_PALETTE[occ];
          cell.style.background = `color-mix(in srgb, ${hex} 35%, var(--surface))`;
          const dot = document.createElement('div');
          dot.className = ep ? 'cl-dot endpoint' : 'cl-dot pipe';
          dot.style.background = hex;
          cell.appendChild(dot);
        } else if (ep) {
          const dot = document.createElement('div');
          dot.className = 'cl-dot endpoint';
          dot.style.background = ep.hex;
          cell.appendChild(dot);
        }
        this.boardEl.appendChild(cell);
      }
    }
  }
}
