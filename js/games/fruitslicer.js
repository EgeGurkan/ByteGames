import { Storage } from '../storage.js';

const FRUITS = [
  { emoji: '🍉', color: '#e05a5a' },
  { emoji: '🍊', color: '#f09349' },
  { emoji: '🍋', color: '#f7c948' },
  { emoji: '🥝', color: '#56c271' },
  { emoji: '🍓', color: '#eb6c8b' },
  { emoji: '🍍', color: '#e6b800' },
];

export class FruitSlicerGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'fruitslicer';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this.slicing = false;
    this.trail = [];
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
    this.W = 360;
    this.H = 500;
    this.items = [];
    this.particles = [];
    this.trail = [];
    this.score = 0;
    this.lives = 3;
    this.spawnTimer = 0.4;
    this.over = false;
    this.updateHUD();
  }

  _spawnWave() {
    const count = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const isBomb = Math.random() < 0.16;
      const f = FRUITS[Math.floor(Math.random() * FRUITS.length)];
      this.items.push({
        x: 50 + Math.random() * (this.W - 100),
        y: this.H + 24,
        vx: (Math.random() - 0.5) * 140,
        vy: -(520 + Math.random() * 160),
        r: 24,
        isBomb,
        emoji: isBomb ? '💣' : f.emoji,
        color: isBomb ? '#222222' : f.color,
        sliced: false,
      });
    }
  }

  _sliceAt(x, y) {
    if (this.over) return;
    this.trail.push({ x, y, life: 1 });
    if (this.trail.length > 18) this.trail.shift();

    for (const it of this.items) {
      if (it.sliced) continue;
      if (Math.hypot(it.x - x, it.y - y) < it.r + 12) {
        it.sliced = true;
        if (it.isBomb) {
          this.over = true;
          this.ui.sound?.lose();
          Storage.setHighScore(this.id, this.score);
          this.ui.showResultModal({
            title: 'Bombayı Kestin!',
            subtitle: `Skorun: ${this.score} • Rekor: ${Storage.getHighScore(this.id)}`,
            primaryLabel: 'Tekrar Oyna',
            onPrimary: () => this.reset(),
          });
          return;
        }
        this.score += 10;
        Storage.setHighScore(this.id, this.score);
        this.ui.sound?.place();
        for (let k = 0; k < 8; k++) {
          const a = Math.random() * Math.PI * 2;
          this.particles.push({ x: it.x, y: it.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, color: it.color, life: 1 });
        }
        this.updateHUD();
      }
    }
  }

  _loop(now) {
    const dt = Math.min(0.032, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.over) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnWave();
        this.spawnTimer = Math.max(0.75, 1.45 - this.score * 0.002);
      }
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.vy += 640 * dt;
        if (it.y > this.H + 50 && it.vy > 0) {
          if (!it.sliced && !it.isBomb) {
            this.lives -= 1;
            this.ui.sound?.error();
            this.updateHUD();
            if (this.lives <= 0) {
              this.over = true;
              this.ui.showResultModal({
                title: 'Canların Bitti!',
                subtitle: `Skorun: ${this.score} • Rekor: ${Storage.getHighScore(this.id)}`,
                primaryLabel: 'Tekrar Oyna',
                onPrimary: () => this.reset(),
              });
            }
          }
          this.items.splice(i, 1);
        }
      }
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt * 6;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 2.4;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    ctx.fillStyle = cs.getPropertyValue('--bg').trim() || '#1c1b18';
    ctx.fillRect(0, 0, this.W, this.H);

    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '38px system-ui, sans-serif';
    for (const it of this.items) {
      if (it.sliced) continue;
      ctx.fillText(it.emoji, it.x, it.y);
    }

    if (this.trail.length > 1) {
      ctx.strokeStyle = cs.getPropertyValue('--accent').trim() || '#f7c948';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.trail[0].x, this.trail[0].y);
      for (let i = 1; i < this.trail.length; i++) ctx.lineTo(this.trail[i].x, this.trail[i].y);
      ctx.stroke();
    }
  }

  updateHUD() {
    this.hudEl.querySelector('#frt-score').textContent = this.score;
    this.hudEl.querySelector('#frt-lives').textContent = '♥'.repeat(Math.max(0, this.lives));
    this.hudEl.querySelector('#frt-best').textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SKOR</span><span class="hud-value" id="frt-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">CAN</span><span class="hud-value" id="frt-lives" style="color:var(--danger)">♥♥♥</span></div>
      <div class="hud-pill"><span class="hud-label">REKOR</span><span class="hud-value" id="frt-best">0</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="frt-canvas" width="360" height="500" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#frt-canvas');
    this.ctx = this.canvas.getContext('2d');
    const getPos = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * this.W, ((e.clientY - r.top) / r.height) * this.H];
    };
    this.canvas.addEventListener('pointerdown', (e) => { this.slicing = true; this._sliceAt(...getPos(e)); });
    this.canvas.addEventListener('pointermove', (e) => { if (this.slicing) this._sliceAt(...getPos(e)); });
    this.canvas.addEventListener('pointerup', () => { this.slicing = false; });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="frt-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#frt-restart').addEventListener('click', () => this.reset());
  }
}
