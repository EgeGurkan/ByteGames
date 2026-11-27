import { Storage } from '../storage.js';

// 15x15 classic maze: # = wall, . = pellet, o = power pellet, ' ' = empty
const MAZE_TEMPLATE = [
  '###############',
  '#o.....#.....o#',
  '#.##.#.#.#.##.#',
  '#.............#',
  '#.##.#...#.##.#',
  '#....#...#....#',
  '####.# # #.####',
  '   #..   ..#   ',
  '####.#####.####',
  '#......#......#',
  '#.##.#.#.#.##.#',
  '#o...#...#...o#',
  '#.##.#####.##.#',
  '#.............#',
  '###############',
];

const GHOST_COLORS = ['#f27474', '#54b7e0', '#f09349', '#eb6c8b'];

export class PacmanGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'pacman';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.timer = null;
    this.pointerStart = null;
    this._onKey = this._onKey.bind(this);
  }

  init() {
    this.buildDOM();
    this.reset(1);
    window.addEventListener('keydown', this._onKey);
  }

  destroy() {
    clearInterval(this.timer);
    window.removeEventListener('keydown', this._onKey);
  }

  reset(level = 1, keepScore = false) {
    this.rows = MAZE_TEMPLATE.length;
    this.cols = MAZE_TEMPLATE[0].length;
    this.grid = MAZE_TEMPLATE.map((r) => r.split(''));
    this.level = level;
    if (!keepScore) {
      this.score = 0;
      this.lives = 3;
    }
    this.frightTimer = 0;
    this.over = false;
    this.mouthOpen = true;
    this._resetPositions();
    this.updateHUD();
    this._draw();

    clearInterval(this.timer);
    const tickMs = Math.max(130, 210 - (level - 1) * 15);
    this.timer = setInterval(() => this._tick(), tickMs);
  }

  _resetPositions() {
    this.player = { r: 13, c: 7, dr: 0, dc: 0, nextDr: 0, nextDc: 0 };
    this.ghosts = [
      { r: 7, c: 6, dr: 0, dc: -1, color: GHOST_COLORS[0] },
      { r: 7, c: 7, dr: -1, dc: 0, color: GHOST_COLORS[1] },
      { r: 7, c: 8, dr: 0, dc: 1, color: GHOST_COLORS[2] },
      { r: 5, c: 7, dr: 0, dc: -1, color: GHOST_COLORS[3] },
    ];
  }

  setDir(dr, dc) {
    if (this.over) return;
    this.player.nextDr = dr;
    this.player.nextDc = dc;
  }

  _onKey(e) {
    if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); this.setDir(-1, 0); }
    else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); this.setDir(1, 0); }
    else if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); this.setDir(0, -1); }
    else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); this.setDir(0, 1); }
  }

  _canMove(r, c) {
    const nc = (c + this.cols) % this.cols;
    if (r < 0 || r >= this.rows) return false;
    return this.grid[r][nc] !== '#';
  }

  _tick() {
    if (this.over) return;
    this.mouthOpen = !this.mouthOpen;
    if (this.frightTimer > 0) this.frightTimer--;

    const p = this.player;
    if (this._canMove(p.r + p.nextDr, p.c + p.nextDc)) {
      p.dr = p.nextDr;
      p.dc = p.nextDc;
    }
    if (this._canMove(p.r + p.dr, p.c + p.dc)) {
      p.r += p.dr;
      p.c = (p.c + p.dc + this.cols) % this.cols;
    }

    // Eat pellet
    const tile = this.grid[p.r][p.c];
    if (tile === '.') {
      this.grid[p.r][p.c] = ' ';
      this.score += 10;
      this.ui.sound?.tap();
    } else if (tile === 'o') {
      this.grid[p.r][p.c] = ' ';
      this.score += 50;
      this.frightTimer = 32;
      this.ui.sound?.clear(1);
    }

    if (this._checkGhostHit()) return;

    // Move ghosts
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const g of this.ghosts) {
      const valid = dirs.filter(([dr, dc]) => {
        if (dr === -g.dr && dc === -g.dc) return false;
        return this._canMove(g.r + dr, g.c + dc);
      });
      const choices = valid.length ? valid : dirs.filter(([dr, dc]) => this._canMove(g.r + dr, g.c + dc));
      if (choices.length) {
        // Smart chase when normal, flee when frightened
        choices.sort((a, b) => {
          const da = Math.hypot(g.r + a[0] - p.r, g.c + a[1] - p.c);
          const db = Math.hypot(g.r + b[0] - p.r, g.c + b[1] - p.c);
          return this.frightTimer > 0 ? db - da : da - db;
        });
        const pick = Math.random() < 0.72 ? choices[0] : choices[Math.floor(Math.random() * choices.length)];
        g.dr = pick[0];
        g.dc = pick[1];
        g.r += g.dr;
        g.c = (g.c + g.dc + this.cols) % this.cols;
      }
    }

    if (this._checkGhostHit()) return;

    // Check stage clear
    const remaining = this.grid.some((row) => row.includes('.') || row.includes('o'));
    if (!remaining) {
      this.ui.sound?.win();
      this.ui.showToast(`Seviye ${this.level + 1}!`);
      this.reset(this.level + 1, true);
      return;
    }

    Storage.setHighScore(this.id, this.score);
    this.updateHUD();
    this._draw();
  }

  _checkGhostHit() {
    for (const g of this.ghosts) {
      if (g.r === this.player.r && g.c === this.player.c) {
        if (this.frightTimer > 0) {
          this.score += 200;
          g.r = 7;
          g.c = 7;
          this.ui.sound?.merge(16);
        } else {
          this.lives -= 1;
          this.ui.sound?.error();
          if (this.lives <= 0) {
            this.over = true;
            clearInterval(this.timer);
            Storage.setHighScore(this.id, this.score);
            this.updateHUD();
            this._draw();
            this.ui.showResultModal({
              title: 'Oyun Bitti!',
              subtitle: `Skorun: ${this.score} • En Yüksek: ${Storage.getHighScore(this.id)}`,
              primaryLabel: 'Tekrar Oyna',
              onPrimary: () => this.reset(1, false),
            });
            return true;
          }
          this._resetPositions();
          this.updateHUD();
          this._draw();
          return true;
        }
      }
    }
    return false;
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue('--bg').trim() || '#111a21';
    const accent = cs.getPropertyValue('--accent').trim() || '#3aa8db';
    const text = cs.getPropertyValue('--text').trim() || '#ffffff';
    const cell = 24;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.cols * cell, this.rows * cell);

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const ch = this.grid[r][c];
        if (ch === '#') {
          ctx.fillStyle = accent;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.roundRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4, 5);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (ch === '.') {
          ctx.fillStyle = text;
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.arc(c * cell + cell / 2, r * cell + cell / 2, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (ch === 'o') {
          ctx.fillStyle = '#f7c948';
          ctx.beginPath();
          ctx.arc(c * cell + cell / 2, r * cell + cell / 2, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Player
    const px = this.player.c * cell + cell / 2;
    const py = this.player.r * cell + cell / 2;
    let baseAngle = 0;
    if (this.player.dc === -1) baseAngle = Math.PI;
    else if (this.player.dr === -1) baseAngle = -Math.PI / 2;
    else if (this.player.dr === 1) baseAngle = Math.PI / 2;
    const mouth = this.mouthOpen ? 0.42 : 0.08;
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 9.5, baseAngle + mouth, baseAngle + Math.PI * 2 - mouth);
    ctx.closePath();
    ctx.fill();

    // Ghosts
    for (const g of this.ghosts) {
      const gx = g.c * cell + cell / 2;
      const gy = g.r * cell + cell / 2;
      ctx.fillStyle = this.frightTimer > 0 ? '#4d79ff' : g.color;
      ctx.beginPath();
      ctx.arc(gx, gy - 1, 9, Math.PI, 0);
      ctx.lineTo(gx + 9, gy + 8);
      ctx.lineTo(gx - 9, gy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(gx - 3, gy - 2, 2.3, 0, Math.PI * 2);
      ctx.arc(gx + 3, gy - 2, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  updateHUD() {
    this.hudEl.querySelector('#pac-score').textContent = this.score;
    this.hudEl.querySelector('#pac-lives').textContent = '♥'.repeat(Math.max(0, this.lives));
    this.hudEl.querySelector('#pac-best').textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SKOR</span><span class="hud-value" id="pac-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">CAN</span><span class="hud-value" id="pac-lives" style="color:var(--danger)">♥♥♥</span></div>
      <div class="hud-pill"><span class="hud-label">REKOR</span><span class="hud-value" id="pac-best">0</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="pac-wrap">
        <canvas id="pac-canvas" width="360" height="360" class="arcade-canvas"></canvas>
        <div class="dpad-cross">
          <button class="dpad-btn" id="pac-u" type="button">▲</button>
          <div class="dpad-mid">
            <button class="dpad-btn" id="pac-l" type="button">◀</button>
            <button class="dpad-btn" id="pac-d" type="button">▼</button>
            <button class="dpad-btn" id="pac-r" type="button">▶</button>
          </div>
        </div>
      </div>
    `;
    this.canvas = this.stageEl.querySelector('#pac-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.stageEl.querySelector('#pac-u').addEventListener('click', () => this.setDir(-1, 0));
    this.stageEl.querySelector('#pac-d').addEventListener('click', () => this.setDir(1, 0));
    this.stageEl.querySelector('#pac-l').addEventListener('click', () => this.setDir(0, -1));
    this.stageEl.querySelector('#pac-r').addEventListener('click', () => this.setDir(0, 1));

    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerStart = { x: e.clientX, y: e.clientY };
    });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.pointerStart) return;
      const dx = e.clientX - this.pointerStart.x;
      const dy = e.clientY - this.pointerStart.y;
      this.pointerStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) this.setDir(0, dx > 0 ? 1 : -1);
      else this.setDir(dy > 0 ? 1 : -1, 0);
    });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="pac-restart" type="button" title="Yeniden Başla">${this.ui.toolbarIcons.restart}</button>
    `;
    this.toolbarEl.querySelector('#pac-restart').addEventListener('click', () => this.reset(1, false));
  }
}
