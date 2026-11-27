import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// 4-Lane Highway Street Car Racing with Coins, Nitro Boost & Rival Traffic!
const LANES = [68, 138, 208, 278];
const CAR_PALETTE = ['#3b82c4', '#f7c948', '#56c271', '#a579d6', '#f09349', '#eb6c8b'];

export class CarRacingGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'carracing';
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
    this.W = 346;
    this.H = 480;
    this.laneIdx = 1;
    this.player = { x: LANES[1], y: 392, w: 38, h: 66 };
    this.rivals = [];
    this.pickups = [];
    this.roadOffset = 0;
    this.score = 0;
    this.baseSpeed = 270;
    this.nitroTimer = 0;
    this.spawnTimer = 0.4;
    this.over = false;
    this.updateHUD();
  }

  shiftLane(delta) {
    if (this.over) {
      this.reset();
      return;
    }
    const next = Math.max(0, Math.min(3, this.laneIdx + delta));
    if (next !== this.laneIdx) {
      this.laneIdx = next;
      this.ui.sound?.tap();
    }
  }

  _onKey(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); this.shiftLane(-1); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); this.shiftLane(1); }
  }

  _loop(now) {
    const dt = Math.min(0.032, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.over) this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    if (this.nitroTimer > 0) this.nitroTimer = Math.max(0, this.nitroTimer - dt);
    const speedMult = this.nitroTimer > 0 ? 1.65 : 1;
    const roadSpeed = (this.baseSpeed + Math.min(220, this.score * 0.25)) * speedMult;

    this.roadOffset = (this.roadOffset + roadSpeed * dt) % 48;
    const targetX = LANES[this.laneIdx];
    this.player.x += (targetX - this.player.x) * Math.min(1, dt * 16);

    this.score += dt * (this.nitroTimer > 0 ? 28 : 12);
    Storage.setHighScore(this.id, Math.floor(this.score));

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.42, 0.95 - this.score * 0.0005) / speedMult;
      // Spawn 1 to 2 rival cars leaving at least 1 clear lane
      const avail = [0, 1, 2, 3];
      for (let i = 3; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [avail[i], avail[j]] = [avail[j], avail[i]];
      }
      const cnt = Math.random() < 0.4 ? 2 : 1;
      for (let i = 0; i < cnt; i++) {
        this.rivals.push({
          lane: avail[i],
          x: LANES[avail[i]],
          y: -80 - i * 35,
          w: 38,
          h: 64,
          speed: 90 + Math.random() * 65,
          color: CAR_PALETTE[Math.floor(Math.random() * CAR_PALETTE.length)],
        });
      }
      if (Math.random() < 0.45) {
        this.pickups.push({
          x: LANES[avail[cnt]],
          y: -50,
          type: Math.random() < 0.22 ? 'nitro' : 'coin',
        });
      }
    }

    // Update pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.y += roadSpeed * 0.85 * dt;
      if (Math.hypot(pk.x - this.player.x, pk.y - this.player.y) < 30) {
        if (pk.type === 'nitro') {
          this.nitroTimer = 3.5;
          this.ui.sound?.clear(2);
          this.ui.showToast('⚡ NITRO BOOST!', 900);
        } else {
          this.score += 35;
          this.ui.sound?.place();
        }
        this.pickups.splice(i, 1);
      } else if (pk.y > this.H + 40) {
        this.pickups.splice(i, 1);
      }
    }

    // Update rival cars
    for (let i = this.rivals.length - 1; i >= 0; i--) {
      const rv = this.rivals[i];
      rv.y += (roadSpeed - rv.speed) * dt;
      const hit =
        Math.abs(rv.x - this.player.x) < (rv.w + this.player.w) * 0.42 &&
        Math.abs(rv.y - this.player.y) < (rv.h + this.player.h) * 0.43;
      if (hit) {
        if (this.nitroTimer > 0) {
          // Nitro smashes rivals aside for bonus!
          this.score += 50;
          this.ui.sound?.merge(16);
          this.rivals.splice(i, 1);
          continue;
        }
        this.over = true;
        const finalScore = Math.floor(this.score);
        Storage.setHighScore(this.id, finalScore);
        this.updateHUD();
        this.ui.sound?.lose();
        this.ui.showResultModal({
          title: I18n.t('Kaza Yaptın!', 'Crash!'),
          subtitle: `${I18n.t('Skor', 'Score')}: ${finalScore} • ${I18n.t('Rekor', 'Best')}: ${Storage.getHighScore(this.id)}`,
          primaryLabel: I18n.t('Tekrar Yarış', 'Race Again'),
          onPrimary: () => this.reset(),
        });
        return;
      }
      if (rv.y > this.H + 80) this.rivals.splice(i, 1);
    }

    this.updateHUD();
  }

  _drawCar(ctx, x, y, w, h, color, isPlayer = false) {
    ctx.save();
    ctx.translate(x, y);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 2, -h / 2 + 4, w, h, 9);
    ctx.fill();
    // Wheels
    ctx.fillStyle = '#14171f';
    for (const [wx, wy] of [[-w / 2 - 3, -h / 3], [w / 2 - 2, -h / 3], [-w / 2 - 3, h / 4], [w / 2 - 2, h / 4]]) {
      ctx.fillRect(wx, wy, 5, 13);
    }
    // Body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 9);
    ctx.fill();
    // Racing stripe for player
    if (isPlayer) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-3, -h / 2 + 2, 6, h - 4);
    }
    // Windshield & rear glass
    ctx.fillStyle = '#1e2736';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 5, -h / 4, w - 10, 16, 4);
    ctx.roundRect(-w / 2 + 6, h / 6, w - 12, 11, 3);
    ctx.fill();
    // Headlights
    ctx.fillStyle = '#fff59d';
    ctx.fillRect(-w / 2 + 4, -h / 2 + 1, 7, 4);
    ctx.fillRect(w / 2 - 11, -h / 2 + 1, 7, 4);
    ctx.restore();
  }

  _draw() {
    const ctx = this.ctx;
    // Grass shoulders
    ctx.fillStyle = '#2c6e49';
    ctx.fillRect(0, 0, this.W, this.H);

    // Asphalt highway
    ctx.fillStyle = '#282d38';
    ctx.fillRect(22, 0, this.W - 44, this.H);

    // Red/White Racing Curbs
    for (let y = -48 + this.roadOffset; y < this.H + 48; y += 24) {
      const isRed = Math.floor((y - this.roadOffset) / 24) % 2 === 0;
      ctx.fillStyle = isRed ? '#e05a5a' : '#f4f6f9';
      ctx.fillRect(16, y, 8, 24);
      ctx.fillRect(this.W - 24, y, 8, 24);
    }

    // Lane dividers
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([20, 28]);
    ctx.lineDashOffset = -this.roadOffset;
    for (const lx of [103, 173, 243]) {
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, this.H);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Pickups
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const pk of this.pickups) {
      ctx.fillStyle = pk.type === 'nitro' ? '#3aa8db' : '#f7c948';
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.fillText(pk.type === 'nitro' ? '⚡' : '$', pk.x, pk.y + 1);
    }

    // Rival cars
    for (const rv of this.rivals) {
      this._drawCar(ctx, rv.x, rv.y, rv.w, rv.h, rv.color, false);
    }

    // Player car + Nitro flame
    if (this.nitroTimer > 0) {
      ctx.fillStyle = '#3aa8db';
      ctx.beginPath();
      ctx.arc(this.player.x, this.player.y + 42, 9 + Math.random() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    this._drawCar(ctx, this.player.x, this.player.y, this.player.w, this.player.h, '#e04f4f', true);
  }

  updateHUD() {
    const sc = Math.floor(this.score);
    const kmh = Math.floor((140 + Math.min(140, sc * 0.15)) * (this.nitroTimer > 0 ? 1.5 : 1));
    this.hudEl.querySelector('#cr-score').textContent = sc;
    this.hudEl.querySelector('#cr-spd').textContent = `${kmh} km/h`;
    this.hudEl.querySelector('#cr-best').textContent = Math.max(sc, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SKOR', 'SCORE')}</span><span class="hud-value" id="cr-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('HIZ', 'SPEED')}</span><span class="hud-value" id="cr-spd">140 km/h</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('REKOR', 'BEST')}</span><span class="hud-value" id="cr-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="pin-wrap">
        <canvas id="cr-canvas" width="346" height="450" class="arcade-canvas"></canvas>
        <div class="pin-flippers">
          <button class="pin-btn" id="cr-l" type="button">◀ ${I18n.t('SOL ŞERİT', 'LEFT')}</button>
          <button class="pin-btn" id="cr-r" type="button">${I18n.t('SAĞ ŞERİT', 'RIGHT')} ▶</button>
        </div>
      </div>
    `;
    this.canvas = this.stageEl.querySelector('#cr-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.stageEl.querySelector('#cr-l').addEventListener('click', () => this.shiftLane(-1));
    this.stageEl.querySelector('#cr-r').addEventListener('click', () => this.shiftLane(1));
    this.canvas.addEventListener('pointerdown', (e) => {
      const r = this.canvas.getBoundingClientRect();
      if (e.clientX - r.left < r.width / 2) this.shiftLane(-1);
      else this.shiftLane(1);
    });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="cr-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#cr-restart').addEventListener('click', () => this.reset());
  }
}
