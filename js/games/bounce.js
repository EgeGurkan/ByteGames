import { Storage } from '../storage.js';

export class BounceUpGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'bounce';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this.keys = { left: false, right: false };
    this.pointerX = null;
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
  }

  init() {
    this.buildDOM();
    this.reset();
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }

  reset() {
    this.W = 360;
    this.H = 500;
    this.ball = { x: 180, y: 410, vx: 0, vy: -460, r: 12 };
    this.platforms = [];
    this.score = 0;
    this.maxClimb = 0;
    this.over = false;

    // Starting safe platform + generated platforms
    this.platforms.push({ x: 130, y: 448, w: 100, h: 12, type: 'normal', dir: 1 });
    for (let i = 1; i < 11; i++) {
      this._spawnPlatform(448 - i * 48);
    }
    this.updateHUD();
  }

  _spawnPlatform(y) {
    const w = Math.max(58, 80 - this.score * 0.04);
    const x = 14 + Math.random() * (this.W - w - 28);
    const roll = Math.random();
    let type = 'normal';
    if (this.score > 120 && roll < 0.22) type = 'moving';
    else if (roll > 0.86) type = 'boost';
    this.platforms.push({ x, y, w, h: 12, type, dir: Math.random() < 0.5 ? 1 : -1 });
  }

  _onKeyDown(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = true;
    if (this.over && (e.code === 'Space' || e.key === 'Enter')) this.reset();
  }

  _onKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = false;
  }

  _loop(now) {
    const dt = Math.min(0.035, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    if (this.over) return;

    // Horizontal steering
    if (this.pointerX !== null) {
      const diff = this.pointerX - this.ball.x;
      this.ball.vx = Math.max(-340, Math.min(340, diff * 7.5));
    } else if (this.keys.left) {
      this.ball.vx = -260;
    } else if (this.keys.right) {
      this.ball.vx = 260;
    } else {
      this.ball.vx *= 0.86;
    }

    this.ball.x += this.ball.vx * dt;
    if (this.ball.x < -this.ball.r) this.ball.x = this.W + this.ball.r;
    if (this.ball.x > this.W + this.ball.r) this.ball.x = -this.ball.r;

    // Gravity
    const prevY = this.ball.y;
    this.ball.vy += 980 * dt;
    this.ball.y += this.ball.vy * dt;

    // Moving platforms
    for (const p of this.platforms) {
      if (p.type === 'moving') {
        p.x += p.dir * 85 * dt;
        if (p.x < 10 || p.x + p.w > this.W - 10) p.dir *= -1;
      }
    }

    // Bounce only while falling
    if (this.ball.vy > 0) {
      for (const p of this.platforms) {
        if (
          this.ball.x + this.ball.r * 0.7 > p.x &&
          this.ball.x - this.ball.r * 0.7 < p.x + p.w &&
          prevY + this.ball.r <= p.y + 8 &&
          this.ball.y + this.ball.r >= p.y
        ) {
          this.ball.y = p.y - this.ball.r;
          if (p.type === 'boost') {
            this.ball.vy = -720;
            this.ui.sound?.clear(1);
          } else {
            this.ball.vy = -485;
            this.ui.sound?.tap();
          }
          break;
        }
      }
    }

    // Camera scroll upward
    if (this.ball.y < 210) {
      const shift = 210 - this.ball.y;
      this.ball.y = 210;
      this.maxClimb += shift;
      const newScore = Math.floor(this.maxClimb / 8);
      if (newScore > this.score) {
        this.score = newScore;
        Storage.setHighScore(this.id, this.score);
        this.updateHUD();
      }
      for (const p of this.platforms) p.y += shift;
    }

    // Recycle bottom platforms
    this.platforms = this.platforms.filter((p) => p.y < this.H + 20);
    while (this.platforms.length < 11) {
      const highestY = Math.min(...this.platforms.map((p) => p.y));
      this._spawnPlatform(highestY - (44 + Math.random() * 14));
    }

    // Fall out bottom
    if (this.ball.y - this.ball.r > this.H + 10) {
      this.over = true;
      this.ui.sound?.lose();
      Storage.setHighScore(this.id, this.score);
      this.updateHUD();
    }
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue('--bg').trim() || '#ffffff';
    const accent = cs.getPropertyValue('--accent').trim() || '#6f8ec4';
    const surface = cs.getPropertyValue('--surface').trim() || '#e8eaed';
    const success = cs.getPropertyValue('--success').trim() || '#45a86b';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Subtle height grid lines
    ctx.strokeStyle = surface;
    ctx.lineWidth = 1;
    const gridOff = this.maxClimb % 50;
    for (let y = gridOff; y < this.H; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.W, y);
      ctx.stroke();
    }

    // Platforms
    for (const p of this.platforms) {
      ctx.fillStyle = p.type === 'boost' ? success : p.type === 'moving' ? '#f09349' : accent;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      if (p.type === 'boost') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x + p.w / 2 - 10, p.y - 4, 20, 4);
      }
    }

    // Ball
    ctx.fillStyle = '#f27474';
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(this.ball.x - 4, this.ball.y - 4, 4, 0, Math.PI * 2);
    ctx.fill();

    if (this.over) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(this.W / 2 - 120, this.H / 2 - 52, 240, 104, 16);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText('Düştün!', this.W / 2, this.H / 2 - 10);
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillText(`Yükseklik: ${this.score} • Tekrar dokun`, this.W / 2, this.H / 2 + 22);
    }
  }

  updateHUD() {
    const s = this.hudEl.querySelector('#bnc-score');
    const b = this.hudEl.querySelector('#bnc-best');
    if (s) s.textContent = this.score;
    if (b) b.textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">YÜKSEKLİK</span><span class="hud-value" id="bnc-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">REKOR</span><span class="hud-value" id="bnc-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="bnc-canvas" width="360" height="500" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#bnc-canvas');
    this.ctx = this.canvas.getContext('2d');

    const updatePtr = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerX = ((e.clientX - rect.left) / rect.width) * this.W;
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.over) {
        this.reset();
        return;
      }
      updatePtr(e);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (e.buttons > 0 || e.pointerType === 'touch') updatePtr(e);
    });
    this.canvas.addEventListener('pointerup', () => {
      this.pointerX = null;
    });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="bnc-restart" type="button" title="Yeniden Başla">${this.ui.toolbarIcons.restart}</button>
    `;
    this.toolbarEl.querySelector('#bnc-restart').addEventListener('click', () => {
      this.reset();
      this.ui.sound?.tap();
    });
  }
}
