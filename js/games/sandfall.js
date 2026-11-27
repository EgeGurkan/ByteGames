import { Storage } from '../storage.js';

// Sand Fall (Sandtrix): Falling colored blocks crumble into cellular sand; a same-color path from Left wall to Right wall clears!
const SF_COLS = 40;
const SF_ROWS = 64;
const SF_COLORS = [null, '#f27474', '#f7c948', '#54b7e0', '#56c271'];
const SF_SHAPES = [
  [[1, 1], [1, 1]],
  [[1, 1, 1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 1, 0], [0, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
];

export class SandFallGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'sandfall';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this.tickAcc = 0;
    this._onKey = this._onKey.bind(this);
  }

  init() {
    this.buildDOM();
    this.reset();
    window.addEventListener('keydown', this._onKey);
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this._onKey);
  }

  reset() {
    this.grid = Array.from({ length: SF_ROWS }, () => new Uint8Array(SF_COLS));
    this.score = 0;
    this.over = false;
    this._spawnPiece();
    this.updateHUD();
  }

  _spawnPiece() {
    const shape = SF_SHAPES[Math.floor(Math.random() * SF_SHAPES.length)];
    const colorIdx = 1 + Math.floor(Math.random() * 4);
    this.piece = {
      shape: shape.map((r) => [...r]),
      colorIdx,
      r: 0,
      c: Math.floor(SF_COLS / 2 - shape[0].length * 2),
      scale: 4,
    };
  }

  _pieceCells(p = this.piece) {
    const cells = [];
    for (let sr = 0; sr < p.shape.length; sr++) {
      for (let sc = 0; sc < p.shape[sr].length; sc++) {
        if (!p.shape[sr][sc]) continue;
        for (let dr = 0; dr < p.scale; dr++) {
          for (let dc = 0; dc < p.scale; dc++) {
            cells.push([p.r + sr * p.scale + dr, p.c + sc * p.scale + dc]);
          }
        }
      }
    }
    return cells;
  }

  _canMove(dr, dc) {
    for (const [r, c] of this._pieceCells()) {
      const nr = r + dr, nc = c + dc;
      if (nc < 0 || nc >= SF_COLS || nr >= SF_ROWS) return false;
      if (nr >= 0 && this.grid[nr][nc] !== 0) return false;
    }
    return true;
  }

  moveHorizontal(dc) {
    if (this.over) return;
    if (this._canMove(0, dc)) this.piece.c += dc;
  }

  rotatePiece() {
    if (this.over) return;
    const m = this.piece.shape;
    const rot = Array.from({ length: m[0].length }, (_, c) => m.map((row) => row[c]).reverse());
    const old = this.piece.shape;
    this.piece.shape = rot;
    if (!this._canMove(0, 0)) this.piece.shape = old;
    else this.ui.sound?.tap();
  }

  _depositSand() {
    for (const [r, c] of this._pieceCells()) {
      if (r >= 0 && r < SF_ROWS && c >= 0 && c < SF_COLS) {
        this.grid[r][c] = this.piece.colorIdx;
      }
    }
    this.ui.sound?.place();
    if (this.grid[4].some((v) => v !== 0)) {
      this.over = true;
      Storage.setHighScore(this.id, this.score);
      this.ui.showResultModal({
        title: 'Kum Taştı!',
        subtitle: `Skorun: ${this.score} • Rekor: ${Storage.getHighScore(this.id)}`,
        primaryLabel: 'Tekrar Oyna',
        onPrimary: () => this.reset(),
      });
      return;
    }
    this._spawnPiece();
  }

  _stepSandPhysics() {
    for (let r = SF_ROWS - 2; r >= 0; r--) {
      const leftFirst = Math.random() < 0.5;
      for (let i = 0; i < SF_COLS; i++) {
        const c = leftFirst ? i : SF_COLS - 1 - i;
        const v = this.grid[r][c];
        if (v === 0) continue;
        if (this.grid[r + 1][c] === 0) {
          this.grid[r + 1][c] = v;
          this.grid[r][c] = 0;
        } else {
          const d1 = leftFirst ? -1 : 1;
          const d2 = -d1;
          if (c + d1 >= 0 && c + d1 < SF_COLS && this.grid[r + 1][c + d1] === 0) {
            this.grid[r + 1][c + d1] = v;
            this.grid[r][c] = 0;
          } else if (c + d2 >= 0 && c + d2 < SF_COLS && this.grid[r + 1][c + d2] === 0) {
            this.grid[r + 1][c + d2] = v;
            this.grid[r][c] = 0;
          }
        }
      }
    }
  }

  _checkLeftToRightClear() {
    const visited = Array.from({ length: SF_ROWS }, () => new Uint8Array(SF_COLS));
    for (let r = 0; r < SF_ROWS; r++) {
      const colVal = this.grid[r][0];
      if (colVal === 0 || visited[r][0]) continue;
      const queue = [[r, 0]];
      const comp = [];
      let touchesRight = false;
      visited[r][0] = 1;
      while (queue.length) {
        const [cr, cc] = queue.pop();
        comp.push([cr, cc]);
        if (cc === SF_COLS - 1) touchesRight = true;
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = cr + dr, nc = cc + dc;
          if (nr >= 0 && nr < SF_ROWS && nc >= 0 && nc < SF_COLS && !visited[nr][nc] && this.grid[nr][nc] === colVal) {
            visited[nr][nc] = 1;
            queue.push([nr, nc]);
          }
        }
      }
      if (touchesRight) {
        for (const [cr, cc] of comp) this.grid[cr][cc] = 0;
        this.score += comp.length;
        Storage.setHighScore(this.id, this.score);
        this.ui.sound?.clear(2);
        this.ui.showToast(`Uçtan Uca Temizlendi! +${comp.length}`, 1200);
        this.updateHUD();
      }
    }
  }

  _onKey(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); this.moveHorizontal(-2); }
    else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); this.moveHorizontal(2); }
    else if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); this.rotatePiece(); }
    else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); if (this._canMove(2, 0)) this.piece.r += 2; }
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.over) {
      this._stepSandPhysics();
      this.tickAcc += dt;
      if (this.tickAcc >= 0.09) {
        this.tickAcc = 0;
        if (this._canMove(1, 0)) this.piece.r += 1;
        else this._depositSand();
        this._checkLeftToRightClear();
      }
    }
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const cell = 6;
    ctx.fillStyle = cs.getPropertyValue('--surface').trim() || '#222222';
    ctx.fillRect(0, 0, SF_COLS * cell, SF_ROWS * cell);

    for (let r = 0; r < SF_ROWS; r++) {
      for (let c = 0; c < SF_COLS; c++) {
        const v = this.grid[r][c];
        if (v !== 0) {
          ctx.fillStyle = SF_COLORS[v];
          ctx.fillRect(c * cell, r * cell, cell, cell);
        }
      }
    }

    if (!this.over && this.piece) {
      ctx.fillStyle = SF_COLORS[this.piece.colorIdx];
      for (const [r, c] of this._pieceCells()) {
        ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
  }

  updateHUD() {
    this.hudEl.querySelector('#sf-score').textContent = this.score;
    this.hudEl.querySelector('#sf-best').textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SKOR</span><span class="hud-value" id="sf-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">REKOR</span><span class="hud-value" id="sf-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="tet-wrap">
        <canvas id="sf-canvas" width="240" height="384" class="tet-canvas"></canvas>
        <div class="tet-controls">
          <button class="dpad-btn" id="sf-l" type="button">◀</button>
          <button class="dpad-btn" id="sf-rot" type="button">↻</button>
          <button class="dpad-btn" id="sf-d" type="button">▼</button>
          <button class="dpad-btn" id="sf-r" type="button">▶</button>
        </div>
      </div>
    `;
    this.canvas = this.stageEl.querySelector('#sf-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.stageEl.querySelector('#sf-l').addEventListener('click', () => this.moveHorizontal(-3));
    this.stageEl.querySelector('#sf-r').addEventListener('click', () => this.moveHorizontal(3));
    this.stageEl.querySelector('#sf-rot').addEventListener('click', () => this.rotatePiece());
    this.stageEl.querySelector('#sf-d').addEventListener('click', () => { if (this._canMove(3, 0)) this.piece.r += 3; });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="sf-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#sf-restart').addEventListener('click', () => this.reset());
  }
}
