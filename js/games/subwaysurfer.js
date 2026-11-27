import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Subway Surfers Style Pseudo-3D 3-Lane Endless Runner:
// Trains (with roof-running!), Jump Hurdles, Slide Gates, Coins, Jetpack, Magnet & Hoverboard Shield!

export class SubwaySurferGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'subwaysurfer';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this._onKey = this._onKey.bind(this);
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
    this.W = 350;
    this.H = 445;
    this.horizonY = 92;
    this.playerZ = 0.87;
    this.lane = 0;       // -1, 0, +1
    this.laneSmooth = 0;
    this.yHeight = 0;    // Vertical height off ground (train roof = 48, jetpack = 105)
    this.vy = 0;
    this.groundH = 0;
    this.rollTimer = 0;
    this.speed = 0.62;   // z-units per second
    this.trackPhase = 0;

    this.score = 0;
    this.coins = 0;
    this.jetpack = 0;
    this.magnet = 0;
    this.board = 0;      // Hoverboard crash shield timer

    this.obstacles = []; // { lane, z, lenZ, type: 'train'|'ramp_train'|'low'|'high', color }
    this.pickups = [];   // { lane, z, h, type: 'coin'|'jetpack'|'magnet'|'board' }
    this.spawnTimer = 0.25;
    this.over = false;
    this.runAnim = 0;
    this.updateHUD();
  }

  moveLane(delta) {
    if (this.over) { this.reset(); return; }
    const next = Math.max(-1, Math.min(1, this.lane + delta));
    if (next !== this.lane) {
      // Prevent sideways clipping into a tall train side unless above its roof!
      const blocked = this.jetpack <= 0 && this.obstacles.some(
        (o) =>
          o.lane === next &&
          (o.type === 'train' || o.type === 'ramp_train') &&
          this.playerZ >= o.z - 0.03 &&
          this.playerZ <= o.z + o.lenZ &&
          this.yHeight < 42
      );
      if (blocked) {
        this.ui.sound?.error();
        return;
      }
      this.lane = next;
      this.ui.sound?.tap();
    }
  }

  jump() {
    if (this.over) { this.reset(); return; }
    if (this.jetpack > 0) return;
    if (this.yHeight <= this.groundH + 3) {
      this.rollTimer = 0;
      this.vy = 355;
      this.ui.sound?.place();
    }
  }

  roll() {
    if (this.over) { this.reset(); return; }
    if (this.jetpack > 0) return;
    this.rollTimer = 0.58;
    if (this.yHeight > this.groundH + 2) {
      this.vy = -460; // Fast slam down!
    }
    this.ui.sound?.tap();
  }

  _onKey(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); this.moveLane(-1); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); this.moveLane(1); }
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.code === 'Space') { e.preventDefault(); this.jump(); }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); this.roll(); }
  }

  // Project normalized lane (-1..1), depth z (0=horizon .. 1=bottom), height h (px at z=1)
  _proj(laneX, z, h = 0) {
    const p = Math.max(0.04, z);
    const scale = 0.22 + 0.88 * p;
    const x = this.W / 2 + laneX * 102 * scale;
    const baseY = this.horizonY + (this.H - 28 - this.horizonY) * Math.pow(p, 1.15);
    return { x, y: baseY - h * scale, baseY, scale };
  }

  _spawnPattern() {
    const lanes = [-1, 0, 1];
    for (let i = 2; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    // Spawn 1 or 2 obstacles, always leaving at least 1 passable lane (or ramp_train!)
    const count = Math.random() < 0.52 ? 2 : 1;
    const colors = ['#3b82c4', '#e05a5a', '#45a86b', '#d99b1e', '#8e6ccf'];

    for (let i = 0; i < count; i++) {
      const ln = lanes[i];
      const r = Math.random();
      let type = 'low';
      let lenZ = 0.05;
      if (r < 0.36) { type = 'train'; lenZ = 0.22; }
      else if (r < 0.56) { type = 'ramp_train'; lenZ = 0.24; }
      else if (r < 0.78) { type = 'low'; lenZ = 0.045; }
      else { type = 'high'; lenZ = 0.045; }

      this.obstacles.push({
        lane: ln,
        z: -0.15 - i * 0.06,
        lenZ,
        type,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    // Coin line in the open lane (lanes[count]) or powerup
    const freeLane = lanes[count] ?? lanes[0];
    if (Math.random() < 0.22) {
      const pTypes = ['jetpack', 'magnet', 'board'];
      this.pickups.push({
        lane: freeLane,
        z: -0.1,
        h: 16,
        type: pTypes[Math.floor(Math.random() * pTypes.length)],
      });
    } else {
      for (let k = 0; k < 4; k++) {
        this.pickups.push({
          lane: freeLane,
          z: -0.06 - k * 0.065,
          h: 14,
          type: 'coin',
        });
      }
    }
  }

  _loop(now) {
    const dt = Math.min(0.032, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.over) this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    this.runAnim += dt * 14;
    if (this.rollTimer > 0) this.rollTimer = Math.max(0, this.rollTimer - dt);
    if (this.magnet > 0) this.magnet = Math.max(0, this.magnet - dt);
    if (this.board > 0) this.board = Math.max(0, this.board - dt);

    const jetActive = this.jetpack > 0;
    if (jetActive) {
      this.jetpack = Math.max(0, this.jetpack - dt);
      this.yHeight += (108 - this.yHeight) * Math.min(1, dt * 8);
      this.vy = 0;
      if (Math.random() < 0.35) {
        this.pickups.push({ lane: [-1, 0, 1][Math.floor(Math.random() * 3)], z: 0.02, h: 108, type: 'coin' });
      }
    }

    const curSpeed = (this.speed + Math.min(0.55, this.score * 0.00018)) * (jetActive ? 1.45 : 1);
    this.trackPhase = (this.trackPhase + curSpeed * dt * 12) % 1;
    this.score += curSpeed * dt * 55;
    Storage.setHighScore(this.id, Math.floor(this.score));

    this.laneSmooth += (this.lane - this.laneSmooth) * Math.min(1, dt * 16);

    // Determine current train roof height under player
    let supportH = 0;
    for (const o of this.obstacles) {
      if (
        (o.type === 'train' || o.type === 'ramp_train') &&
        Math.abs(o.lane - this.laneSmooth) < 0.42 &&
        this.playerZ >= o.z - 0.03 &&
        this.playerZ <= o.z + o.lenZ + 0.02
      ) {
        if (o.type === 'ramp_train' && this.playerZ < o.z + 0.07) {
          supportH = Math.max(supportH, 48);
          this.yHeight = Math.max(this.yHeight, 48);
        } else if (this.yHeight >= 38) {
          supportH = Math.max(supportH, 48);
        }
      }
    }
    this.groundH = supportH;

    if (!jetActive) {
      this.yHeight += this.vy * dt;
      this.vy -= 980 * dt;
      if (this.yHeight <= this.groundH) {
        this.yHeight = this.groundH;
        this.vy = 0;
      }
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.48, 0.92 - this.score * 0.00015) / (jetActive ? 1.4 : 1);
      this._spawnPattern();
    }

    // Move pickups & magnet attraction
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.z += curSpeed * dt;
      if (pk.type === 'coin' && this.magnet > 0 && pk.z > 0.35 && pk.z < 0.98) {
        pk.lane += (this.laneSmooth - pk.lane) * Math.min(1, dt * 10);
        pk.h += (this.yHeight + 14 - pk.h) * Math.min(1, dt * 10);
      }
      if (
        Math.abs(pk.z - this.playerZ) < 0.065 &&
        Math.abs(pk.lane - this.laneSmooth) < 0.48 &&
        Math.abs(pk.h - (this.yHeight + 16)) < 36
      ) {
        if (pk.type === 'coin') {
          this.coins += 1;
          this.score += 12;
          this.ui.sound?.tap();
        } else if (pk.type === 'jetpack') {
          this.jetpack = 5.0;
          this.ui.sound?.powerup?.(false);
          this.ui.showToast('🚀 JETPACK!', 1000);
        } else if (pk.type === 'magnet') {
          this.magnet = 7.5;
          this.ui.sound?.powerup?.(false);
          this.ui.showToast(I18n.t('🧲 Altın Mıknatısı!', '🧲 Coin Magnet!'), 1000);
        } else if (pk.type === 'board') {
          this.board = 9.0;
          this.ui.sound?.powerup?.(false);
          this.ui.showToast(I18n.t('🛹 Kaykay Kalkanı!', '🛹 Hoverboard Shield!'), 1000);
        }
        this.pickups.splice(i, 1);
      } else if (pk.z > 1.15) {
        this.pickups.splice(i, 1);
      }
    }

    // Move obstacles & check collisions
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.z += (o.type === 'train' ? curSpeed * 1.18 : curSpeed) * dt;

      if (!jetActive && Math.abs(o.lane - this.laneSmooth) < 0.42) {
        const inFrontZ = this.playerZ >= o.z - 0.025 && this.playerZ <= o.z + o.lenZ;
        if (inFrontZ) {
          let crashed = false;
          if (o.type === 'low' && this.yHeight < 28) crashed = true;
          else if (o.type === 'high' && this.rollTimer <= 0 && this.yHeight < 55) crashed = true;
          else if (o.type === 'train' && this.yHeight < 40) crashed = true;
          // ramp_train lets you run up onto the roof from the front!

          if (crashed) {
            if (this.board > 0) {
              this.board = 0;
              this.obstacles.splice(i, 1);
              this.ui.sound?.clear(2);
              this.ui.showToast(I18n.t('🛹 Kaykay Seni Kurtardı!', '🛹 Saved by Hoverboard!'), 1000);
              continue;
            }
            this.over = true;
            const sc = Math.floor(this.score);
            Storage.setHighScore(this.id, sc);
            this.updateHUD();
            this.ui.showResultModal({
              title: I18n.t('Yakalandın!', 'Wipeout!'),
              subtitle: `${I18n.t('Skor', 'Score')}: ${sc} • 🪙 ${this.coins} • ${I18n.t('Rekor', 'Best')}: ${Storage.getHighScore(this.id)}`,
              primaryLabel: I18n.t('Tekrar Koş', 'Run Again'),
              onPrimary: () => this.reset(),
            });
            return;
          }
        }
      }

      if (o.z > 1.2) this.obstacles.splice(i, 1);
    }

    this.updateHUD();
  }

  _draw() {
    const ctx = this.ctx;
    // Dusk Metro Sky
    const sky = ctx.createLinearGradient(0, 0, 0, this.horizonY);
    sky.addColorStop(0, '#182238');
    sky.addColorStop(1, '#334973');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.W, this.horizonY);

    // City silhouette
    ctx.fillStyle = '#12192b';
    for (const [bx, bw, bh] of [[12, 34, 38], [50, 28, 52], [86, 40, 32], [225, 36, 46], [268, 30, 56], [304, 38, 36]]) {
      ctx.fillRect(bx, this.horizonY - bh, bw, bh);
    }

    // Track bed gravel
    ctx.fillStyle = '#252830';
    ctx.fillRect(0, this.horizonY, this.W, this.H - this.horizonY);

    // Perspective track corridor
    const topL = this._proj(-1.55, 0.04), topR = this._proj(1.55, 0.04);
    const botL = this._proj(-1.55, 1.05), botR = this._proj(1.55, 1.05);
    ctx.fillStyle = '#343946';
    ctx.beginPath();
    ctx.moveTo(topL.x, topL.baseY);
    ctx.lineTo(topR.x, topR.baseY);
    ctx.lineTo(botR.x, botR.baseY);
    ctx.lineTo(botL.x, botL.baseY);
    ctx.closePath();
    ctx.fill();

    // Sleepers & steel rails for all 3 lanes
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    for (let s = 0; s < 12; s++) {
      const z = ((s + this.trackPhase) / 12);
      for (const ln of [-1, 0, 1]) {
        const p1 = this._proj(ln - 0.32, z), p2 = this._proj(ln + 0.32, z);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.baseY);
        ctx.lineTo(p2.x, p2.baseY);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = '#8b95a5';
    ctx.lineWidth = 2;
    for (const ln of [-1, 0, 1]) {
      for (const side of [-0.26, 0.26]) {
        const a = this._proj(ln + side, 0.04), b = this._proj(ln + side, 1.05);
        ctx.beginPath();
        ctx.moveTo(a.x, a.baseY);
        ctx.lineTo(b.x, b.baseY);
        ctx.stroke();
      }
    }

    // Depth-sort obstacles & pickups from back (small z) to front (large z)
    const renderList = [
      ...this.obstacles.map((o) => ({ kind: 'obs', zKey: o.z + o.lenZ * 0.5, o })),
      ...this.pickups.map((p) => ({ kind: 'pk', zKey: p.z, p })),
    ].sort((a, b) => a.zKey - b.zKey);

    for (const item of renderList) {
      if (item.kind === 'pk') {
        const pk = item.p;
        if (pk.z < 0.04) continue;
        const pt = this._proj(pk.lane, pk.z, pk.h);
        const r = Math.max(4, 12 * pt.scale);
        ctx.fillStyle = pk.type === 'coin' ? '#f7c948' : pk.type === 'jetpack' ? '#ff6b6b' : pk.type === 'magnet' ? '#54b7e0' : '#56c271';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
        if (pk.type !== 'coin') {
          ctx.font = `${Math.max(9, Math.round(13 * pt.scale))}px system-ui`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pk.type === 'jetpack' ? '🚀' : pk.type === 'magnet' ? '🧲' : '🛹', pt.x, pt.y);
        }
      } else {
        const o = item.o;
        const zFront = Math.min(1.12, o.z + o.lenZ);
        const zBack = Math.max(0.04, o.z);
        if (zFront <= 0.05) continue;
        const front = this._proj(o.lane, zFront, 0);
        const back = this._proj(o.lane, zBack, 0);
        const wF = 68 * front.scale;
        const wB = 68 * back.scale;

        if (o.type === 'train' || o.type === 'ramp_train') {
          const hF = 50 * front.scale;
          const hB = 50 * back.scale;
          // Roof polygon
          ctx.fillStyle = '#d8dee9';
          ctx.beginPath();
          ctx.moveTo(back.x - wB / 2, back.baseY - hB);
          ctx.lineTo(back.x + wB / 2, back.baseY - hB);
          ctx.lineTo(front.x + wF / 2, front.baseY - hF);
          ctx.lineTo(front.x - wF / 2, front.baseY - hF);
          ctx.closePath();
          ctx.fill();

          // Train Front Face (or yellow boarding ramp!)
          ctx.fillStyle = o.color;
          ctx.beginPath();
          ctx.roundRect(front.x - wF / 2, front.baseY - hF, wF, hF, 6 * front.scale);
          ctx.fill();

          if (o.type === 'ramp_train') {
            ctx.fillStyle = '#f7c948';
            ctx.beginPath();
            ctx.moveTo(front.x - wF / 2, front.baseY);
            ctx.lineTo(front.x + wF / 2, front.baseY);
            ctx.lineTo(front.x + wF / 2 - 4, front.baseY - hF * 0.85);
            ctx.lineTo(front.x - wF / 2 + 4, front.baseY - hF * 0.85);
            ctx.closePath();
            ctx.fill();
          } else {
            // Windshield + headlights
            ctx.fillStyle = '#1b2230';
            ctx.fillRect(front.x - wF * 0.36, front.baseY - hF * 0.82, wF * 0.72, hF * 0.34);
            ctx.fillStyle = '#fff59d';
            ctx.beginPath();
            ctx.arc(front.x - wF * 0.26, front.baseY - hF * 0.2, 3.5 * front.scale, 0, Math.PI * 2);
            ctx.arc(front.x + wF * 0.26, front.baseY - hF * 0.2, 3.5 * front.scale, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (o.type === 'low') {
          const hF = 24 * front.scale;
          ctx.fillStyle = '#e04f4f';
          ctx.fillRect(front.x - wF / 2, front.baseY - hF, wF, hF * 0.55);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(front.x - wF * 0.2, front.baseY - hF, wF * 0.4, hF * 0.55);
          ctx.fillStyle = '#8d99ae';
          ctx.fillRect(front.x - wF * 0.42, front.baseY - hF, 4, hF);
          ctx.fillRect(front.x + wF * 0.42 - 4, front.baseY - hF, 4, hF);
        } else if (o.type === 'high') {
          const topH = 56 * front.scale;
          const gapH = 26 * front.scale;
          ctx.fillStyle = '#8d99ae';
          ctx.fillRect(front.x - wF * 0.45, front.baseY - topH, 4, topH);
          ctx.fillRect(front.x + wF * 0.45 - 4, front.baseY - topH, 4, topH);
          ctx.fillStyle = '#f09349';
          ctx.fillRect(front.x - wF / 2, front.baseY - topH, wF, topH - gapH);
        }
      }
    }

    // Draw Runner Character
    const pPt = this._proj(this.laneSmooth, this.playerZ, this.yHeight);
    const gPt = this._proj(this.laneSmooth, this.playerZ, this.groundH);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(gPt.x, gPt.y, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.board > 0) {
      ctx.fillStyle = '#56c271';
      ctx.beginPath();
      ctx.ellipse(pPt.x, pPt.y + 2, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const bodyH = this.rollTimer > 0 ? 22 : 42;
    // Hoodie torso
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.roundRect(pPt.x - 12, pPt.y - bodyH, 24, bodyH - 8, 7);
    ctx.fill();
    // Cap & Head
    ctx.fillStyle = '#ffe0bd';
    ctx.beginPath();
    ctx.arc(pPt.x, pPt.y - bodyH - 7, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3aa8db';
    ctx.beginPath();
    ctx.arc(pPt.x, pPt.y - bodyH - 9, 9.5, Math.PI, 0);
    ctx.fill();
    // Animated sneakers
    const stride = Math.sin(this.runAnim) * 4;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pPt.x - 10, pPt.y - 8 + stride, 7, 8);
    ctx.fillRect(pPt.x + 3, pPt.y - 8 - stride, 7, 8);

    // Active powerup timers top-left
    let py = 18;
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (const [val, lbl, col] of [[this.jetpack, '🚀', '#ff6b6b'], [this.magnet, '🧲', '#54b7e0'], [this.board, '🛹', '#56c271']]) {
      if (val > 0) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(8, py - 12, 54, 18, 9);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.fillText(`${lbl} ${Math.ceil(val)}s`, 14, py + 1);
        py += 22;
      }
    }
  }

  updateHUD() {
    const sc = Math.floor(this.score);
    this.hudEl.querySelector('#ss-score').textContent = sc;
    this.hudEl.querySelector('#ss-coins').textContent = `🪙 ${this.coins}`;
    this.hudEl.querySelector('#ss-best').textContent = Math.max(sc, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SKOR', 'SCORE')}</span><span class="hud-value" id="ss-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('ALTIN', 'COINS')}</span><span class="hud-value" id="ss-coins">🪙 0</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('REKOR', 'BEST')}</span><span class="hud-value" id="ss-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="pin-wrap">
        <canvas id="ss-canvas" width="350" height="445" class="arcade-canvas" style="touch-action:none"></canvas>
        <div class="pin-flippers" style="grid-template-columns:repeat(4,1fr);display:grid;gap:6px;width:100%">
          <button class="pin-btn" id="ss-l" type="button">◀</button>
          <button class="pin-btn" id="ss-u" type="button">▲ ${I18n.t('Zıpla', 'Jump')}</button>
          <button class="pin-btn" id="ss-d" type="button">▼ ${I18n.t('Kay', 'Roll')}</button>
          <button class="pin-btn" id="ss-r" type="button">▶</button>
        </div>
      </div>
    `;
    this.canvas = this.stageEl.querySelector('#ss-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.stageEl.querySelector('#ss-l').addEventListener('click', () => this.moveLane(-1));
    this.stageEl.querySelector('#ss-r').addEventListener('click', () => this.moveLane(1));
    this.stageEl.querySelector('#ss-u').addEventListener('click', () => this.jump());
    this.stageEl.querySelector('#ss-d').addEventListener('click', () => this.roll());

    let sx = 0, sy = 0, swiped = false;
    this.canvas.addEventListener('pointerdown', (e) => {
      sx = e.clientX; sy = e.clientY; swiped = false;
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (swiped || (e.buttons === 0 && e.pointerType === 'mouse')) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.hypot(dx, dy) > 26) {
        swiped = true;
        if (Math.abs(dx) > Math.abs(dy)) this.moveLane(dx > 0 ? 1 : -1);
        else if (dy < 0) this.jump();
        else this.roll();
      }
    });

    this.toolbarEl.innerHTML = `<button class="tool-btn" id="ss-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#ss-restart').addEventListener('click', () => this.reset());
  }
}
