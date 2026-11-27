import { Storage } from '../storage.js';

// 3-Ball Carom Billiards (3 Top Bilardo): No pockets! Hit BOTH Yellow and Red balls in a single shot to score!
export class Pool3BallGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'pool3ball';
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
    this.cue = { x: 160, y: 365, vx: 0, vy: 0, r: 11, color: '#ffffff', tag: 'cue' };
    this.yellow = { x: 115, y: 150, vx: 0, vy: 0, r: 11, color: '#f7c948', tag: 'yellow' };
    this.red = { x: 205, y: 150, vx: 0, vy: 0, r: 11, color: '#e05a5a', tag: 'red' };
    this.balls = [this.cue, this.yellow, this.red];
    this.score = 0;
    this.streak = 0;
    this.moving = false;
    this.hitYellow = false;
    this.hitRed = false;
    this.cushions = 0;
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
    for (const b of this.balls) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= Math.pow(0.35, dt);
      b.vy *= Math.pow(0.35, dt);
      if (Math.hypot(b.vx, b.vy) < 7) { b.vx = 0; b.vy = 0; }
      else anyMoving = true;

      let bounced = false;
      if (b.x - b.r < 18) { b.x = 18 + b.r; b.vx = Math.abs(b.vx) * 0.9; bounced = true; }
      if (b.x + b.r > this.W - 18) { b.x = this.W - 18 - b.r; b.vx = -Math.abs(b.vx) * 0.9; bounced = true; }
      if (b.y - b.r < 18) { b.y = 18 + b.r; b.vy = Math.abs(b.vy) * 0.9; bounced = true; }
      if (b.y + b.r > this.H - 18) { b.y = this.H - 18 - b.r; b.vy = -Math.abs(b.vy) * 0.9; bounced = true; }
      if (bounced && b.tag === 'cue') this.cushions += 1;
    }

    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 3; j++) {
        const a = this.balls[i], b = this.balls[j];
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
            const imp = -1.94 * vn * 0.5;
            a.vx -= imp * nx; a.vy -= imp * ny;
            b.vx += imp * nx; b.vy += imp * ny;
            this.ui.sound?.tap();
            if (a.tag === 'cue' || b.tag === 'cue') {
              const other = a.tag === 'cue' ? b.tag : a.tag;
              if (other === 'yellow') this.hitYellow = true;
              if (other === 'red') this.hitRed = true;
            }
          }
        }
      }
    }

    if (this.moving && !anyMoving) {
      this.moving = false;
      if (this.hitYellow && this.hitRed) {
        const pts = this.cushions >= 3 ? 3 : 1;
        this.score += pts;
        this.streak += 1;
        Storage.setHighScore(this.id, this.score);
        this.ui.sound?.clear(pts);
        this.ui.showToast(pts === 3 ? '3 BANT KARAMBOL! +3 Sayı' : 'KARAMBOL! +1 Sayı', 1400);
      } else {
        this.streak = 0;
      }
      this.updateHUD();
    }
  }

  _draw() {
    const ctx = this.ctx;
    ctx.fillStyle = '#4a2e1a';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#1b5a8a';
    ctx.fillRect(16, 16, this.W - 32, this.H - 32);

    // Table spots
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (const [sx, sy] of [[160, 120], [160, 240], [160, 360]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of this.balls) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.beginPath();
      ctx.arc(b.x - 3, b.y - 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.drag && !this.moving) {
      const dx = this.cue.x - this.drag.x, dy = this.cue.y - this.drag.y;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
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
    this.hudEl.querySelector('#p3-score').textContent = this.score;
    this.hudEl.querySelector('#p3-streak').textContent = this.streak;
    this.hudEl.querySelector('#p3-best').textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SAYI</span><span class="hud-value" id="p3-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">SERİ</span><span class="hud-value" id="p3-streak">0</span></div>
      <div class="hud-pill"><span class="hud-label">REKOR</span><span class="hud-value" id="p3-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="p3-canvas" width="320" height="480" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#p3-canvas');
    this.ctx = this.canvas.getContext('2d');
    const getPos = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * this.W, y: ((e.clientY - r.top) / r.height) * this.H };
    };
    this.canvas.addEventListener('pointerdown', (e) => { if (!this.moving) this.drag = getPos(e); });
    this.canvas.addEventListener('pointermove', (e) => { if (this.drag) this.drag = getPos(e); });
    this.canvas.addEventListener('pointerup', () => {
      if (!this.drag || this.moving) { this.drag = null; return; }
      const dx = this.cue.x - this.drag.x, dy = this.cue.y - this.drag.y;
      this.drag = null;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        const power = Math.min(760, dist * 5.8);
        this.cue.vx = (dx / dist) * power;
        this.cue.vy = (dy / dist) * power;
        this.hitYellow = false;
        this.hitRed = false;
        this.cushions = 0;
        this.moving = true;
        this.ui.sound?.place();
      }
    });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="p3-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#p3-restart').addEventListener('click', () => this.reset());
  }
}
