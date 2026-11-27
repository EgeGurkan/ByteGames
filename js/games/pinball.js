import { Storage } from '../storage.js';

// INKS-inspired artistic Pinball: high-power flippers + 5 rotating maps when all blocks clear!
const INK_COLORS = ['#f27474', '#f7c948', '#54b7e0', '#56c271', '#a579d6', '#f09349'];

function pinBuildMap(stage) {
  const m = (stage - 1) % 5;
  const blocks = [];
  const bumpers = [];
  const c = (i) => INK_COLORS[(i + stage) % INK_COLORS.length];

  if (m === 0) {
    // Map 1: Classic Arc
    for (let i = 0; i < 6; i++) {
      blocks.push({ x: 34 + i * 50, y: 48 + Math.abs(2.5 - i) * 14, w: 40, h: 18, color: c(i), hit: false });
    }
    blocks.push(
      { x: 18, y: 185, w: 18, h: 52, color: c(0), hit: false },
      { x: 324, y: 185, w: 18, h: 52, color: c(2), hit: false }
    );
    bumpers.push(
      { x: 118, y: 175, r: 22, color: c(1), pulse: 0 },
      { x: 242, y: 175, r: 22, color: c(4), pulse: 0 },
      { x: 180, y: 242, r: 20, color: c(3), pulse: 0 }
    );
  } else if (m === 1) {
    // Map 2: Twin Diamonds
    const pts = [[100, 70], [180, 46], [260, 70], [70, 140], [180, 120], [290, 140], [130, 210], [230, 210]];
    pts.forEach(([x, y], i) => blocks.push({ x: x - 20, y, w: 40, h: 18, color: c(i), hit: false }));
    bumpers.push(
      { x: 120, y: 165, r: 20, color: c(2), pulse: 0 },
      { x: 240, y: 165, r: 20, color: c(5), pulse: 0 }
    );
  } else if (m === 2) {
    // Map 3: Pyramid Fortress
    for (let row = 0; row < 3; row++) {
      const cnt = 5 - row;
      const startX = 180 - (cnt * 46) / 2;
      for (let i = 0; i < cnt; i++) {
        blocks.push({ x: startX + i * 46, y: 50 + row * 34, w: 38, h: 18, color: c(row + i), hit: false });
      }
    }
    bumpers.push(
      { x: 96, y: 225, r: 21, color: c(0), pulse: 0 },
      { x: 264, y: 225, r: 21, color: c(3), pulse: 0 },
      { x: 180, y: 268, r: 18, color: c(1), pulse: 0 }
    );
  } else if (m === 3) {
    // Map 4: Vertical Lanes
    for (let i = 0; i < 4; i++) {
      blocks.push({ x: 26, y: 65 + i * 54, w: 20, h: 40, color: c(i), hit: false });
      blocks.push({ x: 314, y: 65 + i * 54, w: 20, h: 40, color: c(i + 2), hit: false });
    }
    blocks.push({ x: 140, y: 52, w: 80, h: 20, color: c(5), hit: false });
    bumpers.push(
      { x: 140, y: 165, r: 22, color: c(1), pulse: 0 },
      { x: 220, y: 165, r: 22, color: c(4), pulse: 0 },
      { x: 180, y: 245, r: 22, color: c(0), pulse: 0 }
    );
  } else {
    // Map 5: Cosmic Ring
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      blocks.push({
        x: 180 + Math.cos(a) * 105 - 18,
        y: 170 + Math.sin(a) * 95 - 10,
        w: 36,
        h: 20,
        color: c(i),
        hit: false,
      });
    }
    bumpers.push({ x: 180, y: 170, r: 28, color: c(2), pulse: 0 });
  }
  return { blocks, bumpers };
}

