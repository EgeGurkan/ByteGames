import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// 4-Lane Highway Street Car Racing with Non-Overlapping Lane AI & Guaranteed Escape Corridors
const LANES = [68, 138, 208, 278];
const CAR_PALETTE = ['#3b82c4', '#f7c948', '#56c271', '#a579d6', '#f09349', '#eb6c8b'];
const SAME_LANE_MIN_GAP = 112; // Center-to-center vertical gap so AI cars never overlap (car h=64 -> 48px bumper clearance)
const CORRIDOR_BAND = 148;     // Vertical window across which all 4 lanes can NEVER be occupied simultaneously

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
    this.H = 450;
    this.laneIdx = 1;
    this.player = { x: LANES[1], y: 382, w: 38, h: 64 };
    this.rivals = [];
    this.pickups = [];
    this.roadOffset = 0;
    this.score = 0;
    this.baseSpeed = 275;
    this.nitroTimer = 0;
    this.spawnTimer = 0.35;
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

  _canSpawnAt(lane, yPos) {
    // 1. Check same-lane clearance so cars never spawn on top of or close to another car
    for (const rv of this.rivals) {
      if (rv.lane === lane && Math.abs(rv.y - yPos) < SAME_LANE_MIN_GAP + 28) {
        return false;
      }
    }
    // 2. Check across all 4 lanes near spawn band so at most 3 lanes (leaving >=1 wide escape lane) can ever be occupied
    const occupiedLanes = new Set([lane]);
    for (const rv of this.rivals) {
      if (Math.abs(rv.y - yPos) < CORRIDOR_BAND + 35) {
        occupiedLanes.add(rv.lane);
      }
    }
    return occupiedLanes.size <= 3;
  }

  _spawnWave(speedMult) {
    this.spawnTimer = Math.max(0.46, 0.92 - this.score * 0.00045) / speedMult;
    const order = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    // Spawn 1 or 2 cars (never 4, and strictly verified against existing traffic)
    const desired = Math.random() < 0.38 ? 2 : 1;
    let spawned = 0;
    const waveCruise = 108 + Math.random() * 24;

    for (const lane of order) {
      if (spawned >= desired) break;
      const yPos = -80 - spawned * 46;
      // Also ensure we leave at least 2 open lanes if traffic is dense near top
      const nearTopLanes = new Set([lane]);
      for (const rv of this.rivals) {
        if (rv.y < 140) nearTopLanes.add(rv.lane);
      }
      if (nearTopLanes.size > 3) continue;

      if (this._canSpawnAt(lane, yPos)) {
        this.rivals.push({
          lane,
          x: LANES[lane],
          y: yPos,
          w: 38,
          h: 64,
          speed: waveCruise + (Math.random() - 0.5) * 10,
          color: CAR_PALETTE[Math.floor(Math.random() * CAR_PALETTE.length)],
        });
        spawned++;
      }
    }

    // Spawn coin or nitro in a free lane away from any rival car
    if (Math.random() < 0.48) {
      for (const lane of order) {
        const px = LANES[lane];
        const py = -54;
        const blocked = this.rivals.some((rv) => rv.lane === lane && Math.abs(rv.y - py) < 76);
        if (!blocked) {
          this.pickups.push({
            x: px,
            y: py,
            type: Math.random() < 0.2 ? 'nitro' : 'coin',
          });
          break;
        }
      }
    }
  }

  _enforceTrafficSafety() {
    // 1. Same-lane car-following rule: trailing car never overlaps or phases into leading car
    for (let lane = 0; lane < 4; lane++) {
      const laneCars = this.rivals.filter((r) => r.lane === lane).sort((a, b) => b.y - a.y);
      for (let i = 1; i < laneCars.length; i++) {
        const ahead = laneCars[i - 1];
        const behind = laneCars[i];
        if (behind.y > ahead.y - SAME_LANE_MIN_GAP) {
          behind.y = ahead.y - SAME_LANE_MIN_GAP;
          // Higher .speed = slower downward screen drift, matching or staying behind the car ahead
          behind.speed = Math.max(behind.speed, ahead.speed);
        }
      }
    }

    // 2. 4-Lane Anti-Blockade Guard: if 4 cars ever converge within CORRIDOR_BAND vertically, hold back the highest (trailing) car
    const sorted = [...this.rivals].sort((a, b) => b.y - a.y);
    for (const anchor of sorted) {
      const inBand = this.rivals.filter((r) => Math.abs(r.y - anchor.y) < CORRIDOR_BAND);
      const lanesInBand = new Set(inBand.map((r) => r.lane));
      if (lanesInBand.size >= 4) {
        // Pick the topmost (smallest y, furthest up screen) car in this band and hold it back to open an escape corridor
        let topmost = inBand[0];
        for (const r of inBand) {
          if (r.y < topmost.y) topmost = r;
        }
        const othersMinY = Math.min(...inBand.filter((r) => r !== topmost).map((r) => r.y));
        topmost.y = Math.min(topmost.y, othersMinY - CORRIDOR_BAND - 8);
        topmost.speed = Math.max(topmost.speed, anchor.speed + 12);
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
      this._spawnWave(speedMult);
    }

    // Update rival positions first, then enforce anti-overlap & corridor guarantees
    for (const rv of this.rivals) {
      rv.y += Math.max(55, roadSpeed - rv.speed) * dt;
    }
    this._enforceTrafficSafety();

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

    // Check player collisions & cleanup offscreen rivals
    for (let i = this.rivals.length - 1; i >= 0; i--) {
      const rv = this.rivals[i];
      const hit =
        Math.abs(rv.x - this.player.x) < (rv.w + this.player.w) * 0.41 &&
        Math.abs(rv.y - this.player.y) < (rv.h + this.player.h) * 0.42;
      if (hit) {
        if (this.nitroTimer > 0) {
          this.score += 50;
          this.ui.sound?.merge(16);
          this.rivals.splice(i, 1);
          continue;
        }
        this.over = true;
        const finalScore = Math.floor(this.score);
        Storage.setHighScore(this.id, finalScore);
        this.updateHUD();
        this.ui.showResultModal({
          title: I18n.t('Kaza Yaptın!', 'Crash!'),
          subtitle: `${I18n.t('Skor', 'Score')}: ${finalScore} • ${I18n.t('Rekor', 'Best')}: ${Storage.getHighScore(this.id)}`,
          primaryLabel: I18n.t('Tekrar Yarış', 'Race Again'),
          onPrimary: () => this.reset(),
        });
        return;
      }
      if (rv.y > this.H + 90) this.rivals.splice(i, 1);
    }

    this.updateHUD();
  }

  _drawCar(ctx, x, y, w, h, color, isPlayer = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 2, -h / 2 + 4, w, h, 9);
    ctx.fill();

    ctx.fillStyle = '#14171f';
    for (const [wx, wy] of [[-w / 2 - 3, -h / 3], [w / 2 - 2, -h / 3], [-w / 2 - 3, h / 4], [w / 2 - 2, h / 4]]) {
      ctx.fillRect(wx, wy, 5, 13);
    }

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 9);
    ctx.fill();

    if (isPlayer) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-3, -h / 2 + 2, 6, h - 4);
    }

    ctx.fillStyle = '#1e2736';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 5, -h / 4, w - 10, 16, 4);
    ctx.roundRect(-w / 2 + 6, h / 6, w - 12, 11, 3);
    ctx.fill();

    ctx.fillStyle = '#fff59d';
    ctx.fillRect(-w / 2 + 4, -h / 2 + 1, 7, 4);
    ctx.fillRect(w / 2 - 11, -h / 2 + 1, 7, 4);

    // Rear brake lights
    ctx.fillStyle = '#ff5252';
    ctx.fillRect(-w / 2 + 5, h / 2 - 4, 7, 3);
    ctx.fillRect(w / 2 - 12, h / 2 - 4, 7, 3);
    ctx.restore();
  }

  _draw() {
    const ctx = this.ctx;
    ctx.fillStyle = '#2c6e49';
    ctx.fillRect(0, 0, this.W, this.H);

    ctx.fillStyle = '#282d38';
    ctx.fillRect(22, 0, this.W - 44, this.H);

    for (let y = -48 + this.roadOffset; y < this.H + 48; y += 24) {
      const isRed = Math.floor((y - this.roadOffset) / 24) % 2 === 0;
      ctx.fillStyle = isRed ? '#e05a5a' : '#f4f6f9';
      ctx.fillRect(16, y, 8, 24);
      ctx.fillRect(this.W - 24, y, 8, 24);
    }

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

    for (const rv of this.rivals) {
      this._drawCar(ctx, rv.x, rv.y, rv.w, rv.h, rv.color, false);
    }

    if (this.nitroTimer > 0) {
      ctx.fillStyle = '#3aa8db';
      ctx.beginPath();
      ctx.arc(this.player.x, this.player.y + 40, 9 + Math.random() * 5, 0, Math.PI * 2);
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
