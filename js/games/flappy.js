import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

export class FlappyGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'flappy';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this.lastTime = 0;
    this._onKey = this._onKey.bind(this);
  }

  init() {
    this.buildDOM();
    this.reset(false);
    window.addEventListener('keydown', this._onKey);
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this._onKey);
  }

  reset(autoStart = false) {
    this.W = 360;
    this.H = 500;
    this.bird = { x: 96, y: 230, vy: 0, r: 14 };
    this.pipes = [];
    this.clouds = [
      { x: 64, y: 92, s: 1.0 },
      { x: 248, y: 138, s: 0.88 },
      { x: 168, y: 64, s: 0.72 },
    ];
    this.score = 0;
    this.phase = autoStart ? 'playing' : 'ready';
    this.spawnTimer = 0;
    this.groundX = 0;
    this.updateHUD();
  }

  flap() {
    if (this.phase === 'over') {
      this.reset(true);
      this.bird.vy = -315;
      this.ui.sound?.tap();
      return;
    }
    if (this.phase === 'ready') this.phase = 'playing';
    this.bird.vy = -315;
    this.ui.sound?.tap();
  }

  _onKey(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      this.flap();
    }
  }

  _getColors() {
    const cs = getComputedStyle(document.documentElement);
    return {
      bg: cs.getPropertyValue('--bg').trim() || '#ffffff',
      surface: cs.getPropertyValue('--surface').trim() || '#e8eaed',
      surface2: cs.getPropertyValue('--surface-2').trim() || '#d6dae0',
      accent: cs.getPropertyValue('--accent').trim() || '#6f8ec4',
      text: cs.getPropertyValue('--text').trim() || '#2e3440',
      muted: cs.getPropertyValue('--text-muted').trim() || '#7b8494',
      danger: cs.getPropertyValue('--danger').trim() || '#e05a5a',
    };
  }

  _loop(now) {
    const dt = Math.min(0.035, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    const speed = 135 + Math.min(85, this.score * 2.5);
    if (this.phase !== 'over') {
      for (const cl of this.clouds) {
        cl.x -= speed * 0.16 * dt;
        if (cl.x < -75) cl.x = this.W + 55;
      }
    }
    if (this.phase === 'ready') {
      this.bird.y = 230 + Math.sin(performance.now() / 240) * 8;
      this.groundX = (this.groundX - speed * 0.5 * dt) % 24;
      return;
    }
    if (this.phase !== 'playing') return;

    this.groundX = (this.groundX - speed * dt) % 24;
    this.bird.vy += 940 * dt;
    this.bird.y += this.bird.vy * dt;

    this.spawnTimer += dt;
    if (this.spawnTimer >= 1.48) {
      this.spawnTimer = 0;
      const gap = Math.max(114, 146 - this.score * 0.7);
      const minTop = 58;
      const maxTop = this.H - 64 - gap - 58;
      const topH = minTop + Math.random() * Math.max(20, maxTop - minTop);
      this.pipes.push({ x: this.W + 30, w: 54, topH, gap, passed: false });
    }

    for (let i = this.pipes.length - 1; i >= 0; i--) {
      const p = this.pipes[i];
      p.x -= speed * dt;
      if (!p.passed && p.x + p.w < this.bird.x) {
        p.passed = true;
        this.score += 1;
        Storage.setHighScore(this.id, this.score);
        this.ui.sound?.place();
        this.updateHUD();
      }
      const bx = this.bird.x, by = this.bird.y, br = this.bird.r - 2;
      if (bx + br > p.x && bx - br < p.x + p.w) {
        if (by - br < p.topH || by + br > p.topH + p.gap) {
          this._gameOver();
          return;
        }
      }
      if (p.x + p.w < -20) this.pipes.splice(i, 1);
    }

    if (this.bird.y + this.bird.r >= this.H - 44 || this.bird.y - this.bird.r <= 0) {
      this._gameOver();
    }
  }

  _gameOver() {
    this.phase = 'over';
    Storage.setHighScore(this.id, this.score);
    this.updateHUD();
    this.ui.sound?.lose();
  }

  // Draw a clean, artifact-free fluffy cloud using independent subpaths
  _drawCloud(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = color;

    // Flat rounded cloud base
    ctx.beginPath();
    ctx.roundRect(-34, -4, 68, 20, 10);
    ctx.fill();

    // Three separate circular puffs (each with its own beginPath so zero chord artifacts!)
    for (const [px, py, pr] of [[-18, -4, 15], [2, -11, 20], [20, -3, 14]]) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _draw() {
    const ctx = this.ctx;
    const c = this._getColors();
    const { W, H } = this;

    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, W, H);

    // Clean fluffy clouds
    for (const cl of this.clouds) {
      this._drawCloud(ctx, cl.x, cl.y, cl.s, c.surface);
    }

    // Pipes
    for (const p of this.pipes) {
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.roundRect(p.x, -10, p.w, p.topH + 10, [0, 0, 10, 10]);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(p.x - 4, p.topH - 18, p.w + 8, 18, 6);
      ctx.fill();

      const botY = p.topH + p.gap;
      ctx.beginPath();
      ctx.roundRect(p.x, botY, p.w, H - 44 - botY + 10, [10, 10, 0, 0]);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(p.x - 4, botY, p.w + 8, 18, 6);
      ctx.fill();
    }

    // Ground
    ctx.fillStyle = c.surface2;
    ctx.fillRect(0, H - 44, W, 44);
    ctx.fillStyle = c.accent;
    ctx.globalAlpha = 0.25;
    for (let x = this.groundX; x < W + 24; x += 24) {
      ctx.fillRect(x, H - 44, 12, 8);
    }
    ctx.globalAlpha = 1;

    // Bird
    ctx.save();
    ctx.translate(this.bird.x, this.bird.y);
    const angle = Math.max(-0.45, Math.min(1.1, this.bird.vy / 420));
    ctx.rotate(angle);
    ctx.fillStyle = this.phase === 'over' ? c.danger : '#f7b731';
    ctx.beginPath();
    ctx.arc(0, 0, this.bird.r, 0, Math.PI * 2);
    ctx.fill();
    // Wing
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.ellipse(-4, 2, 7, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5, -4, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e2436';
    ctx.beginPath();
    ctx.arc(6.5, -4, 2, 0, Math.PI * 2);
    ctx.fill();
    // Beak
    ctx.fillStyle = '#eb5e28';
    ctx.beginPath();
    ctx.moveTo(11, -1);
    ctx.lineTo(19, 2);
    ctx.lineTo(11, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Overlay prompt
    if (this.phase === 'ready' || this.phase === 'over') {
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 124, H / 2 - 54, 248, 108, 16);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '800 21px system-ui, sans-serif';
      ctx.fillText(
        this.phase === 'ready' ? I18n.t('Uçmak İçin Dokun', 'Tap to Fly') : I18n.t('Oyun Bitti!', 'Game Over!'),
        W / 2,
        H / 2 - 12
      );
      ctx.font = '600 13.5px system-ui, sans-serif';
      ctx.fillText(
        this.phase === 'ready'
          ? I18n.t('Dokun veya Boşluk tuşuna bas', 'Tap or press Space')
          : `${I18n.t('Skor', 'Score')}: ${this.score} • ${I18n.t('Tekrar için dokun', 'Tap to retry')}`,
        W / 2,
        H / 2 + 22
      );
    }
  }

  updateHUD() {
    const s = this.hudEl.querySelector('#flp-score');
    const b = this.hudEl.querySelector('#flp-best');
    if (s) s.textContent = this.score;
    if (b) b.textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SKOR', 'SCORE')}</span><span class="hud-value" id="flp-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('EN YÜKSEK', 'BEST')}</span><span class="hud-value" id="flp-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="flp-canvas" width="360" height="500" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#flp-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.flap();
    });
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="flp-restart" type="button" title="Yeniden Başla">${this.ui.toolbarIcons.restart}</button>
    `;
    this.toolbarEl.querySelector('#flp-restart').addEventListener('click', () => {
      this.reset(false);
      this.ui.sound?.tap();
    });
  }
}