export class InkPinballGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'pinball';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this.leftDown = false;
    this.rightDown = false;
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
  }

  init() {
    this.buildDOM();
    this.reset(1, false);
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

  reset(stage = 1, keepScore = false) {
    this.W = 360;
    this.H = 500;
    this.stage = stage;
    if (!keepScore) {
      this.score = 0;
      this.balls = 3;
    }
    this.over = false;
    this.splatters = [];
    this.leftAngle = 0.42;
    this.rightAngle = Math.PI - 0.42;

    const mapData = pinBuildMap(stage);
    this.blocks = mapData.blocks;
    this.bumpers = mapData.bumpers;

    this._launchBall();
    this.updateHUD();
  }

  _launchBall() {
    this.ball = {
      x: 180 + (Math.random() - 0.5) * 90,
      y: 280,
      vx: (Math.random() - 0.5) * 200,
      vy: -420,
      r: 9,
      tint: '#ffffff',
    };
  }

  _addSplatter(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * 28;
      this.splatters.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: 4 + Math.random() * 14, color });
    }
    if (this.splatters.length > 180) this.splatters.splice(0, 20);
  }

  _onKeyDown(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.leftDown = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.rightDown = true;
  }

  _onKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.leftDown = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.rightDown = false;
  }

  _loop(now) {
    const dt = Math.min(0.025, (now - this.lastTime) / 1000);
    this.lastTime = now;
    // Sub-step physics twice per frame for crisp high-speed flipper hits
    this._update(dt * 0.5);
    this._update(dt * 0.5);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    if (this.over) return;

    const targetL = this.leftDown ? -0.56 : 0.42;
    const targetR = this.rightDown ? Math.PI + 0.56 : Math.PI - 0.42;
    const prevL = this.leftAngle;
    const prevR = this.rightAngle;
    this.leftAngle += (targetL - this.leftAngle) * Math.min(1, dt * 32);
    this.rightAngle += (targetR - this.rightAngle) * Math.min(1, dt * 32);
    const omegaL = (this.leftAngle - prevL) / Math.max(0.001, dt);
    const omegaR = (this.rightAngle - prevR) / Math.max(0.001, dt);

    const b = this.ball;
    b.vy += 540 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Speed cap
    const spd = Math.hypot(b.vx, b.vy);
    if (spd > 920) {
      b.vx = (b.vx / spd) * 920;
      b.vy = (b.vy / spd) * 920;
    }

    // Walls with lively bounce
    if (b.x - b.r < 12) { b.x = 12 + b.r; b.vx = Math.abs(b.vx) * 0.92; }
    if (b.x + b.r > this.W - 12) { b.x = this.W - 12 - b.r; b.vx = -Math.abs(b.vx) * 0.92; }
    if (b.y - b.r < 12) { b.y = 12 + b.r; b.vy = Math.abs(b.vy) * 0.92; }

    // Angled side gutters guiding ball onto flippers
    this._collideSegment(12, 355, 86, 432, 0, 0);
    this._collideSegment(348, 355, 274, 432, 0, 0);

    // High-powered flippers!
    const flLen = 82;
    this._collideSegment(
      86, 432,
      86 + Math.cos(this.leftAngle) * flLen,
      432 + Math.sin(this.leftAngle) * flLen,
      this.leftDown ? (omegaL < -0.5 ? -840 : -620) : 0,
      1
    );
    this._collideSegment(
      274, 432,
      274 + Math.cos(this.rightAngle) * flLen,
      432 + Math.sin(this.rightAngle) * flLen,
      this.rightDown ? (omegaR > 0.5 ? -840 : -620) : 0,
      -1
    );

    // Bumpers
    for (const bmp of this.bumpers) {
      if (bmp.pulse > 0) bmp.pulse = Math.max(0, bmp.pulse - dt * 5);
      const dx = b.x - bmp.x, dy = b.y - bmp.y;
      const dist = Math.hypot(dx, dy);
      if (dist < b.r + bmp.r) {
        const nx = dx / (dist || 1), ny = dy / (dist || 1);
        b.x = bmp.x + nx * (b.r + bmp.r + 1);
        b.y = bmp.y + ny * (b.r + bmp.r + 1);
        b.vx = nx * 460;
        b.vy = ny * 460;
        b.tint = bmp.color;
        bmp.pulse = 1;
        this.score += 25;
        this._addSplatter(bmp.x + nx * bmp.r, bmp.y + ny * bmp.r, bmp.color);
        this.ui.sound?.merge(8);
        this.updateHUD();
      }
    }

    // Ink Blocks
    for (const blk of this.blocks) {
      if (blk.hit) continue;
      const cx = Math.max(blk.x, Math.min(b.x, blk.x + blk.w));
      const cy = Math.max(blk.y, Math.min(b.y, blk.y + blk.h));
      const dx = b.x - cx, dy = b.y - cy;
      if (dx * dx + dy * dy < b.r * b.r) {
        blk.hit = true;
        b.tint = blk.color;
        if (Math.abs(dx) > Math.abs(dy)) b.vx *= -1.04;
        else b.vy *= -1.04;
        this.score += 100;
        this._addSplatter(cx, cy, blk.color);
        this.ui.sound?.clear(1);
        this.updateHUD();
      }
    }

    // All blocks cleared -> advance stage & load new map!
    if (this.blocks.every((blk) => blk.hit)) {
      this.score += 300;
      Storage.setHighScore(this.id, this.score);
      this.ui.sound?.win();
      this.ui.showToast(`Harita ${this.stage + 1} Açıldı! +300 Bonus`, 1800);
      this.reset(this.stage + 1, true);
      return;
    }

    // Ball lost
    if (b.y > this.H + 20) {
      this.balls -= 1;
      this.ui.sound?.error();
      if (this.balls <= 0) {
        this.over = true;
        Storage.setHighScore(this.id, this.score);
        this.updateHUD();
        this.ui.showResultModal({
          title: 'Oyun Bitti!',
          subtitle: `Harita: ${this.stage} • Skorun: ${this.score}`,
          primaryLabel: 'Tekrar Oyna',
          onPrimary: () => this.reset(1, false),
        });
      } else {
        this._launchBall();
        this.updateHUD();
      }
    }
  }

  _collideSegment(x1, y1, x2, y2, launchVy, sideDir) {
    const b = this.ball;
    const vx = x2 - x1, vy = y2 - y1;
    const len2 = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((b.x - x1) * vx + (b.y - y1) * vy) / len2));
    const px = x1 + t * vx, py = y1 + t * vy;
    const dx = b.x - px, dy = b.y - py;
    const dist = Math.hypot(dx, dy);
    const hitR = b.r + 7;
    if (dist < hitR) {
      const nx = dx / (dist || 1), ny = dy / (dist || 1);
      b.x = px + nx * (hitR + 0.8);
      b.y = py + ny * (hitR + 0.8);
      const dot = b.vx * nx + b.vy * ny;
      if (dot < 0) {
        b.vx -= 1.85 * dot * nx;
        b.vy -= 1.85 * dot * ny;
      }
      if (launchVy < 0) {
        // Strong upward launch aimed based on hit position along the flipper
        const power = launchVy * (0.82 + t * 0.35);
        b.vy = Math.min(b.vy, power);
        b.vx += sideDir * (140 + (t - 0.5) * 320);
        this.ui.sound?.tap();
      }
    }
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue('--bg').trim() || '#ffffff';
    const surface = cs.getPropertyValue('--surface').trim() || '#e8eaed';
    const text = cs.getPropertyValue('--text').trim() || '#2e3440';
    const accent = cs.getPropertyValue('--accent').trim() || '#6f8ec4';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    for (const s of this.splatters) {
      ctx.fillStyle = s.color;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = surface;
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, this.W - 12, this.H - 12);

    ctx.strokeStyle = text;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, 355);
    ctx.lineTo(86, 432);
    ctx.moveTo(348, 355);
    ctx.lineTo(274, 432);
    ctx.stroke();

    for (const blk of this.blocks) {
      if (blk.hit) continue;
      ctx.fillStyle = blk.color;
      ctx.beginPath();
      ctx.roundRect(blk.x, blk.y, blk.w, blk.h, 6);
      ctx.fill();
    }

    for (const bmp of this.bumpers) {
      const r = bmp.r + bmp.pulse * 6;
      ctx.fillStyle = bmp.color;
      ctx.beginPath();
      ctx.arc(bmp.x, bmp.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(bmp.x, bmp.y, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    const flLen = 82;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(86, 432);
    ctx.lineTo(86 + Math.cos(this.leftAngle) * flLen, 432 + Math.sin(this.leftAngle) * flLen);
    ctx.moveTo(274, 432);
    ctx.lineTo(274 + Math.cos(this.rightAngle) * flLen, 432 + Math.sin(this.rightAngle) * flLen);
    ctx.stroke();

    ctx.fillStyle = text;
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = this.ball.tint;
    ctx.beginPath();
    ctx.arc(this.ball.x - 2.5, this.ball.y - 2.5, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  updateHUD() {
    this.hudEl.querySelector('#pin-score').textContent = this.score;
    this.hudEl.querySelector('#pin-stage').textContent = `Harita ${this.stage}`;
    this.hudEl.querySelector('#pin-balls').textContent = '●'.repeat(Math.max(0, this.balls));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SKOR</span><span class="hud-value" id="pin-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">SAHNE</span><span class="hud-value" id="pin-stage">Harita 1</span></div>
      <div class="hud-pill"><span class="hud-label">TOP</span><span class="hud-value" id="pin-balls" style="color:var(--accent)">●●●</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="pin-wrap">
        <canvas id="pin-canvas" width="360" height="500" class="arcade-canvas"></canvas>
        <div class="pin-flippers">
          <button class="pin-btn" id="pin-l" type="button">SOL PALET</button>
          <button class="pin-btn" id="pin-r" type="button">SAĞ PALET</button>
        </div>
      </div>
    `;
    this.canvas = this.stageEl.querySelector('#pin-canvas');
    this.ctx = this.canvas.getContext('2d');

    const bindBtn = (el, side) => {
      const set = (v) => { if (side === 'l') this.leftDown = v; else this.rightDown = v; };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); set(true); });
      el.addEventListener('pointerup', () => set(false));
      el.addEventListener('pointerleave', () => set(false));
      el.addEventListener('pointercancel', () => set(false));
    };
    bindBtn(this.stageEl.querySelector('#pin-l'), 'l');
    bindBtn(this.stageEl.querySelector('#pin-r'), 'r');

    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (e.clientX - rect.left < rect.width / 2) this.leftDown = true;
      else this.rightDown = true;
    });
    this.canvas.addEventListener('pointerup', () => {
      this.leftDown = false;
      this.rightDown = false;
    });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="pin-restart" type="button" title="Yeniden Başla">${this.ui.toolbarIcons.restart}</button>
    `;
    this.toolbarEl.querySelector('#pin-restart').addEventListener('click', () => this.reset(1, false));
  }
}
