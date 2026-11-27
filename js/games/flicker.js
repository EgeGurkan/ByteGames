import { Storage } from '../storage.js';

// Flicker-style glowing orbit/path runner: tap to switch lanes/tracks and dodge obstacles!
export class FlickerDriftGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'flicker';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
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
    this.lane = 0; // 0 = inner track, 1 = outer track
    this.laneLerp = 0;
    this.angle = -Math.PI / 2;
    this.speed = 2.0; // rad/s
    this.obstacles = [];
    this.orbs = [];
    this.trail = [];
    this.score = 0;
    this.phase = autoStart ? 'playing' : 'ready';
    this.spawnAngle = 0;
    this._seedWave();
    this.updateHUD();
  }

  _seedWave() {
    this.obstacles = [];
    this.orbs = [];
    for (let i = 1; i <= 5; i++) {
      const a = this.angle + i * 1.15;
      const lane = Math.random() < 0.5 ? 0 : 1;
      this.obstacles.push({ angle: a, lane, size: 12 });
      this.orbs.push({ angle: a + 0.55, lane: 1 - lane, taken: false });
    }
  }

  toggleLane() {
    if (this.phase === 'over') {
      this.reset(true);
      this.ui.sound?.tap();
      return;
    }
    if (this.phase === 'ready') this.phase = 'playing';
    this.lane = 1 - this.lane;
    this.ui.sound?.tap();
  }

  _onKey(e) {
    if (e.code === 'Space' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.toggleLane();
    }
  }

  _loop(now) {
    const dt = Math.min(0.035, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    if (this.phase !== 'playing') return;

    this.speed = Math.min(3.7, 2.05 + this.score * 0.015);
    this.angle += this.speed * dt;
    this.laneLerp += (this.lane - this.laneLerp) * Math.min(1, dt * 16);

    const cx = this.W / 2, cy = this.H / 2;
    const r = 96 + this.laneLerp * 46;
    const px = cx + Math.cos(this.angle) * r;
    const py = cy + Math.sin(this.angle) * r;

    this.trail.push({ x: px, y: py, alpha: 1 });
    if (this.trail.length > 26) this.trail.shift();
    for (const t of this.trail) t.alpha *= 0.92;

    // Spawn ahead and recycle passed items
    for (const ob of this.obstacles) {
      if (this.angle - ob.angle > 0.75) {
        ob.angle += Math.PI * 2;
        ob.lane = Math.random() < 0.5 ? 0 : 1;
        this.score += 1;
        Storage.setHighScore(this.id, this.score);
        this.updateHUD();
      }
      const or = 96 + ob.lane * 46;
      const ox = cx + Math.cos(ob.angle) * or;
      const oy = cy + Math.sin(ob.angle) * or;
      if (Math.hypot(px - ox, py - oy) < 20) {
        this.phase = 'over';
        Storage.setHighScore(this.id, this.score);
        this.updateHUD();
        this.ui.sound?.lose();
        return;
      }
    }

    for (const orb of this.orbs) {
      if (this.angle - orb.angle > 0.75) {
        orb.angle += Math.PI * 2;
        orb.lane = Math.random() < 0.5 ? 0 : 1;
        orb.taken = false;
      }
      if (!orb.taken) {
        const or = 96 + orb.lane * 46;
        const ox = cx + Math.cos(orb.angle) * or;
        const oy = cy + Math.sin(orb.angle) * or;
        if (Math.hypot(px - ox, py - oy) < 22) {
          orb.taken = true;
          this.score += 3;
          Storage.setHighScore(this.id, this.score);
          this.ui.sound?.place();
          this.updateHUD();
        }
      }
    }
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue('--bg').trim() || '#111a21';
    const accent = cs.getPropertyValue('--accent').trim() || '#3aa8db';
    const surface = cs.getPropertyValue('--surface').trim() || '#1c2933';
    const danger = cs.getPropertyValue('--danger').trim() || '#f06e75';
    const text = cs.getPropertyValue('--text').trim() || '#e8f4fa';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    const cx = this.W / 2, cy = this.H / 2;

    // Dual neon tracks
    ctx.strokeStyle = surface;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 142, 0, Math.PI * 2);
    ctx.stroke();

    // Center score display
    ctx.fillStyle = text;
    ctx.textAlign = 'center';
    ctx.font = '800 38px system-ui, sans-serif';
    ctx.fillText(String(this.score), cx, cy + 12);

    // Orbs
    for (const orb of this.orbs) {
      if (orb.taken) continue;
      const r = 96 + orb.lane * 46;
      const x = cx + Math.cos(orb.angle) * r;
      const y = cy + Math.sin(orb.angle) * r;
      ctx.fillStyle = '#f7c948';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Obstacles
    for (const ob of this.obstacles) {
      const r = 96 + ob.lane * 46;
      const x = cx + Math.cos(ob.angle) * r;
      const y = cy + Math.sin(ob.angle) * r;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ob.angle);
      ctx.fillStyle = danger;
      ctx.beginPath();
      ctx.roundRect(-10, -10, 20, 20, 5);
      ctx.fill();
      ctx.restore();
    }

    // Glowing trail
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      ctx.fillStyle = accent;
      ctx.globalAlpha = t.alpha * 0.55;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 4 + (i / this.trail.length) * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Player spark
    const pr = 96 + this.laneLerp * 46;
    const px = cx + Math.cos(this.angle) * pr;
    const py = cy + Math.sin(this.angle) * pr;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();

    if (this.phase === 'ready' || this.phase === 'over') {
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.roundRect(cx - 125, this.H - 110, 250, 74, 14);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.fillText(this.phase === 'ready' ? 'Şerit Değiştirmek İçin Dokun' : 'Çarptın! Tekrar Dokun', cx, this.H - 76);
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText('Kırmızı engellerden kaç, sarı küreleri topla', cx, this.H - 52);
    }
  }

  updateHUD() {
    const s = this.hudEl.querySelector('#flk-score');
    const b = this.hudEl.querySelector('#flk-best');
    if (s) s.textContent = this.score;
    if (b) b.textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SKOR</span><span class="hud-value" id="flk-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">EN YÜKSEK</span><span class="hud-value" id="flk-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="flk-canvas" width="360" height="500" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#flk-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.toggleLane();
    });
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="flk-restart" type="button" title="Yeniden Başla">${this.ui.toolbarIcons.restart}</button>
    `;
    this.toolbarEl.querySelector('#flk-restart').addEventListener('click', () => {
      this.reset(false);
      this.ui.sound?.tap();
    });
  }
}
