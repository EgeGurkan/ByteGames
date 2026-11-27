import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Single-Ball Paddle Catch & Bounce Bricks Breaker (Classic Breakout / Arkanoid!)
const PB_COLORS = ['#f27474', '#f09349', '#f7c948', '#56c271', '#54b7e0', '#a579d6'];

export class PaddleBreakerGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'paddlebreaker';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this.keys = { l: false, r: false };
    this._onKD = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') this.keys.l = true;
      if (e.key === 'ArrowRight' || e.key === 'd') this.keys.r = true;
      if (e.code === 'Space') { e.preventDefault(); this.launch(); }
    };
    this._onKU = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') this.keys.l = false;
      if (e.key === 'ArrowRight' || e.key === 'd') this.keys.r = false;
    };
  }

  init() {
    this.buildDOM();
    this.reset(1, false);
    window.addEventListener('keydown', this._onKD);
    window.addEventListener('keyup', this._onKU);
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this._onKD);
    window.removeEventListener('keyup', this._onKU);
  }

  reset(stage = 1, keepScore = false) {
    this.W = 360;
    this.H = 490;
    this.stage = stage;
    if (!keepScore) {
      this.score = 0;
      this.lives = 3;
    }
    this.over = false;
    this.paddle = { x: 180, y: 452, w: 88, h: 13 };
    this.wideTimer = 0;
    this.shield = false;
    this.drops = [];
    this._buildBricks(stage);
    this._parkBall();
    this.updateHUD();
  }

  _buildBricks(stage) {
    this.bricks = [];
    const rows = Math.min(7, 4 + stage);
    const cols = 7;
    const bw = (this.W - 24) / cols;
    const bh = 22;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (stage % 2 === 0 && (r + c) % 5 === 0) continue;
        const hp = r === 0 && stage > 1 ? 2 : 1;
        this.bricks.push({
          x: 12 + c * bw + 2,
          y: 44 + r * (bh + 4),
          w: bw - 4,
          h: bh,
          hp,
          color: PB_COLORS[r % PB_COLORS.length],
        });
      }
    }
  }

  _parkBall() {
    this.launched = false;
    this.ball = { x: this.paddle.x, y: this.paddle.y - 10, vx: 0, vy: 0, r: 8 };
  }

  launch() {
    if (this.over || this.launched) return;
    this.launched = true;
    const speed = 340 + Math.min(120, (this.stage - 1) * 25);
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.5;
    this.ball.vx = Math.cos(angle) * speed;
    this.ball.vy = Math.sin(angle) * speed;
    this.ui.sound?.place();
  }

  _loop(now) {
    const dt = Math.min(0.03, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.over) this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    if (this.wideTimer > 0) {
      this.wideTimer -= dt;
      this.paddle.w = this.wideTimer > 0 ? 124 : 88;
    }

    if (this.keys.l) this.paddle.x = Math.max(this.paddle.w / 2 + 6, this.paddle.x - 350 * dt);
    if (this.keys.r) this.paddle.x = Math.min(this.W - this.paddle.w / 2 - 6, this.paddle.x + 350 * dt);

    if (!this.launched) {
      this.ball.x = this.paddle.x;
      this.ball.y = this.paddle.y - this.ball.r - 2;
      return;
    }

    const b = this.ball;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.x - b.r < 6) { b.x = 6 + b.r; b.vx = Math.abs(b.vx); this.ui.sound?.tap(); }
    if (b.x + b.r > this.W - 6) { b.x = this.W - 6 - b.r; b.vx = -Math.abs(b.vx); this.ui.sound?.tap(); }
    if (b.y - b.r < 6) { b.y = 6 + b.r; b.vy = Math.abs(b.vy); this.ui.sound?.tap(); }

    // Paddle Catch & Bounce!
    const p = this.paddle;
    if (
      b.vy > 0 &&
      b.y + b.r >= p.y &&
      b.y - b.r <= p.y + p.h &&
      b.x + b.r >= p.x - p.w / 2 &&
      b.x - b.r <= p.x + p.w / 2
    ) {
      const hitNorm = Math.max(-1, Math.min(1, (b.x - p.x) / (p.w / 2)));
      const speed = Math.min(520, Math.hypot(b.vx, b.vy) * 1.015);
      const bounceAngle = -Math.PI / 2 + hitNorm * 1.05;
      b.vx = Math.cos(bounceAngle) * speed;
      b.vy = Math.sin(bounceAngle) * speed;
      b.y = p.y - b.r - 1;
      this.ui.sound?.place();
    }

    // Brick collisions
    for (let i = this.bricks.length - 1; i >= 0; i--) {
      const brk = this.bricks[i];
      const cx = Math.max(brk.x, Math.min(b.x, brk.x + brk.w));
      const cy = Math.max(brk.y, Math.min(b.y, brk.y + brk.h));
      const dx = b.x - cx, dy = b.y - cy;
      if (dx * dx + dy * dy < b.r * b.r) {
        if (Math.abs(dx) > Math.abs(dy)) b.vx *= -1;
        else b.vy *= -1;
        brk.hp -= 1;
        if (brk.hp <= 0) {
          if (Math.random() < 0.22) {
            const types = ['wide', 'shield', 'bonus'];
            this.drops.push({ x: brk.x + brk.w / 2, y: brk.y, type: types[Math.floor(Math.random() * 3)] });
          }
          this.bricks.splice(i, 1);
          this.score += 20;
          this.ui.sound?.merge(8);
        } else {
          this.score += 5;
          this.ui.sound?.tap();
        }
        Storage.setHighScore(this.id, this.score);
        this.updateHUD();
        break;
      }
    }

    // Power-up drops
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const dr = this.drops[i];
      dr.y += 160 * dt;
      if (dr.y >= p.y - 8 && dr.y <= p.y + p.h + 8 && Math.abs(dr.x - p.x) <= p.w / 2 + 12) {
        if (dr.type === 'wide') { this.wideTimer = 10; this.ui.showToast(I18n.t('Geniş Raket!', 'Wide Paddle!'), 900); }
        else if (dr.type === 'shield') { this.shield = true; this.ui.showToast(I18n.t('Alt Kalkan Aktif!', 'Floor Shield ON!'), 900); }
        else { this.score += 50; }
        this.ui.sound?.clear(1);
        this.drops.splice(i, 1);
        this.updateHUD();
      } else if (dr.y > this.H + 20) {
        this.drops.splice(i, 1);
      }
    }

    // Stage cleared!
    if (this.bricks.length === 0) {
      this.score += 150;
      Storage.setHighScore(this.id, this.score);
      this.ui.sound?.win();
      this.ui.showToast(`${I18n.t('Sahne', 'Stage')} ${this.stage + 1}! +150`);
      this.reset(this.stage + 1, true);
      return;
    }

    // Ball falls past paddle
    if (b.y - b.r > this.H) {
      if (this.shield) {
        this.shield = false;
        b.y = this.H - b.r - 4;
        b.vy = -Math.abs(b.vy);
        this.ui.sound?.place();
        return;
      }
      this.lives -= 1;
      this.ui.sound?.error();
      this.updateHUD();
      if (this.lives <= 0) {
        this.over = true;
        Storage.setHighScore(this.id, this.score);
        this.ui.showResultModal({
          title: I18n.t('Oyun Bitti!', 'Game Over!'),
          subtitle: `${I18n.t('Skor', 'Score')}: ${this.score} • ${I18n.t('Rekor', 'Best')}: ${Storage.getHighScore(this.id)}`,
          primaryLabel: I18n.t('Tekrar Oyna', 'Play Again'),
          onPrimary: () => this.reset(1, false),
        });
      } else {
        this._parkBall();
      }
    }
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue('--bg').trim() || '#111a21';
    const accent = cs.getPropertyValue('--accent').trim() || '#3aa8db';
    const text = cs.getPropertyValue('--text').trim() || '#ffffff';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Bricks
    for (const brk of this.bricks) {
      ctx.fillStyle = brk.color;
      ctx.beginPath();
      ctx.roundRect(brk.x, brk.y, brk.w, brk.h, 5);
      ctx.fill();
      if (brk.hp > 1) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Shield line
    if (this.shield) {
      ctx.strokeStyle = '#4ecdc4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(6, this.H - 6);
      ctx.lineTo(this.W - 6, this.H - 6);
      ctx.stroke();
    }

    // Power-up capsules
    ctx.textAlign = 'center';
    ctx.font = '800 12px system-ui, sans-serif';
    for (const dr of this.drops) {
      ctx.fillStyle = dr.type === 'wide' ? '#54b7e0' : dr.type === 'shield' ? '#4ecdc4' : '#f7c948';
      ctx.beginPath();
      ctx.arc(dr.x, dr.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.fillText(dr.type === 'wide' ? '↔' : dr.type === 'shield' ? '🛡' : '★', dr.x, dr.y + 4);
    }

    // Paddle
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(this.paddle.x - this.paddle.w / 2, this.paddle.y, this.paddle.w, this.paddle.h, 7);
    ctx.fill();

    // Single Ball
    ctx.fillStyle = text;
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();

    if (!this.launched && !this.over) {
      ctx.fillStyle = text;
      ctx.globalAlpha = 0.7;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText(I18n.t('Topu Fırlatmak İçin Dokun', 'Tap to Launch Ball'), this.W / 2, this.H - 68);
      ctx.globalAlpha = 1;
    }
  }

  updateHUD() {
    this.hudEl.querySelector('#pb-score').textContent = this.score;
    this.hudEl.querySelector('#pb-lives').textContent = '♥'.repeat(Math.max(0, this.lives));
    this.hudEl.querySelector('#pb-best').textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SKOR', 'SCORE')}</span><span class="hud-value" id="pb-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('CAN', 'LIVES')}</span><span class="hud-value" id="pb-lives" style="color:var(--danger)">♥♥♥</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('REKOR', 'BEST')}</span><span class="hud-value" id="pb-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="pb-canvas" width="360" height="490" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#pb-canvas');
    this.ctx = this.canvas.getContext('2d');

    const movePad = (e) => {
      const r = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * this.W;
      this.paddle.x = Math.max(this.paddle.w / 2 + 6, Math.min(this.W - this.paddle.w / 2 - 6, x));
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      movePad(e);
      if (!this.launched) this.launch();
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (e.buttons > 0 || e.pointerType === 'touch') movePad(e);
    });

    this.toolbarEl.innerHTML = `<button class="tool-btn" id="pb-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#pb-restart').addEventListener('click', () => this.reset(1, false));
  }
}
