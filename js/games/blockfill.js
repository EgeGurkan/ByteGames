import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// One-Line Block Fill Puzzle: Fill every non-wall cell with a single continuous line!
function bfGenerateLevel(level) {
  const size = level < 4 ? 5 : level < 9 ? 6 : 7;
  const minCells = Math.floor(size * size * 0.74);

  for (let attempt = 0; attempt < 40; attempt++) {
    const visited = Array.from({ length: size }, () => Array(size).fill(false));
    const path = [];
    let r = Math.floor(Math.random() * size);
    let c = Math.floor(Math.random() * size);
    visited[r][c] = true;
    path.push([r, c]);

    // Warnsdorff-guided randomized walk for long winding paths
    while (true) {
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let i = dirs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
      }
      const neighbors = [];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size && !visited[nr][nc]) {
          let onward = 0;
          for (const [dr2, dc2] of dirs) {
            const rr = nr + dr2, cc = nc + dc2;
            if (rr >= 0 && rr < size && cc >= 0 && cc < size && !visited[rr][cc]) onward++;
          }
          neighbors.push({ nr, nc, onward });
        }
      }
      if (!neighbors.length) break;
      neighbors.sort((a, b) => a.onward - b.onward);
      const pick = Math.random() < 0.78 ? neighbors[0] : neighbors[Math.floor(Math.random() * neighbors.length)];
      r = pick.nr;
      c = pick.nc;
      visited[r][c] = true;
      path.push([r, c]);
    }

    if (path.length >= minCells) {
      // Cells NOT in path become walls (true = wall, false = open)
      const walls = Array.from({ length: size }, (_, rr) =>
        Array.from({ length: size }, (_, cc) => !visited[rr][cc])
      );
      return { size, walls, solution: path };
    }
  }

  // Guaranteed serpentine fallback
  const path = [];
  for (let r = 0; r < size; r++) {
    for (let k = 0; k < size; k++) {
      path.push([r, r % 2 === 0 ? k : size - 1 - k]);
    }
  }
  const walls = Array.from({ length: size }, () => Array(size).fill(false));
  return { size, walls, solution: path };
}

