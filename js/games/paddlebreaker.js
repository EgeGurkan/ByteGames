import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Single-Ball Paddle Catch & Bounce Bricks Breaker with Timed Buffs & Debuffs!
const PB_COLORS = ['#f27474', '#f09349', '#f7c948', '#56c271', '#54b7e0', '#a579d6'];

const PB_CAPSULES = [
  // BUFFS (Positive temporary effects)
  { id: 'wide', icon: '↔', color: '#54b7e0', debuff: false, dur: 10, tr: 'Geniş Raket (10sn)', en: 'Wide Paddle (10s)' },
  { id: 'fire', icon: '🔥', color: '#ff8c24', debuff: false, dur: 7, tr: 'Ateş Topu! Delip Geçer (7sn)', en: 'Fireball! Pierces Bricks (7s)' },
  { id: 'laser', icon: '🔫', color: '#56c271', debuff: false, dur: 8, tr: 'Çift Lazer Topu (8sn)', en: 'Twin Laser Cannons (8s)' },
  { id: 'magnet', icon: '🧲', color: '#f7c948', debuff: false, dur: 9, tr: 'Mıknatıs Raket (9sn)', en: 'Magnet Catch (9s)' },
  { id: 'slow', icon: '🐢', color: '#4ecdc4', debuff: false, dur: 8, tr: 'Yavaş Top Kontrolü (8sn)', en: 'Slow-Mo Ball (8s)' },
  { id: 'shield', icon: '🛡', color: '#38d9a9', debuff: false, dur: 12, tr: 'Alt Kalkan (12sn)', en: 'Floor Shield (12s)' },
  // DEBUFFS (Negative temporary hazards — dodge or survive!)
  { id: 'shrink', icon: '><', color: '#e04f4f', debuff: true, dur: 8, tr: 'DEBUFF: Dar Raket! (8sn)', en: 'DEBUFF: Mini Paddle! (8s)' },
  { id: 'fast', icon: '⚡', color: '#d9486b', debuff: true, dur: 7, tr: 'DEBUFF: Aşırı Hızlı Top! (7sn)', en: 'DEBUFF: Hyper Speed! (7s)' },
  { id: 'reverse', icon: '⇄', color: '#9c56d6', debuff: true, dur: 6, tr: 'DEBUFF: Ters Kontroller! (6sn)', en: 'DEBUFF: Reverse Controls! (6s)' },
  { id: 'ghost', icon: '👻', color: '#7986cb', debuff: true, dur: 7, tr: 'DEBUFF: Hayalet Top! (7sn)', en: 'DEBUFF: Blinking Ball! (7s)' },
];

