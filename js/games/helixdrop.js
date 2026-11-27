import { Storage } from '../storage.js';

// Helix Drop / Tower Bouncy Ball: Drop down through platform gaps; falling through 2+ gaps triggers SMASH mode that shatters platforms!
export class HelixDropGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'helixdrop';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this.dragStartX = null;
    this.keys = { left: false, right: false };
    this._onKD = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') this.keys.left = true; if (e.key === 'ArrowRight' || e.key === 'd') this.keys.right = true; };
    this._onKU = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') this.keys.left = false; if (e.key === 'ArrowRight' || e.key === 'd') this.keys.right = false; };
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

  reset(level = 1, keepScore = false) {
    this.W = 360;
    this.H = 500;
    this.level = level;
    if (!keepScore) this.score = 0;
    this.over = false;
    this.ball = { x: 180, y: 120, vy: 0, r: 12 };
    this.streak = 0; // consecutive gaps passed without bouncing (>= 2 => SMASH FIRE MODE!)
    this.camY = 0;
    this.shatterParticles = [];

    const ringCount = 16 + level * 2;
    this.rings = [];
    for (let i = 0; i < ringCount; i++) {
      const y = 210 + i * 74;
      const gapW = Math.max(66, 94 - level * 3);
      const gapX = 36 + Math.random() * (this.W - 72 - gapW);
      const hazardW = i > 1 ? 52 : 0;
      let hazardX = (gapX + gapW + 40) % (this.W - 80) + 20;
      if (Math.abs(hazardX - gapX) < gapW + 10) hazardX = 24;
      this.rings.push({ y, gapX, gapW, hazardX, hazardW, passed: false, broken: false });
    }
    this.goalY = 210 + ringCount * 74 + 20;
    this.updateHUD();
  }

  _spawnShatter(y, color) {
    for (let i = 0; i < 14; i++) {
      this.shatterParticles.push({
        x: 30 + Math.random() * (this.W - 60),
        y,
        vx: (Math.random() - 0.5) * 260,
        vy: -80 - Math.random() * 160,
        size: 6 + Math.random() * 8,
        color,
        life: 1,
      });
    }
  }

  _loop(now) {
    const dt = Math.min(0.032, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    if (this.over) return;
    if (this.keys.left) this._shiftRings(240 * dt);
    if (this.keys.right) this._shiftRings(-240 * dt);

    const prevY = this.ball.y;
    this.ball.vy += 980 * dt;
    this.ball.y += this.ball.vy * dt;

    // Camera smoothly follows ball downward
    const targetCam = this.ball.y - 165;
    if (targetCam > this.camY) this.camY += (targetCam - this.camY) * Math.min(1, dt * 10);

    for (const r of this.rings) {
      if (r.broken) continue;
      if (!r.passed && prevY <= r.y && this.ball.y >= r.y) {
        const inGap = this.ball.x > r.gapX + 4 && this.ball.x < r.gapX + r.gapW - 4;
        if (inGap) {
          r.passed = true;
          this.streak += 1;
          this.score += 15 * this.streak;
          this.ui.sound?.tap();
          Storage.setHighScore(this.id, this.score);
          this.updateHUD();
        } else if (this.streak >= 2) {
          // SMASH MODE SHATTERS THE PLATFORM!
          r.broken = true;
          r.passed = true;
          this.score += 50;
          this.streak = 0;
          this.ball.vy = -340;
          this._spawnShatter(r.y, '#f09349');
          this.ui.sound?.clear(2);
          this.ui.showToast('KIRDI! +50', 900);
          Storage.setHighScore(this.id, this.score);
          this.updateHUD();
        } else {
          // Check red hazard zone
          const hitHazard =
            r.hazardW > 0 &&
            this.ball.x + this.ball.r * 0.6 > r.hazardX &&
            this.ball.x - this.ball.r * 0.6 < r.hazardX + r.hazardW;
          if (hitHazard) {
            this.over = true;
            this.ui.sound?.lose();
            this.ui.showResultModal({
              title: 'Kırmızı Bölgeye Çarptın!',
              subtitle: `Seviye ${this.level} • Skor: ${this.score}`,
              primaryLabel: 'Tekrar Oyna',
              onPrimary: () => this.reset(1, false),
            });
            return;
          }
          // Safe bounce
          this.ball.y = r.y - this.ball.r;
          this.ball.vy = -380;
          this.streak = 0;
          this.ui.sound?.place();
        }
      }
    }

    // Reached bottom goal!
    if (this.ball.y >= this.goalY - this.ball.r) {
      this.score += 100;
      Storage.setHighScore(this.id, this.score);
      this.ui.sound?.win();
      this.ui.showToast(`Seviye ${this.level + 1}! +100 Bonus`);
      this.reset(this.level + 1, true);
      return;
    }

    // Update shatter particles
    for (let i = this.shatterParticles.length - 1; i >= 0; i--) {
      const p = this.shatterParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 600 * dt;
      p.life -= dt * 1.8;
      if (p.life <= 0) this.shatterParticles.splice(i, 1);
    }
  }

  _shiftRings(dx) {
    for (const r of this.rings) {
      r.gapX = ((r.gapX + dx) % (this.W - r.gapW) + (this.W - r.gapW)) % (this.W - r.gapW);
      r.hazardX = ((r.hazardX + dx) % (this.W - r.hazardW || 1) + (this.W - r.hazardW || 1)) % (this.W - r.hazardW || 1);
    }
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue('--bg').trim() || '#ffffff';
    const surface = cs.getPropertyValue('--surface').trim() || '#e8eaed';
    const accent = cs.getPropertyValue('--accent').trim() || '#6f8ec4';
    const danger = cs.getPropertyValue('--danger').trim() || '#e05a5a';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Central tower pillar
    ctx.fillStyle = surface;
    ctx.fillRect(this.W / 2 - 22, 0, 44, this.H);

    ctx.save();
    ctx.translate(0, -this.camY);

    // Platforms
    for (const r of this.rings) {
      if (r.broken || r.y < this.camY - 30 || r.y > this.camY + this.H + 30) continue;
      ctx.fillStyle = accent;
      if (r.gapX > 12) {
        ctx.beginPath();
        ctx.roundRect(12, r.y, r.gapX - 12, 16, 7);
        ctx.fill();
      }
      const rightStart = r.gapX + r.gapW;
      if (rightStart < this.W - 12) {
        ctx.beginPath();
        ctx.roundRect(rightStart, r.y, this.W - 12 - rightStart, 16, 7);
        ctx.fill();
      }
      if (r.hazardW > 0 && (r.hazardX + r.hazardW < r.gapX || r.hazardX > rightStart)) {
        ctx.fillStyle = danger;
        ctx.beginPath();
        ctx.roundRect(r.hazardX, r.y - 1, r.hazardW, 18, 6);
        ctx.fill();
      }
    }

    // Goal platform
    ctx.fillStyle = '#45a86b';
    ctx.beginPath();
    ctx.roundRect(12, this.goalY, this.W - 24, 24, 10);
    ctx.fill();

    // Shatter particles
    for (const p of this.shatterParticles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Bouncing Ball (glows fiery orange in SMASH mode!)
    const isSmash = this.streak >= 2;
    ctx.fillStyle = isSmash ? '#ff6b35' : '#f7c948';
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r + (isSmash ? 2 : 0), 0, Math.PI * 2);
    ctx.fill();
    if (isSmash) {
      ctx.strokeStyle = '#ffdf6b';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.restore();
  }

  updateHUD() {
    this.hudEl.querySelector('#hlx-score').textContent = this.score;
    this.hudEl.querySelector('#hlx-lvl').textContent = `Lv.${this.level}`;
    this.hudEl.querySelector('#hlx-best').textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SKOR</span><span class="hud-value" id="hlx-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">KULE</span><span class="hud-value" id="hlx-lvl">Lv.1</span></div>
      <div class="hud-pill"><span class="hud-label">REKOR</span><span class="hud-value" id="hlx-best">0</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="hlx-canvas" width="360" height="500" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#hlx-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.addEventListener('pointerdown', (e) => { this.dragStartX = e.clientX; });
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.dragStartX === null) return;
      const dx = e.clientX - this.dragStartX;
      this.dragStartX = e.clientX;
      this._shiftRings(dx * 1.35);
    });
    this.canvas.addEventListener('pointerup', () => { this.dragStartX = null; });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="hlx-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#hlx-restart').addEventListener('click', () => this.reset(1, false));
  }
}
