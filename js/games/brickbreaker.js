import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Multi-Ball Aim & Volley Bricks Breaker (Ballz-style)
const BB_COLS = 7;
const BB_COLORS = ['#54b7e0', '#56c271', '#f7c948', '#f09349', '#f27474', '#a579d6'];

export class BrickBreakerGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'brickbreaker';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this.aimAngle = null;
  }

  init() {
    this.buildDOM();
    this.reset();
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
  }

  reset() {
    this.W = 350;
    this.H = 490;
    this.cellW = this.W / BB_COLS; // 50px
    this.cellH = 38;
    this.floorY = this.H - 28;
    this.launchX = this.W / 2;
    this.nextLaunchX = null;
    this.ballCount = 1;
    this.extraBallsQueued = 0;
    this.wave = 1;
    this.score = 0;
    this.bricks = [];
    this.orbs = [];
    this.balls = [];
    this.firing = false;
    this.fireQueue = 0;
    this.fireTimer = 0;
    this.fireVx = 0;
    this.fireVy = 0;
    this.fastForward = 1;
    this.over = false;

    this._spawnRow();
    this.updateHUD();
  }

  _spawnRow() {
    // Shift existing down
    for (const b of this.bricks) b.row += 1;
    for (const o of this.orbs) o.row += 1;

    // Check loss (row >= 10 reaches floor!)
    if (this.bricks.some((b) => b.row >= 10)) {
      this.over = true;
      Storage.setHighScore(this.id, this.score);
      this.ui.sound?.lose();
      this.ui.showResultModal({
        title: I18n.t('Tuğlalar Zemine Ulaştı!', 'Bricks Reached the Floor!'),
        subtitle: `${I18n.t('Dalga', 'Wave')}: ${this.wave} • ${I18n.t('Skor', 'Score')}: ${this.score}`,
        primaryLabel: I18n.t('Tekrar Oyna', 'Play Again'),
        onPrimary: () => this.reset(),
      });
      return;
    }

    // Spawn +1 ball orb in 1 random column
    const cols = [0, 1, 2, 3, 4, 5, 6];
    for (let i = cols.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cols[i], cols[j]] = [cols[j], cols[i]];
    }
    this.orbs.push({ col: cols[0], row: 1, taken: false });

    const brickCnt = 2 + Math.floor(Math.random() * 4);
    for (let i = 1; i <= brickCnt; i++) {
      const hp = Math.random() < 0.22 ? this.wave * 2 : this.wave;
      this.bricks.push({ col: cols[i], row: 1, hp, maxHp: hp });
    }
  }

  fireAtAngle(angle) {
    if (this.firing || this.over) return;
    // Clamp angle upward (-PI+0.18 .. -0.18)
    const clamped = Math.max(-Math.PI + 0.18, Math.min(-0.18, angle));
    const speed = 520;
    this.fireVx = Math.cos(clamped) * speed;
    this.fireVy = Math.sin(clamped) * speed;
    this.fireQueue = this.ballCount;
    this.fireTimer = 0;
    this.firing = true;
    this.nextLaunchX = null;
    this.fastForward = 1;
    this.ui.sound?.tap();
  }

  _loop(now) {
    const dt = Math.min(0.03, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const steps = 2 * this.fastForward;
    for (let s = 0; s < steps; s++) this._update((dt * this.fastForward) / steps);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    if (!this.firing || this.over) return;

    if (this.fireQueue > 0) {
      this.fireTimer -= dt;
      if (this.fireTimer <= 0) {
        this.fireTimer = 0.065;
        this.fireQueue -= 1;
        this.balls.push({ x: this.launchX, y: this.floorY - 7, vx: this.fireVx, vy: this.fireVy, r: 6.5 });
      }
    }

    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Prevent shallow horizontal loops
      if (Math.abs(b.vy) < 45) b.vy = (b.vy >= 0 ? 1 : -1) * 55;

      if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); }
      if (b.x + b.r > this.W) { b.x = this.W - b.r; b.vx = -Math.abs(b.vx); }
      if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); }

      // Collect +1 ball orbs
      for (const o of this.orbs) {
        if (o.taken) continue;
        const ox = o.col * this.cellW + this.cellW / 2;
        const oy = o.row * this.cellH + this.cellH / 2;
        if (Math.hypot(b.x - ox, b.y - oy) < b.r + 10) {
          o.taken = true;
          this.extraBallsQueued += 1;
          this.ui.sound?.place();
        }
      }

      // Collide with bricks
      for (let k = this.bricks.length - 1; k >= 0; k--) {
        const brk = this.bricks[k];
        const bx0 = brk.col * this.cellW + 2;
        const by0 = brk.row * this.cellH + 2;
        const bw = this.cellW - 4;
        const bh = this.cellH - 4;
        const cx = Math.max(bx0, Math.min(b.x, bx0 + bw));
        const cy = Math.max(by0, Math.min(b.y, by0 + bh));
        const dx = b.x - cx, dy = b.y - cy;
        if (dx * dx + dy * dy < b.r * b.r) {
          if (Math.abs(dx) > Math.abs(dy)) {
            b.vx *= -1;
            b.x += Math.sign(dx || 1) * 2;
          } else {
            b.vy *= -1;
            b.y += Math.sign(dy || 1) * 2;
          }
          brk.hp -= 1;
          this.score += 1;
          if (brk.hp <= 0) {
            this.bricks.splice(k, 1);
            this.score += 5;
            this.ui.sound?.merge(8);
          } else {
            this.ui.sound?.tap();
          }
          break;
        }
      }

      // Hit floor -> land!
      if (b.y + b.r >= this.floorY && b.vy > 0) {
        if (this.nextLaunchX === null) {
          this.nextLaunchX = Math.max(20, Math.min(this.W - 20, b.x));
        }
        this.balls.splice(i, 1);
      }
    }

    this.orbs = this.orbs.filter((o) => !o.taken && o.row < 10);

    // End of volley
    if (this.fireQueue === 0 && this.balls.length === 0) {
      this.firing = false;
      this.fastForward = 1;
      if (this.nextLaunchX !== null) this.launchX = this.nextLaunchX;
      this.ballCount += this.extraBallsQueued;
      this.extraBallsQueued = 0;
      this.wave += 1;
      Storage.setHighScore(this.id, this.score);
      this._spawnRow();
      this.updateHUD();
    }
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue('--bg').trim() || '#111a21';
    const surface = cs.getPropertyValue('--surface').trim() || '#1c2933';
    const text = cs.getPropertyValue('--text').trim() || '#ffffff';
    const accent = cs.getPropertyValue('--accent').trim() || '#3aa8db';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Floor line
    ctx.strokeStyle = surface;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, this.floorY);
    ctx.lineTo(this.W, this.floorY);
    ctx.stroke();

    // Bricks
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 13px system-ui, sans-serif';
    for (const brk of this.bricks) {
      const x = brk.col * this.cellW + 3;
      const y = brk.row * this.cellH + 3;
      const cIdx = Math.min(BB_COLORS.length - 1, Math.floor((brk.hp - 1) / 3));
      ctx.fillStyle = BB_COLORS[cIdx];
      ctx.beginPath();
      ctx.roundRect(x, y, this.cellW - 6, this.cellH - 6, 7);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(brk.hp), x + (this.cellW - 6) / 2, y + (this.cellH - 6) / 2);
    }

    // +1 Ball Orbs
    for (const o of this.orbs) {
      const ox = o.col * this.cellW + this.cellW / 2;
      const oy = o.row * this.cellH + this.cellH / 2;
      ctx.strokeStyle = '#56c271';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ox, oy, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#56c271';
      ctx.beginPath();
      ctx.arc(ox, oy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Aim Laser Sight
    if (!this.firing && this.aimAngle !== null) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.launchX, this.floorY - 7);
      ctx.lineTo(
        this.launchX + Math.cos(this.aimAngle) * 280,
        this.floorY - 7 + Math.sin(this.aimAngle) * 280
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Launch indicator
    if (!this.firing) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(this.launchX, this.floorY - 7, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = text;
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.fillText(`×${this.ballCount}`, this.launchX, this.floorY + 14);
    }

    // Active flying balls
    ctx.fillStyle = accent;
    for (const b of this.balls) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  updateHUD() {
    this.hudEl.querySelector('#bb-score').textContent = this.score;
    this.hudEl.querySelector('#bb-balls').textContent = `×${this.ballCount}`;
    this.hudEl.querySelector('#bb-best').textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SKOR', 'SCORE')}</span><span class="hud-value" id="bb-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('TOP', 'BALLS')}</span><span class="hud-value" id="bb-balls">×1</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('REKOR', 'BEST')}</span><span class="hud-value" id="bb-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="bb-canvas" width="350" height="490" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#bb-canvas');
    this.ctx = this.canvas.getContext('2d');

    const calcAngle = (e) => {
      const r = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * this.W;
      const y = ((e.clientY - r.top) / r.height) * this.H;
      let a = Math.atan2(y - (this.floorY - 7), x - this.launchX);
      if (a > 0) a = -Math.PI / 2;
      return Math.max(-Math.PI + 0.18, Math.min(-0.18, a));
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.firing) { this.fastForward = 3; return; }
      this.aimAngle = calcAngle(e);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.aimAngle !== null && !this.firing) this.aimAngle = calcAngle(e);
    });
    this.canvas.addEventListener('pointerup', () => {
      if (this.aimAngle !== null && !this.firing) {
        const a = this.aimAngle;
        this.aimAngle = null;
        this.fireAtAngle(a);
      }
    });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="bb-restart" type="button">${this.ui.toolbarIcons.restart}</button>
      <button class="hud-tag" id="bb-ff" type="button">⏩ 3×</button>
    `;
    this.toolbarEl.querySelector('#bb-restart').addEventListener('click', () => this.reset());
    this.toolbarEl.querySelector('#bb-ff').addEventListener('click', () => {
      if (this.firing) this.fastForward = this.fastForward === 1 ? 3 : 1;
    });
  }
}