const CAPSULE_MAP = Object.fromEntries(PB_CAPSULES.map((c) => [c.id, c]));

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
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.l = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.r = true;
      if (e.code === 'Space') { e.preventDefault(); this.launch(); }
    };
    this._onKU = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.l = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.r = false;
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
    this.effects = {}; // { id: remainingSeconds }
    this.laserCooldown = 0;
    this.lasers = [];
    this.drops = [];
    this.clock = 0;
    this._buildBricks(stage);
    this._parkBall();
    this.updateHUD();
  }

  _buildBricks(stage) {
    this.bricks = [];
    const rows = Math.min(7, 4 + stage);
    const cols = 7;
    const bw = (this.W - 24) / cols;
    const bh = 21;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (stage % 2 === 0 && (r + c) % 5 === 0) continue;
        const hp = (r === 0 && stage > 1) || (r === 1 && stage > 2 && c % 2 === 0) ? 2 : 1;
        this.bricks.push({
          x: 12 + c * bw + 2,
          y: 46 + r * (bh + 4),
          w: bw - 4,
          h: bh,
          hp,
          color: PB_COLORS[r % PB_COLORS.length],
        });
      }
    }
  }

  _parkBall(offsetX = 0) {
    this.launched = false;
    this.magnetOffset = offsetX;
    this.ball = { x: this.paddle.x + offsetX, y: this.paddle.y - 10, vx: 0, vy: 0, r: 8 };
  }

  _baseSpeed() {
    let spd = 340 + Math.min(115, (this.stage - 1) * 24);
    if (this.effects.slow > 0) spd *= 0.72;
    if (this.effects.fast > 0) spd *= 1.32;
    return spd;
  }

  _normalizeBallSpeed() {
    if (!this.launched) return;
    const cur = Math.hypot(this.ball.vx, this.ball.vy) || 1;
    const target = this._baseSpeed();
    this.ball.vx = (this.ball.vx / cur) * target;
    this.ball.vy = (this.ball.vy / cur) * target;
  }

  launch() {
    if (this.over || this.launched) return;
    this.launched = true;
    const speed = this._baseSpeed();
    const norm = this.magnetOffset ? Math.max(-0.8, Math.min(0.8, this.magnetOffset / (this.paddle.w / 2))) : (Math.random() - 0.5) * 0.5;
    const angle = -Math.PI / 2 + norm * 0.9;
    this.ball.vx = Math.cos(angle) * speed;
    this.ball.vy = Math.sin(angle) * speed;
    this.magnetOffset = 0;
    this.ui.sound?.place();
  }

  _applyCapsule(cap) {
    // Mutually exclusive opposites cancel each other cleanly
    if (cap.id === 'wide') delete this.effects.shrink;
    if (cap.id === 'shrink') delete this.effects.wide;
    if (cap.id === 'slow') delete this.effects.fast;
    if (cap.id === 'fast') delete this.effects.slow;

    this.effects[cap.id] = cap.dur;
    this._normalizeBallSpeed();
    if (this.ui.sound?.powerup) this.ui.sound.powerup(cap.debuff);
    else this.ui.sound?.clear(1);
    this.ui.showToast(`${cap.icon} ${I18n.t(cap.tr, cap.en)}`, 1200);
  }

  _hitBrick(idx) {
    const brk = this.bricks[idx];
    if (!brk) return;
    brk.hp = this.effects.fire > 0 ? 0 : brk.hp - 1;
    if (brk.hp <= 0) {
      if (Math.random() < 0.30) {
        // ~65% buff, ~35% debuff
        const pool = Math.random() < 0.65
          ? PB_CAPSULES.filter((c) => !c.debuff)
          : PB_CAPSULES.filter((c) => c.debuff);
        const picked = pool[Math.floor(Math.random() * pool.length)];
        this.drops.push({ x: brk.x + brk.w / 2, y: brk.y + brk.h / 2, cap: picked });
      }
      this.bricks.splice(idx, 1);
      this.score += 20;
      this.ui.sound?.merge(8);
    } else {
      this.score += 5;
      this.ui.sound?.tap();
    }
    Storage.setHighScore(this.id, this.score);
    this.updateHUD();
  }

  _loop(now) {
    const dt = Math.min(0.03, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.clock += dt;
    if (!this.over) this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    // Tick timed buffs & debuffs
    let speedChanged = false;
    for (const key of Object.keys(this.effects)) {
      this.effects[key] -= dt;
      if (this.effects[key] <= 0) {
        delete this.effects[key];
        if (key === 'slow' || key === 'fast') speedChanged = true;
      }
    }
    if (speedChanged) this._normalizeBallSpeed();

    // Dynamic paddle width from Wide / Shrink
    if (this.effects.wide > 0) this.paddle.w = 134;
    else if (this.effects.shrink > 0) this.paddle.w = 52;
    else this.paddle.w = 88;
    this.paddle.x = Math.max(this.paddle.w / 2 + 6, Math.min(this.W - this.paddle.w / 2 - 6, this.paddle.x));

    const dirSign = this.effects.reverse > 0 ? -1 : 1;
    if (this.keys.l) this.paddle.x = Math.max(this.paddle.w / 2 + 6, Math.min(this.W - this.paddle.w / 2 - 6, this.paddle.x - 360 * dt * dirSign));
    if (this.keys.r) this.paddle.x = Math.max(this.paddle.w / 2 + 6, Math.min(this.W - this.paddle.w / 2 - 6, this.paddle.x + 360 * dt * dirSign));

    // Twin Laser Buff auto-fire
    if (this.effects.laser > 0) {
      this.laserCooldown -= dt;
      if (this.laserCooldown <= 0) {
        this.laserCooldown = 0.48;
        this.lasers.push(
          { x: this.paddle.x - this.paddle.w / 2 + 6, y: this.paddle.y - 4 },
          { x: this.paddle.x + this.paddle.w / 2 - 6, y: this.paddle.y - 4 }
        );
        this.ui.sound?.tap();
      }
    }

    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const lz = this.lasers[i];
      lz.y -= 440 * dt;
      let hit = false;
      for (let j = this.bricks.length - 1; j >= 0; j--) {
        const brk = this.bricks[j];
        if (lz.x >= brk.x && lz.x <= brk.x + brk.w && lz.y >= brk.y && lz.y <= brk.y + brk.h) {
          this._hitBrick(j);
          hit = true;
          break;
        }
      }
      if (hit || lz.y < 32) this.lasers.splice(i, 1);
    }

    // Power-up & Debuff capsules update (works even while ball is magnetized on paddle!)
    const p = this.paddle;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const dr = this.drops[i];
      dr.y += 155 * dt;
      if (dr.y >= p.y - 10 && dr.y <= p.y + p.h + 10 && Math.abs(dr.x - p.x) <= p.w / 2 + 12) {
        this._applyCapsule(dr.cap);
        this.drops.splice(i, 1);
      } else if (dr.y > this.H + 24) {
        this.drops.splice(i, 1);
      }
    }

    if (this.bricks.length === 0) {
      this.score += 150;
      Storage.setHighScore(this.id, this.score);
      this.ui.sound?.win();
      this.ui.showToast(`${I18n.t('Sahne', 'Stage')} ${this.stage + 1}! +150`);
      this.reset(this.stage + 1, true);
      return;
    }

    if (!this.launched) {
      const clampedOff = Math.max(-p.w / 2 + 8, Math.min(p.w / 2 - 8, this.magnetOffset || 0));
      this.ball.x = p.x + clampedOff;
      this.ball.y = p.y - this.ball.r - 2;
      return;
    }

    const b = this.ball;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.x - b.r < 6) { b.x = 6 + b.r; b.vx = Math.abs(b.vx); this.ui.sound?.tap(); }
    if (b.x + b.r > this.W - 6) { b.x = this.W - 6 - b.r; b.vx = -Math.abs(b.vx); this.ui.sound?.tap(); }
    if (b.y - b.r < 34) { b.y = 34 + b.r; b.vy = Math.abs(b.vy); this.ui.sound?.tap(); }

    // Paddle Catch / Bounce
    if (
      b.vy > 0 &&
      b.y + b.r >= p.y &&
      b.y - b.r <= p.y + p.h &&
      b.x + b.r >= p.x - p.w / 2 &&
      b.x - b.r <= p.x + p.w / 2
    ) {
      if (this.effects.magnet > 0) {
        this._parkBall(b.x - p.x);
        this.ui.sound?.tap();
        return;
      }
      const hitNorm = Math.max(-1, Math.min(1, (b.x - p.x) / (p.w / 2)));
      const speed = this._baseSpeed();
      const bounceAngle = -Math.PI / 2 + hitNorm * 1.05;
      b.vx = Math.cos(bounceAngle) * speed;
      b.vy = Math.sin(bounceAngle) * speed;
      b.y = p.y - b.r - 1;
      this.ui.sound?.place();
    }

    // Brick collisions (Fireball pierces without bouncing!)
    for (let i = this.bricks.length - 1; i >= 0; i--) {
      const brk = this.bricks[i];
      const cx = Math.max(brk.x, Math.min(b.x, brk.x + brk.w));
      const cy = Math.max(brk.y, Math.min(b.y, brk.y + brk.h));
      const dx = b.x - cx, dy = b.y - cy;
      if (dx * dx + dy * dy < b.r * b.r) {
        if (!(this.effects.fire > 0)) {
          if (Math.abs(dx) > Math.abs(dy)) b.vx *= -1;
          else b.vy *= -1;
        }
        this._hitBrick(i);
        break;
      }
    }

    // Ball falls past paddle
    if (b.y - b.r > this.H) {
      if (this.effects.shield > 0) {
        b.y = this.H - b.r - 6;
        b.vy = -Math.abs(b.vy);
        this.ui.sound?.place();
        return;
      }
      this.lives -= 1;
      this.effects = {};
      this.lasers = [];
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
        this._parkBall(0);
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

    // Top status strip for active timed Buffs & Debuffs
    ctx.fillStyle = 'rgba(128,128,128,0.1)';
    ctx.fillRect(0, 0, this.W, 32);
    const activeKeys = Object.keys(this.effects);
    if (activeKeys.length === 0) {
      ctx.fillStyle = text;
      ctx.globalAlpha = 0.45;
      ctx.font = '700 10.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(I18n.t('Yeşil/Mavi: Güçlendirme • Kırmızı/Mor: Debuff!', 'Blue/Green: Buffs • Red/Purple: Debuffs!'), this.W / 2, 20);
      ctx.globalAlpha = 1;
    } else {
      let bx = 8;
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      for (const k of activeKeys) {
        const cap = CAPSULE_MAP[k];
        if (!cap) continue;
        const sec = Math.ceil(this.effects[k]);
        const label = `${cap.icon} ${sec}s`;
        const pw = ctx.measureText(label).width + 14;
        ctx.fillStyle = cap.color;
        ctx.beginPath();
        ctx.roundRect(bx, 6, pw, 20, 10);
        ctx.fill();
        ctx.fillStyle = cap.debuff ? '#ffffff' : '#11161f';
        ctx.fillText(label, bx + 7, 20);
        bx += pw + 5;
      }
    }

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

    // Timed Floor Shield
    if (this.effects.shield > 0) {
      ctx.strokeStyle = '#38d9a9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(6, this.H - 5);
      ctx.lineTo(this.W - 6, this.H - 5);
      ctx.stroke();
    }

    // Lasers
    ctx.fillStyle = '#56c271';
    for (const lz of this.lasers) {
      ctx.fillRect(lz.x - 2, lz.y - 8, 4, 12);
    }

    // Falling Buff & Debuff Capsules
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 11px system-ui, sans-serif';
    for (const dr of this.drops) {
      const c = dr.cap;
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.roundRect(dr.x - 15, dr.y - 10, 30, 20, 10);
      ctx.fill();
      if (c.debuff) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.fillStyle = c.debuff ? '#ffffff' : '#111';
      ctx.fillText(c.icon, dr.x, dr.y + 0.5);
    }
    ctx.textBaseline = 'alphabetic';

    // Paddle (with visual indicators for Reverse / Laser / Magnet)
    const p = this.paddle;
    ctx.fillStyle = this.effects.reverse > 0 ? '#9c56d6' : this.effects.shrink > 0 ? '#e04f4f' : accent;
    ctx.beginPath();
    ctx.roundRect(p.x - p.w / 2, p.y, p.w, p.h, 7);
    ctx.fill();
    if (this.effects.laser > 0) {
      ctx.fillStyle = '#56c271';
      ctx.fillRect(p.x - p.w / 2 + 3, p.y - 5, 6, 6);
      ctx.fillRect(p.x + p.w / 2 - 9, p.y - 5, 6, 6);
    }
    if (this.effects.magnet > 0) {
      ctx.strokeStyle = '#f7c948';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x - p.w / 2 + 2, p.y + 1, p.w - 4, p.h - 2);
    }

    // Single Ball (Fireball glow or Ghost blink)
    let ballAlpha = 1;
    if (this.effects.ghost > 0 && this.launched) {
      ballAlpha = 0.16 + 0.84 * Math.abs(Math.sin(this.clock * 5.5));
    }
    ctx.save();
    ctx.globalAlpha = ballAlpha;
    if (this.effects.fire > 0) {
      ctx.fillStyle = 'rgba(255,140,36,0.38)';
      ctx.beginPath();
      ctx.arc(this.ball.x, this.ball.y, this.ball.r + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff922b';
    } else {
      ctx.fillStyle = text;
    }
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (!this.launched && !this.over) {
      ctx.fillStyle = text;
      ctx.globalAlpha = 0.72;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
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
      let x = ((e.clientX - r.left) / r.width) * this.W;
      if (this.effects.reverse > 0) x = this.W - x;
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
