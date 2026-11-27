import { Storage } from '../storage.js';

// Stack Tower: Drop moving blocks cleanly on top; overhanging edge gets sliced off & shrinks!
export class StackTowerGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'tower';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this._onKey = (e) => { if (e.code === 'Space' || e.key === 'ArrowDown') { e.preventDefault(); this.drop(); } };
  }

  init() {
    this.buildDOM();
    this.reset();
    window.addEventListener('keydown', this._onKey);
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this._onKey);
  }

  reset() {
    this.W = 360;
    this.H = 500;
    this.slabH = 26;
    this.stack = [{ x: 90, w: 180, hue: 200 }];
    this.falling = [];
    this.score = 0;
    this.over = false;
    this.camOffset = 0;
    this._spawnMover();
    this.updateHUD();
  }

  _spawnMover() {
    const top = this.stack[this.stack.length - 1];
    const fromLeft = this.stack.length % 2 === 1;
    this.mover = {
      x: fromLeft ? 0 : this.W - top.w,
      w: top.w,
      dir: fromLeft ? 1 : -1,
      speed: Math.min(340, 140 + this.score * 6),
      hue: (top.hue + 14) % 360,
    };
  }

  drop() {
    if (this.over) {
      this.reset();
      return;
    }
    const top = this.stack[this.stack.length - 1];
    const m = this.mover;
    const overlapLeft = Math.max(top.x, m.x);
    const overlapRight = Math.min(top.x + top.w, m.x + m.w);
    const overlapW = overlapRight - overlapLeft;

    if (overlapW <= 4) {
      this.over = true;
      this.falling.push({ x: m.x, y: this._topY(this.stack.length), w: m.w, vy: 0, hue: m.hue });
      Storage.setHighScore(this.id, this.score);
      this.ui.sound?.lose();
      this.updateHUD();
      return;
    }

    // Perfect snap tolerance (within 5px)
    if (Math.abs(m.x - top.x) <= 5) {
      this.stack.push({ x: top.x, w: top.w, hue: m.hue });
      this.score += 1;
      this.ui.sound?.clear(1);
      this.ui.showToast('Mükemmel Hiza!', 700);
    } else {
      // Slice overhang
      const cutX = m.x < top.x ? m.x : overlapRight;
      const cutW = m.w - overlapW;
      this.falling.push({ x: cutX, y: this._topY(this.stack.length), w: cutW, vy: 0, hue: m.hue });
      this.stack.push({ x: overlapLeft, w: overlapW, hue: m.hue });
      this.score += 1;
      this.ui.sound?.place();
    }

    Storage.setHighScore(this.id, this.score);
    this._spawnMover();
    this.updateHUD();
  }

  _topY(idx) {
    return this.H - 46 - idx * this.slabH;
  }

  _loop(now) {
    const dt = Math.min(0.032, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.over && this.mover) {
      this.mover.x += this.mover.dir * this.mover.speed * dt;
      if (this.mover.x <= 0) { this.mover.x = 0; this.mover.dir = 1; }
      if (this.mover.x + this.mover.w >= this.W) { this.mover.x = this.W - this.mover.w; this.mover.dir = -1; }
    }
    const targetCam = Math.max(0, (this.stack.length - 10) * this.slabH);
    this.camOffset += (targetCam - this.camOffset) * Math.min(1, dt * 8);

    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i];
      f.vy += 760 * dt;
      f.y += f.vy * dt;
      if (f.y > this.H + this.camOffset + 60) this.falling.splice(i, 1);
    }

    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    ctx.fillStyle = cs.getPropertyValue('--bg').trim() || '#1c1b18';
    ctx.fillRect(0, 0, this.W, this.H);

    ctx.save();
    ctx.translate(0, this.camOffset);

    this.stack.forEach((s, i) => {
      ctx.fillStyle = `hsl(${s.hue}, 72%, 58%)`;
      ctx.beginPath();
      ctx.roundRect(s.x, this._topY(i), s.w, this.slabH - 2, 5);
      ctx.fill();
    });

    if (!this.over && this.mover) {
      ctx.fillStyle = `hsl(${this.mover.hue}, 78%, 62%)`;
      ctx.beginPath();
      ctx.roundRect(this.mover.x, this._topY(this.stack.length), this.mover.w, this.slabH - 2, 5);
      ctx.fill();
    }

    for (const f of this.falling) {
      ctx.fillStyle = `hsl(${f.hue}, 65%, 52%)`;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(f.x, f.y, f.w, this.slabH - 2);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (this.over) {
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.roundRect(this.W / 2 - 115, this.H / 2 - 48, 230, 96, 14);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.fillText(`Kule Yüksekliği: ${this.score}`, this.W / 2, this.H / 2 - 8);
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText('Tekrar başlamak için dokun', this.W / 2, this.H / 2 + 22);
    }
  }

  updateHUD() {
    this.hudEl.querySelector('#twr-score').textContent = this.score;
    this.hudEl.querySelector('#twr-best').textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">KAT</span><span class="hud-value" id="twr-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">REKOR</span><span class="hud-value" id="twr-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="twr-canvas" width="360" height="500" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#twr-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); this.drop(); });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="twr-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#twr-restart').addEventListener('click', () => this.reset());
  }
}
