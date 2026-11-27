import { Storage } from '../storage.js';

// Turn-based Finger Soccer Pool (vs AI or 2-Player)! Drag back from your disc to shoot!
export class SoccerPoolGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'soccerpool';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.mode = 'ai';
    this.rafId = null;
    this.drag = null;
  }

  init() {
    this.buildDOM();
    this.reset(false);
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
  }

  reset(keepScore = false) {
    this.W = 340;
    this.H = 480;
    if (!keepScore) {
      this.score1 = 0;
      this.score2 = 0;
    }
    this.turn = 1; // 1 = bottom (blue), 2 = top (red)
    this.moving = false;
    this.over = false;
    this._setupKickoff();
    this.updateHUD();
  }

  _setupKickoff() {
    this.ball = { x: 170, y: 240, vx: 0, vy: 0, r: 10, team: 0 };
    this.discs = [
      // Team 1 (bottom)
      { x: 170, y: 425, vx: 0, vy: 0, r: 17, team: 1 },
      { x: 95, y: 360, vx: 0, vy: 0, r: 17, team: 1 },
      { x: 245, y: 360, vx: 0, vy: 0, r: 17, team: 1 },
      { x: 170, y: 310, vx: 0, vy: 0, r: 17, team: 1 },
      // Team 2 (top)
      { x: 170, y: 55, vx: 0, vy: 0, r: 17, team: 2 },
      { x: 95, y: 120, vx: 0, vy: 0, r: 17, team: 2 },
      { x: 245, y: 120, vx: 0, vy: 0, r: 17, team: 2 },
      { x: 170, y: 170, vx: 0, vy: 0, r: 17, team: 2 },
    ];
  }

  _loop(now) {
    const dt = Math.min(0.03, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.over) this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    const all = [this.ball, ...this.discs];
    let anyMoving = false;
    const goalL = 115, goalR = 225;

    for (const o of all) {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.vx *= Math.pow(0.28, dt);
      o.vy *= Math.pow(0.28, dt);
      if (Math.hypot(o.vx, o.vy) < 6) { o.vx = 0; o.vy = 0; }
      else anyMoving = true;

      // Walls
      if (o.x - o.r < 10) { o.x = 10 + o.r; o.vx = Math.abs(o.vx) * 0.85; }
      if (o.x + o.r > this.W - 10) { o.x = this.W - 10 - o.r; o.vx = -Math.abs(o.vx) * 0.85; }

      const inGoalX = o === this.ball && o.x > goalL && o.x < goalR;
      if (!inGoalX) {
        if (o.y - o.r < 14) { o.y = 14 + o.r; o.vy = Math.abs(o.vy) * 0.85; }
        if (o.y + o.r > this.H - 14) { o.y = this.H - 14 - o.r; o.vy = -Math.abs(o.vy) * 0.85; }
      }
    }

    // Collisions
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minD = a.r + b.r;
        if (dist > 0 && dist < minD) {
          const nx = dx / dist, ny = dy / dist;
          const overlap = (minD - dist) * 0.5;
          a.x -= nx * overlap; a.y -= ny * overlap;
          b.x += nx * overlap; b.y += ny * overlap;
          const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const imp = -1.85 * vn * 0.5;
            a.vx -= imp * nx; a.vy -= imp * ny;
            b.vx += imp * nx; b.vy += imp * ny;
            this.ui.sound?.tap();
          }
        }
      }
    }

    // Check Goals
    if (this.ball.y < 8) {
      this.score1 += 1;
      this.ui.sound?.win();
      this.ui.showToast('GOOOL! Mavi Takım!');
      this._afterGoal();
      return;
    } else if (this.ball.y > this.H - 8) {
      this.score2 += 1;
      this.ui.sound?.error();
      this.ui.showToast('GOOOL! Kırmızı Takım!');
      this._afterGoal();
      return;
    }

    if (this.moving && !anyMoving) {
      this.moving = false;
      this.turn = this.turn === 1 ? 2 : 1;
      this.updateHUD();
      if (this.mode === 'ai' && this.turn === 2) {
        setTimeout(() => this._aiShoot(), 420);
      }
    }
  }

  _afterGoal() {
    this.moving = false;
    this.updateHUD();
    if (this.score1 >= 3 || this.score2 >= 3) {
      this.over = true;
      this.ui.showResultModal({
        title: this.score1 >= 3 ? 'Mavi Takım Kazandı!' : 'Kırmızı Takım Kazandı!',
        subtitle: `Skor: ${this.score1} - ${this.score2}`,
        isWin: this.score1 >= 3,
        gameId: this.id,
        primaryLabel: 'Tekrar Oyna',
        onPrimary: () => this.reset(false),
      });
    } else {
      this._setupKickoff();
    }
  }

  _aiShoot() {
    if (this.destroyed || this.over || this.turn !== 2 || this.moving) return;
    const redDiscs = this.discs.filter((d) => d.team === 2);
    redDiscs.sort((a, b) => Math.hypot(a.x - this.ball.x, a.y - this.ball.y) - Math.hypot(b.x - this.ball.x, b.y - this.ball.y));
    const shooter = redDiscs[0];
    const dx = this.ball.x - shooter.x;
    const dy = this.ball.y - shooter.y;
    const d = Math.hypot(dx, dy) || 1;
    shooter.vx = (dx / d) * 520;
    shooter.vy = (dy / d) * 520;
    this.moving = true;
    this.ui.sound?.place();
  }

  _draw() {
    const ctx = this.ctx;
    // Pitch
    ctx.fillStyle = '#2d7a47';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(10, 14, this.W - 20, this.H - 28);
    ctx.beginPath();
    ctx.moveTo(10, this.H / 2);
    ctx.lineTo(this.W - 10, this.H / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(this.W / 2, this.H / 2, 46, 0, Math.PI * 2);
    ctx.stroke();

    // Goals
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(115, 2, 110, 12);
    ctx.fillRect(115, this.H - 14, 110, 12);

    // Discs
    for (const d of this.discs) {
      ctx.fillStyle = d.team === 1 ? '#54b7e0' : '#f27474';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = d.team === this.turn && !this.moving ? '#f7c948' : '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Ball
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e2436';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Aim line
    if (this.drag) {
      const { disc, cx, cy } = this.drag;
      ctx.strokeStyle = '#f7c948';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(disc.x, disc.y);
      ctx.lineTo(disc.x + (disc.x - cx) * 1.4, disc.y + (disc.y - cy) * 1.4);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  updateHUD() {
    this.hudEl.querySelector('#soc-s1').textContent = this.score1;
    this.hudEl.querySelector('#soc-s2').textContent = this.score2;
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">MAVİ</span><span class="hud-value" id="soc-s1">0</span></div>
      <button class="hud-tag" id="soc-mode" type="button">vs AI ⇄</button>
      <div class="hud-pill"><span class="hud-label">KIRMIZI</span><span class="hud-value" id="soc-s2">0</span></div>
    `;
    this.hudEl.querySelector('#soc-mode').addEventListener('click', (e) => {
      this.mode = this.mode === 'ai' ? 'pvp' : 'ai';
      e.target.textContent = this.mode === 'pvp' ? '2 Kişilik ⇄' : 'vs AI ⇄';
      this.reset(false);
    });
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="soc-canvas" width="340" height="480" class="arcade-canvas"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#soc-canvas');
    this.ctx = this.canvas.getContext('2d');
    const getPos = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * this.W, ((e.clientY - r.top) / r.height) * this.H];
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.moving || this.over) return;
      if (this.mode === 'ai' && this.turn !== 1) return;
      const [x, y] = getPos(e);
      const disc = this.discs.find((d) => d.team === this.turn && Math.hypot(d.x - x, d.y - y) <= d.r + 12);
      if (disc) this.drag = { disc, cx: x, cy: y };
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const [x, y] = getPos(e);
      this.drag.cx = x;
      this.drag.cy = y;
    });
    this.canvas.addEventListener('pointerup', () => {
      if (!this.drag) return;
      const { disc, cx, cy } = this.drag;
      this.drag = null;
      const dx = disc.x - cx, dy = disc.y - cy;
      const mag = Math.min(120, Math.hypot(dx, dy));
      if (mag > 10) {
        const scale = (mag * 5.8) / (Math.hypot(dx, dy) || 1);
        disc.vx = dx * scale;
        disc.vy = dy * scale;
        this.moving = true;
        this.ui.sound?.place();
      }
    });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="soc-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#soc-restart').addEventListener('click', () => this.reset(false));
  }
}
