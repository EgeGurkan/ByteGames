import { Storage } from '../storage.js';

// Ping Pong: Play vs AI or 2-Player Split-Screen touch mode!
export class PingPongGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'pingpong';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.mode = 'ai'; // 'ai' | 'pvp'
    this.rafId = null;
    this.keys = { l: false, r: false };
    this._onKD = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') this.keys.l = true; if (e.key === 'ArrowRight' || e.key === 'd') this.keys.r = true; };
    this._onKU = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') this.keys.l = false; if (e.key === 'ArrowRight' || e.key === 'd') this.keys.r = false; };
  }

  init() {
    this.buildDOM();
    this.reset();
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

  reset() {
    this.W = 360;
    this.H = 500;
    this.p1 = { x: 180, w: 86, score: 0 };
    this.p2 = { x: 180, w: 86, score: 0 };
    this.over = false;
    this._serve(1);
    this.updateHUD();
  }

  _serve(dir) {
    this.ball = {
      x: 180,
      y: 250,
      vx: (Math.random() - 0.5) * 240,
      vy: dir * 280,
      r: 8,
    };
  }

  _loop(now) {
    const dt = Math.min(0.03, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.over) this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    if (this.keys.l) this.p1.x = Math.max(this.p1.w / 2, this.p1.x - 320 * dt);
    if (this.keys.r) this.p1.x = Math.min(this.W - this.p1.w / 2, this.p1.x + 320 * dt);

    if (this.mode === 'ai') {
      const diff = this.ball.x - this.p2.x;
      this.p2.x += Math.max(-225 * dt, Math.min(225 * dt, diff * 5 * dt));
      this.p2.x = Math.max(this.p2.w / 2, Math.min(this.W - this.p2.w / 2, this.p2.x));
    }

    const b = this.ball;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); this.ui.sound?.tap(); }
    if (b.x + b.r > this.W) { b.x = this.W - b.r; b.vx = -Math.abs(b.vx); this.ui.sound?.tap(); }

    // Bottom paddle (P1)
    if (b.vy > 0 && b.y + b.r >= this.H - 34 && b.y <= this.H - 18 && Math.abs(b.x - this.p1.x) <= this.p1.w / 2 + b.r) {
      b.vy = -Math.min(540, Math.abs(b.vy) * 1.06);
      b.vx = ((b.x - this.p1.x) / (this.p1.w / 2)) * 310;
      this.ui.sound?.place();
    }
    // Top paddle (P2 / AI)
    if (b.vy < 0 && b.y - b.r <= 34 && b.y >= 18 && Math.abs(b.x - this.p2.x) <= this.p2.w / 2 + b.r) {
      b.vy = Math.min(540, Math.abs(b.vy) * 1.06);
      b.vx = ((b.x - this.p2.x) / (this.p2.w / 2)) * 310;
      this.ui.sound?.place();
    }

    if (b.y > this.H + 10) {
      this.p2.score += 1;
      this.ui.sound?.error();
      this._checkGoal(-1);
    } else if (b.y < -10) {
      this.p1.score += 1;
      this.ui.sound?.clear(1);
      this._checkGoal(1);
    }
  }

  _checkGoal(nextDir) {
    this.updateHUD();
    if (this.p1.score >= 7 || this.p2.score >= 7) {
      this.over = true;
      const p1Won = this.p1.score >= 7;
      this.ui.showResultModal({
        title: p1Won ? 'Oyuncu 1 Kazandı!' : this.mode === 'ai' ? 'Yapay Zeka Kazandı!' : 'Oyuncu 2 Kazandı!',
        subtitle: `Skor: ${this.p1.score} - ${this.p2.score}`,
        isWin: p1Won,
        gameId: this.id,
        primaryLabel: 'Tekrar Oyna',
        onPrimary: () => this.reset(),
      });
    } else {
      this._serve(nextDir);
    }
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    ctx.fillStyle = cs.getPropertyValue('--bg').trim() || '#111a21';
    ctx.fillRect(0, 0, this.W, this.H);

    // Center dashed line
    ctx.strokeStyle = cs.getPropertyValue('--surface-2').trim() || '#333';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, this.H / 2);
    ctx.lineTo(this.W, this.H / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Paddles
    ctx.fillStyle = cs.getPropertyValue('--accent').trim() || '#6f8ec4';
    ctx.beginPath();
    ctx.roundRect(this.p1.x - this.p1.w / 2, this.H - 30, this.p1.w, 12, 6);
    ctx.fill();

    ctx.fillStyle = '#f27474';
    ctx.beginPath();
    ctx.roundRect(this.p2.x - this.p2.w / 2, 18, this.p2.w, 12, 6);
    ctx.fill();

    // Ball
    ctx.fillStyle = cs.getPropertyValue('--text').trim() || '#ffffff';
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();
  }

  updateHUD() {
    this.hudEl.querySelector('#pp-s1').textContent = this.p1.score;
    this.hudEl.querySelector('#pp-s2').textContent = this.p2.score;
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SEN (ALT)</span><span class="hud-value" id="pp-s1">0</span></div>
      <button class="hud-tag" id="pp-mode" type="button">vs AI ⇄</button>
      <div class="hud-pill"><span class="hud-label">RAKİP (ÜST)</span><span class="hud-value" id="pp-s2">0</span></div>
    `;
    this.hudEl.querySelector('#pp-mode').addEventListener('click', (e) => {
      this.mode = this.mode === 'ai' ? 'pvp' : 'ai';
      e.target.textContent = this.mode === 'pvp' ? '2 Kişilik ⇄' : 'vs AI ⇄';
      this.reset();
    });
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="pp-canvas" width="360" height="500" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#pp-canvas');
    this.ctx = this.canvas.getContext('2d');
    const movePaddle = (e) => {
      const r = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * this.W;
      const y = ((e.clientY - r.top) / r.height) * this.H;
      if (this.mode === 'pvp' && y < this.H / 2) {
        this.p2.x = Math.max(this.p2.w / 2, Math.min(this.W - this.p2.w / 2, x));
      } else {
        this.p1.x = Math.max(this.p1.w / 2, Math.min(this.W - this.p1.w / 2, x));
      }
    };
    this.canvas.addEventListener('pointerdown', movePaddle);
    this.canvas.addEventListener('pointermove', (e) => { if (e.buttons > 0 || e.pointerType === 'touch') movePaddle(e); });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="pp-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#pp-restart').addEventListener('click', () => this.reset());
  }
}
