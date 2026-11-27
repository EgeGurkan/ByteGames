import { Storage } from '../storage.js';

// 6-Pocket 8-Ball Billiards (Bilardo)
const POOL_COLORS = ['#f7c948', '#3b82c4', '#e05a5a', '#7c5cbf', '#f09349', '#3ea35e', '#a83246', '#1e2436'];

export class PoolGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'pool';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this.drag = null;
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
    this.W = 320;
    this.H = 480;
    this.pockets = [
      [18, 18], [302, 18],
      [14, 240], [306, 240],
      [18, 462], [302, 462],
    ];
    this.cue = { x: 160, y: 370, vx: 0, vy: 0, r: 9.5, color: '#ffffff', isCue: true, potted: false };
    this.balls = [this.cue];
    let idx = 0;
    // 10-ball crisp triangle rack
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col <= row; col++) {
        const bx = 160 + (col - row / 2) * 20.5;
        const by = 145 - row * 18;
        this.balls.push({
          x: bx, y: by, vx: 0, vy: 0, r: 9.5,
          color: POOL_COLORS[idx % POOL_COLORS.length],
          isCue: false, potted: false,
        });
        idx++;
      }
    }
    this.pottedCount = 0;
    this.shots = 0;
    this.moving = false;
    this.updateHUD();
  }

  _loop(now) {
    const dt = Math.min(0.028, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    let anyMoving = false;
    const active = this.balls.filter((b) => !b.potted);

    for (const b of active) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= Math.pow(0.32, dt);
      b.vy *= Math.pow(0.32, dt);
      if (Math.hypot(b.vx, b.vy) < 7) { b.vx = 0; b.vy = 0; }
      else anyMoving = true;

      // Pockets check
      for (const [px, py] of this.pockets) {
        if (Math.hypot(b.x - px, b.y - py) < 17) {
          if (b.isCue) {
            b.x = 160; b.y = 370; b.vx = 0; b.vy = 0;
            this.ui.sound?.error();
            this.ui.showToast('Faul! Beyaz top sıfırlandı', 1100);
          } else {
            b.potted = true;
            b.vx = 0; b.vy = 0;
            this.pottedCount += 1;
            Storage.setHighScore(this.id, this.pottedCount * 10);
            this.ui.sound?.clear(1);
            this.updateHUD();
          }
          break;
        }
      }

      if (b.potted) continue;
      if (b.x - b.r < 18) { b.x = 18 + b.r; b.vx = Math.abs(b.vx) * 0.86; }
      if (b.x + b.r > this.W - 18) { b.x = this.W - 18 - b.r; b.vx = -Math.abs(b.vx) * 0.86; }
      if (b.y - b.r < 18) { b.y = 18 + b.r; b.vy = Math.abs(b.vy) * 0.86; }
      if (b.y + b.r > this.H - 18) { b.y = this.H - 18 - b.r; b.vy = -Math.abs(b.vy) * 0.86; }
    }

    // Ball-Ball collisions
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i], b = active[j];
        if (a.potted || b.potted) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minD = a.r + b.r;
        if (dist > 0 && dist < minD) {
          const nx = dx / dist, ny = dy / dist;
          const ov = (minD - dist) * 0.5;
          a.x -= nx * ov; a.y -= ny * ov;
          b.x += nx * ov; b.y += ny * ov;
          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vn < 0) {
            const imp = -1.92 * vn * 0.5;
            a.vx -= imp * nx; a.vy -= imp * ny;
            b.vx += imp * nx; b.vy += imp * ny;
            this.ui.sound?.tap();
          }
        }
      }
    }

    this.moving = anyMoving;
    if (!anyMoving && this.pottedCount === this.balls.length - 1) {
      this.pottedCount = -1;
      this.ui.showResultModal({
        title: 'Masa Temizlendi!',
        subtitle: `Toplam Vuruş: ${this.shots}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: 'Yeni Masa',
        onPrimary: () => this.reset(),
      });
    }
  }

  _draw() {
    const ctx = this.ctx;
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#1b6b45';
    ctx.fillRect(16, 16, this.W - 32, this.H - 32);

    ctx.fillStyle = '#111111';
    for (const [px, py] of this.pockets) {
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of this.balls) {
      if (b.potted) continue;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(b.x - 3, b.y - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.drag && !this.moving) {
      const dx = this.cue.x - this.drag.x, dy = this.cue.y - this.drag.y;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(this.cue.x, this.cue.y);
      ctx.lineTo(this.cue.x + dx * 2, this.cue.y + dy * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  updateHUD() {
    this.hudEl.querySelector('#pl-pot').textContent = `${Math.max(0, this.pottedCount)}/10`;
    this.hudEl.querySelector('#pl-shots').textContent = this.shots;
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">CEP</span><span class="hud-value" id="pl-pot">0/10</span></div>
      <div class="hud-pill"><span class="hud-label">VURUŞ</span><span class="hud-value" id="pl-shots">0</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="pl-canvas" width="320" height="480" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#pl-canvas');
    this.ctx = this.canvas.getContext('2d');
    const getPos = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * this.W, y: ((e.clientY - r.top) / r.height) * this.H };
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.moving) return;
      this.drag = getPos(e);
    });
    this.canvas.addEventListener('pointermove', (e) => { if (this.drag) this.drag = getPos(e); });
    this.canvas.addEventListener('pointerup', () => {
      if (!this.drag || this.moving) { this.drag = null; return; }
      const dx = this.cue.x - this.drag.x, dy = this.cue.y - this.drag.y;
      this.drag = null;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        const power = Math.min(720, dist * 5.6);
        this.cue.vx = (dx / dist) * power;
        this.cue.vy = (dy / dist) * power;
        this.shots += 1;
        this.moving = true;
        this.ui.sound?.place();
        this.updateHUD();
      }
    });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="pl-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#pl-restart').addEventListener('click', () => this.reset());
  }
}