export class BlockFillGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'blockfill';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.dragging = false;
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.path) && !saved.won) {
      this.state = saved;
    } else {
      this.startLevel(saved?.level || 1, false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  startLevel(level = 1, renderNow = true) {
    const { size, walls, solution } = bfGenerateLevel(level);
    this.state = {
      level,
      size,
      walls,
      solution,
      path: [solution[0]],
      totalOpen: solution.length,
      won: false,
    };
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.setHighScore(this.id, this.state.level);
    Storage.saveGameState(this.id, this.state);
  }

  stepTo(r, c) {
    if (this.state.won) return;
    if (r < 0 || r >= this.state.size || c < 0 || c >= this.state.size) return;
    if (this.state.walls[r][c]) return;

    const path = this.state.path;
    const head = path[path.length - 1];
    if (head[0] === r && head[1] === c) return;

    // If tapping/dragging onto an earlier cell in our path, backtrack cleanly to that cell!
    const existingIdx = path.findIndex(([pr, pc]) => pr === r && pc === c);
    if (existingIdx !== -1) {
      this.state.path = path.slice(0, existingIdx + 1);
      this.ui.sound?.tap();
      this.save();
      this.render();
      return;
    }

    // Must be orthogonally adjacent to head
    if (Math.abs(head[0] - r) + Math.abs(head[1] - c) === 1) {
      path.push([r, c]);
      this.ui.sound?.tap();
      if (path.length === this.state.totalOpen) {
        this.state.won = true;
        this.save();
        this.render();
        this.ui.showResultModal({
          title: I18n.t('Harika! Tamamı Doldu!', 'Awesome! Board Filled!'),
          subtitle: `${I18n.t('Seviye', 'Level')} ${this.state.level}`,
          isWin: true,
          gameId: this.id,
          primaryLabel: `${I18n.t('Seviye', 'Level')} ${this.state.level + 1}`,
          onPrimary: () => this.startLevel(this.state.level + 1, true),
        });
        return;
      }
      this.save();
      this.render();
    }
  }

  showHint() {
    if (this.state.won) return;
    const sol = this.state.solution;
    // Match prefix with true solution, then advance 3 steps
    let matchLen = 0;
    while (
      matchLen < this.state.path.length &&
      matchLen < sol.length &&
      this.state.path[matchLen][0] === sol[matchLen][0] &&
      this.state.path[matchLen][1] === sol[matchLen][1]
    ) {
      matchLen++;
    }
    const nextLen = Math.min(sol.length, matchLen + 3);
    this.state.path = sol.slice(0, nextLen).map((p) => [...p]);
    this.ui.sound?.place();
    if (this.state.path.length === this.state.totalOpen) {
      this.state.won = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: I18n.t('Harika! Tamamı Doldu!', 'Awesome! Board Filled!'),
        subtitle: `${I18n.t('Seviye', 'Level')} ${this.state.level}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: `${I18n.t('Seviye', 'Level')} ${this.state.level + 1}`,
        onPrimary: () => this.startLevel(this.state.level + 1, true),
      });
      return;
    }
    this.save();
    this.render();
  }

  resetPath() {
    this.state.path = [[...this.state.solution[0]]];
    this.ui.sound?.tap();
    this.save();
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SEVİYE', 'LEVEL')}</span><span class="hud-value" id="bf-lvl">1</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('DOLULUK', 'FILLED')}</span><span class="hud-value" id="bf-pct">0%</span></div>
    `;
    this.stageEl.innerHTML = `<div class="bf-board" id="bf-board"></div>`;
    this.boardEl = this.stageEl.querySelector('#bf-board');

    const getCell = (e) => {
      const rect = this.boardEl.getBoundingClientRect();
      const c = Math.floor(((e.clientX - rect.left) / rect.width) * this.state.size);
      const r = Math.floor(((e.clientY - rect.top) / rect.height) * this.state.size);
      return [r, c];
    };

    this.boardEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.dragging = true;
      const [r, c] = getCell(e);
      this.stepTo(r, c);
    });
    this.boardEl.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const [r, c] = getCell(e);
      this.stepTo(r, c);
    });
    window.addEventListener('pointerup', () => { this.dragging = false; });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="bf-reset" type="button" title="Çizgiyi Sıfırla">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="bf-hint" type="button" title="İpucu">${this.ui.toolbarIcons.hint}</button>
    `;
    this.toolbarEl.querySelector('#bf-reset').addEventListener('click', () => this.resetPath());
    this.toolbarEl.querySelector('#bf-hint').addEventListener('click', () => this.showHint());
  }

  render() {
    const pct = Math.round((this.state.path.length / this.state.totalOpen) * 100);
    this.hudEl.querySelector('#bf-lvl').textContent = this.state.level;
    this.hudEl.querySelector('#bf-pct').textContent = `${pct}%`;

    const N = this.state.size;
    this.boardEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
    this.boardEl.style.gridTemplateRows = `repeat(${N}, 1fr)`;

    const idxMap = new Map();
    this.state.path.forEach(([r, c], i) => idxMap.set(`${r},${c}`, i));

    this.boardEl.innerHTML = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const cell = document.createElement('div');
        if (this.state.walls[r][c]) {
          cell.className = 'bf-cell wall';
        } else {
          const pIdx = idxMap.get(`${r},${c}`);
          const isFilled = pIdx !== undefined;
          const isStart = pIdx === 0;
          const isHead = pIdx === this.state.path.length - 1;
          cell.className =
            'bf-cell' +
            (isFilled ? ' filled' : '') +
            (isStart ? ' start' : '') +
            (isHead ? ' head' : '');
          if (isStart) cell.textContent = '●';
          else if (isHead && !isStart) cell.textContent = '◉';
        }
        this.boardEl.appendChild(cell);
      }
    }
  }
}
