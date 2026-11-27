import { Storage } from '../storage.js';

const COLS = 10;
const ROWS = 20;
const TETROMINOES = [
  { shape: [[1, 1, 1, 1]], color: '#4ecdc4' },
  { shape: [[1, 1], [1, 1]], color: '#f7c948' },
  { shape: [[0, 1, 0], [1, 1, 1]], color: '#a579d6' },
  { shape: [[0, 1, 1], [1, 1, 0]], color: '#56c271' },
  { shape: [[1, 1, 0], [0, 1, 1]], color: '#eb6c8b' },
  { shape: [[1, 0, 0], [1, 1, 1]], color: '#54b7e0' },
  { shape: [[0, 0, 1], [1, 1, 1]], color: '#f09349' },
];

function rotateMatrix(m) {
  const rows = m.length, cols = m[0].length;
  const res = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) res[c][rows - 1 - r] = m[r][c];
  }
  return res;
}

export class TetrisGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'tetris';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.timer = null;
    this._onKey = this._onKey.bind(this);
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.board) && !saved.gameOver) {
      this.state = saved;
    } else {
      this.newGame(false);
    }
    this.buildDOM();
    this.render();
    this._startLoop();
    window.addEventListener('keydown', this._onKey);
  }

  destroy() {
    clearInterval(this.timer);
    window.removeEventListener('keydown', this._onKey);
  }

  newGame(renderNow = true) {
    this.state = {
      board: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
      bag: [],
      current: null,
      next: null,
      score: 0,
      lines: 0,
      level: 1,
      gameOver: false,
    };
    this.state.next = this._drawFromBag();
    this._spawn();
    this.save();
    if (renderNow) {
      this._startLoop();
      this.render();
    }
  }

  save() {
    Storage.setHighScore(this.id, this.state.score);
    Storage.saveGameState(this.id, this.state);
  }

  _drawFromBag() {
    if (this.state.bag.length === 0) {
      this.state.bag = [0, 1, 2, 3, 4, 5, 6];
      for (let i = 6; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.state.bag[i], this.state.bag[j]] = [this.state.bag[j], this.state.bag[i]];
      }
    }
    const t = TETROMINOES[this.state.bag.pop()];
    return { shape: t.shape.map((r) => [...r]), color: t.color };
  }

  _spawn() {
    const next = this.state.next || this._drawFromBag();
    this.state.next = this._drawFromBag();
    this.state.current = {
      shape: next.shape,
      color: next.color,
      r: 0,
      c: Math.floor((COLS - next.shape[0].length) / 2),
    };
    if (!this._valid(this.state.current.shape, this.state.current.r, this.state.current.c)) {
      this.state.gameOver = true;
      clearInterval(this.timer);
      this.save();
      this.ui.showResultModal({
        title: 'Oyun Bitti!',
        subtitle: `Skor: ${this.state.score} • Satır: ${this.state.lines}`,
        primaryLabel: 'Tekrar Oyna',
        onPrimary: () => this.newGame(true),
      });
    }
  }

  _valid(shape, baseR, baseC) {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nr = baseR + r, nc = baseC + c;
        if (nc < 0 || nc >= COLS || nr >= ROWS) return false;
        if (nr >= 0 && this.state.board[nr][nc]) return false;
      }
    }
    return true;
  }

  move(dr, dc) {
    if (this.state.gameOver || !this.state.current) return false;
    const cur = this.state.current;
    if (this._valid(cur.shape, cur.r + dr, cur.c + dc)) {
      cur.r += dr;
      cur.c += dc;
      this.render();
      return true;
    }
    if (dr === 1) {
      this._lock();
    }
    return false;
  }

  rotate() {
    if (this.state.gameOver || !this.state.current) return;
    const cur = this.state.current;
    const rot = rotateMatrix(cur.shape);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (this._valid(rot, cur.r, cur.c + kick)) {
        cur.shape = rot;
        cur.c += kick;
        this.ui.sound?.tap();
        this.render();
        return;
      }
    }
  }

  hardDrop() {
    if (this.state.gameOver || !this.state.current) return;
    let dropped = 0;
    while (this._valid(this.state.current.shape, this.state.current.r + 1, this.state.current.c)) {
      this.state.current.r += 1;
      dropped++;
    }
    this.state.score += dropped * 2;
    this._lock();
  }

  _lock() {
    const cur = this.state.current;
    for (let r = 0; r < cur.shape.length; r++) {
      for (let c = 0; c < cur.shape[r].length; c++) {
        if (cur.shape[r][c] && cur.r + r >= 0) {
          this.state.board[cur.r + r][cur.c + c] = cur.color;
        }
      }
    }
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (this.state.board[r].every((v) => v !== null)) {
        this.state.board.splice(r, 1);
        this.state.board.unshift(Array(COLS).fill(null));
        cleared++;
        r++;
      }
    }
    if (cleared > 0) {
      const pts = [0, 100, 300, 500, 800][cleared] || 800;
      this.state.score += pts * this.state.level;
      this.state.lines += cleared;
      const newLvl = Math.floor(this.state.lines / 10) + 1;
      if (newLvl !== this.state.level) {
        this.state.level = newLvl;
        this._startLoop();
      }
      this.ui.sound?.clear(cleared);
    } else {
      this.ui.sound?.place();
    }
    this._spawn();
    this.save();
    this.render();
  }

  _startLoop() {
    clearInterval(this.timer);
    const ms = Math.max(110, 680 - (this.state.level - 1) * 55);
    this.timer = setInterval(() => this.move(1, 0), ms);
  }

  _onKey(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); this.move(0, -1); }
    else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); this.move(0, 1); }
    else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); this.move(1, 0); }
    else if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); this.rotate(); }
    else if (e.code === 'Space') { e.preventDefault(); this.hardDrop(); }
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SKOR</span><span class="hud-value" id="tet-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">SEVİYE</span><span class="hud-value" id="tet-lvl">1</span></div>
      <div class="hud-pill"><span class="hud-label">SATIR</span><span class="hud-value" id="tet-lines">0</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="tet-wrap">
        <canvas id="tet-canvas" width="220" height="440" class="tet-canvas"></canvas>
        <div class="tet-controls">
          <button class="dpad-btn" id="tet-left" type="button">◀</button>
          <button class="dpad-btn" id="tet-rot" type="button">↻</button>
          <button class="dpad-btn" id="tet-down" type="button">▼</button>
          <button class="dpad-btn" id="tet-right" type="button">▶</button>
          <button class="dpad-btn accent-btn" id="tet-drop" type="button">⤓</button>
        </div>
      </div>
    `;
    this.canvas = this.stageEl.querySelector('#tet-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.stageEl.querySelector('#tet-left').addEventListener('click', () => this.move(0, -1));
    this.stageEl.querySelector('#tet-right').addEventListener('click', () => this.move(0, 1));
    this.stageEl.querySelector('#tet-down').addEventListener('click', () => this.move(1, 0));
    this.stageEl.querySelector('#tet-rot').addEventListener('click', () => this.rotate());
    this.stageEl.querySelector('#tet-drop').addEventListener('click', () => this.hardDrop());

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="tet-restart" type="button" title="Yeniden Başla">${this.ui.toolbarIcons.restart}</button>
    `;
    this.toolbarEl.querySelector('#tet-restart').addEventListener('click', () => this.newGame(true));
  }

  render() {
    this.hudEl.querySelector('#tet-score').textContent = this.state.score;
    this.hudEl.querySelector('#tet-lvl').textContent = this.state.level;
    this.hudEl.querySelector('#tet-lines').textContent = this.state.lines;

    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const surface = cs.getPropertyValue('--surface').trim() || '#e8eaed';
    const bg = cs.getPropertyValue('--bg').trim() || '#ffffff';
    const cell = 22;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, COLS * cell, ROWS * cell);

    // Grid
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        ctx.fillStyle = this.state.board[r][c] || surface;
        ctx.beginPath();
        ctx.roundRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2, 4);
        ctx.fill();
      }
    }

    const cur = this.state.current;
    if (cur && !this.state.gameOver) {
      // Ghost piece
      let ghostR = cur.r;
      while (this._valid(cur.shape, ghostR + 1, cur.c)) ghostR++;
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = cur.color;
      for (let r = 0; r < cur.shape.length; r++) {
        for (let c = 0; c < cur.shape[r].length; c++) {
          if (cur.shape[r][c]) {
            ctx.beginPath();
            ctx.roundRect((cur.c + c) * cell + 1, (ghostR + r) * cell + 1, cell - 2, cell - 2, 4);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;

      // Active piece
      ctx.fillStyle = cur.color;
      for (let r = 0; r < cur.shape.length; r++) {
        for (let c = 0; c < cur.shape[r].length; c++) {
          if (cur.shape[r][c]) {
            ctx.beginPath();
            ctx.roundRect((cur.c + c) * cell + 1, (cur.r + r) * cell + 1, cell - 2, cell - 2, 4);
            ctx.fill();
          }
        }
      }
    }
  }
}
