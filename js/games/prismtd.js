import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Prism Defense (prism-ucd inspired Minimalist Glowing Geometric Neon Tower Defense):
// Defend the Central/End Prism Core with 4 Upgradeable Geometric Prism Towers + Active Core Pulse!

const PATH_PTS = [
  { x: 24, y: 52 },
  { x: 312, y: 52 },
  { x: 312, y: 146 },
  { x: 52, y: 146 },
  { x: 52, y: 244 },
  { x: 312, y: 244 },
  { x: 312, y: 342 },
  { x: 178, y: 342 }, // Glowing Prism Core!
];

const BUILD_SLOTS = [
  { x: 105, y: 99 }, { x: 185, y: 99 }, { x: 265, y: 99 },
  { x: 105, y: 195 }, { x: 185, y: 195 }, { x: 265, y: 195 },
  { x: 95, y: 293 }, { x: 178, y: 293 }, { x: 260, y: 293 },
  { x: 64, y: 350 },
];

const TOWERS = {
  laser: { id: 'laser', icon: '▲', cost: 50, range: 96, rate: 0.42, dmg: 16, color: '#00f5d4', tr: 'Lazer', en: 'Laser' },
  cryo:  { id: 'cryo',  icon: '◆', cost: 70, range: 90, rate: 0.65, dmg: 11, color: '#4cc9f0', tr: 'Buzul', en: 'Cryo' },
  pulse: { id: 'pulse', icon: '⬡', cost: 90, range: 78, rate: 1.05, dmg: 22, color: '#ff4d8d', tr: 'Nabız', en: 'Pulse' },
  beam:  { id: 'beam',  icon: '★', cost: 120, range: 138, rate: 1.25, dmg: 52, color: '#fee440', tr: 'Prizma', en: 'Prism' },
};

export class PrismTDGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'prismtd';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
  }

  init() {
    this._computeSegments();
    this.buildDOM();
    this.reset();
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
  }

  _computeSegments() {
    this.segs = [];
    this.totalLen = 0;
    for (let i = 0; i < PATH_PTS.length - 1; i++) {
      const a = PATH_PTS[i], b = PATH_PTS[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      this.segs.push({ a, b, len, start: this.totalLen });
      this.totalLen += len;
    }
  }

  _posAtDist(d) {
    const clamped = Math.max(0, Math.min(this.totalLen, d));
    for (const s of this.segs) {
      if (clamped <= s.start + s.len) {
        const t = (clamped - s.start) / (s.len || 1);
        return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t };
      }
    }
    return { ...PATH_PTS[PATH_PTS.length - 1] };
  }

  reset() {
    this.W = 356;
    this.H = 388;
    this.energy = 130;
    this.coreHp = 15;
    this.wave = 1;
    this.score = 0;
    this.fast = false;
    this.selectedType = 'laser';
    this.towers = BUILD_SLOTS.map(() => null); // { type, lvl, cd }
    this.enemies = [];
    this.beams = [];
    this.rings = [];
    this.corePulseCd = 0;
    this.over = false;
    this.clock = 0;
    this._startWave(1);
    this.renderDock();
    this.updateHUD();
  }

  _startWave(w) {
    this.wave = w;
    this.spawnQueue = [];
    const count = 6 + w * 3;
    for (let i = 0; i < count; i++) {
      let kind = 'scout'; // Triangle
      if (w >= 2 && i % 4 === 2) kind = 'tank'; // Square
      if (w >= 3 && i % 5 === 4) kind = 'prism'; // Fast Diamond
      if (i === count - 1 && w % 2 === 0) kind = 'boss'; // Hex Boss
      const hpMult = 1 + (w - 1) * 0.34;
      const baseHp = kind === 'boss' ? 210 : kind === 'tank' ? 82 : kind === 'prism' ? 48 : 34;
      const spd = kind === 'prism' ? 84 : kind === 'scout' ? 66 : kind === 'boss' ? 38 : 48;
      const reward = kind === 'boss' ? 35 : kind === 'tank' ? 14 : 10;
      this.spawnQueue.push({
        dist: 0,
        hp: Math.round(baseHp * hpMult),
        maxHp: Math.round(baseHp * hpMult),
        speed: spd,
        slowTimer: 0,
        kind,
        reward,
      });
    }
    this.spawnTimer = 0.6;
    this.waveRest = 0;
  }

  triggerCorePulse() {
    if (this.over || this.corePulseCd > 0) return;
    this.corePulseCd = 11;
    const core = PATH_PTS[PATH_PTS.length - 1];
    this.rings.push({ x: core.x, y: core.y, r: 8, maxR: 260, color: '#ff4d8d', life: 0.45 });
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hp -= 35 + this.wave * 8;
      e.dist = Math.max(0, e.dist - 42); // Knockback!
      e.slowTimer = 2.0;
      if (e.hp <= 0) this._killEnemy(i);
    }
    this.ui.sound?.clear(2);
    this.renderDock();
  }

  tapSlot(slotIdx) {
    if (this.over) return;
    const existing = this.towers[slotIdx];
    if (!existing) {
      const spec = TOWERS[this.selectedType];
      if (this.energy < spec.cost) {
        this.ui.sound?.error();
        this.ui.showToast(I18n.t(`Yetersiz Enerji! (${spec.cost}⚡ gerekli)`, `Need ${spec.cost}⚡ Energy!`), 950);
        return;
      }
      this.energy -= spec.cost;
      this.towers[slotIdx] = { type: spec.id, lvl: 1, cd: 0 };
      this.rings.push({ x: BUILD_SLOTS[slotIdx].x, y: BUILD_SLOTS[slotIdx].y, r: 6, maxR: spec.range, color: spec.color, life: 0.35 });
      this.ui.sound?.place();
      this.updateHUD();
      return;
    }

    // Upgrade existing tower up to Lv.3!
    if (existing.lvl < 3) {
      const baseCost = TOWERS[existing.type].cost;
      const upCost = Math.round(baseCost * (existing.lvl === 1 ? 0.85 : 1.35));
      if (this.energy < upCost) {
        this.ui.sound?.error();
        this.ui.showToast(I18n.t(`Yükseltme için ${upCost}⚡ gerekli!`, `Upgrade costs ${upCost}⚡!`), 950);
        return;
      }
      this.energy -= upCost;
      existing.lvl += 1;
      const spec = TOWERS[existing.type];
      this.rings.push({ x: BUILD_SLOTS[slotIdx].x, y: BUILD_SLOTS[slotIdx].y, r: 8, maxR: spec.range * (1 + (existing.lvl - 1) * 0.14), color: spec.color, life: 0.35 });
      this.ui.sound?.merge(16);
      this.ui.showToast(`${I18n.t(spec.tr, spec.en)} Lv.${existing.lvl}!`, 800);
      this.updateHUD();
    } else {
      this.ui.showToast(I18n.t('Maksimum Seviye (Lv.3)!', 'Max Level (Lv.3)!'), 800);
    }
  }

  _killEnemy(idx) {
    const e = this.enemies[idx];
    const p = this._posAtDist(e.dist);
    this.energy += e.reward;
    this.score += e.reward * 5;
    Storage.setHighScore(this.id, this.score);
    this.rings.push({ x: p.x, y: p.y, r: 4, maxR: 26, color: '#00f5d4', life: 0.25 });
    this.enemies.splice(idx, 1);
    this.updateHUD();
  }

  _loop(now) {
    const rawDt = Math.min(0.035, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const dt = rawDt * (this.fast ? 1.85 : 1);
    this.clock += dt;
    if (!this.over) this._update(dt);
    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    if (this.corePulseCd > 0) {
      const wasPos = this.corePulseCd > 0;
      this.corePulseCd = Math.max(0, this.corePulseCd - dt);
      if (wasPos && this.corePulseCd === 0) this.renderDock();
    }

    // Spawn enemies in wave
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = Math.max(0.38, 0.85 - this.wave * 0.04);
        this.enemies.push(this.spawnQueue.shift());
      }
    } else if (this.enemies.length === 0) {
      this.waveRest += dt;
      if (this.waveRest >= 1.1) {
        this.energy += 25;
        this.score += 50;
        Storage.setHighScore(this.id, this.score);
        this.ui.sound?.clear(1);
        this.ui.showToast(`${I18n.t('Dalga', 'Wave')} ${this.wave + 1}! +25⚡`, 900);
        this._startWave(this.wave + 1);
        this.updateHUD();
      }
    }

    // Update enemies along path
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      const spd = e.speed * (e.slowTimer > 0 ? 0.55 : 1);
      e.dist += spd * dt;
      if (e.dist >= this.totalLen) {
        this.enemies.splice(i, 1);
        this.coreHp -= e.kind === 'boss' ? 3 : 1;
        this.ui.sound?.error();
        this.updateHUD();
        if (this.coreHp <= 0) {
          this.coreHp = 0;
          this.over = true;
          Storage.setHighScore(this.id, this.score);
          this.ui.showResultModal({
            title: I18n.t('Prizma Çekirdeği Kırıldı!', 'Prism Core Shattered!'),
            subtitle: `${I18n.t('Dalga', 'Wave')}: ${this.wave} • ${I18n.t('Skor', 'Score')}: ${this.score}`,
            primaryLabel: I18n.t('Yeniden Savun', 'Defend Again'),
            onPrimary: () => this.reset(),
          });
          return;
        }
      }
    }

    // Towers target & fire
    this.towers.forEach((tw, idx) => {
      if (!tw) return;
      tw.cd = Math.max(0, tw.cd - dt);
      if (tw.cd > 0) return;

      const spec = TOWERS[tw.type];
      const pos = BUILD_SLOTS[idx];
      const range = spec.range * (1 + (tw.lvl - 1) * 0.14);
      const dmg = spec.dmg * (1 + (tw.lvl - 1) * 0.55);

      if (tw.type === 'pulse') {
        // Radial AoE pulse like prism-ucd PULSE!
        let hitAny = false;
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const ep = this._posAtDist(this.enemies[i].dist);
          if (Math.hypot(ep.x - pos.x, ep.y - pos.y) <= range) {
            hitAny = true;
            this.enemies[i].hp -= dmg;
            if (this.enemies[i].hp <= 0) this._killEnemy(i);
          }
        }
        if (hitAny) {
          tw.cd = spec.rate / (1 + (tw.lvl - 1) * 0.12);
          this.rings.push({ x: pos.x, y: pos.y, r: 8, maxR: range, color: spec.color, life: 0.28 });
          this.ui.sound?.tap();
        }
        return;
      }

      // Pick furthest-along enemy in range
      let bestIdx = -1;
      let bestDist = -1;
      for (let i = 0; i < this.enemies.length; i++) {
        const ep = this._posAtDist(this.enemies[i].dist);
        if (Math.hypot(ep.x - pos.x, ep.y - pos.y) <= range && this.enemies[i].dist > bestDist) {
          bestDist = this.enemies[i].dist;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1) {
        tw.cd = spec.rate / (1 + (tw.lvl - 1) * 0.15);
        const target = this.enemies[bestIdx];
        const tp = this._posAtDist(target.dist);
        this.beams.push({ x1: pos.x, y1: pos.y, x2: tp.x, y2: tp.y, color: spec.color, life: 0.14 });
        if (tw.type === 'cryo') target.slowTimer = 2.2;
        target.hp -= dmg;
        if (target.hp <= 0) this._killEnemy(bestIdx);
      }
    });

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      this.rings[i].r += (this.rings[i].maxR - this.rings[i].r) * Math.min(1, dt * 11);
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
  }

  _drawPoly(ctx, x, y, r, sides, rot = 0) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * Math.PI * 2) / sides;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  }

  _draw() {
    const ctx = this.ctx;
    ctx.fillStyle = '#0b101b';
    ctx.fillRect(0, 0, this.W, this.H);

    // Subtle Prism Neon Grid
    ctx.strokeStyle = 'rgba(76, 201, 240, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 0; x < this.W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.H); ctx.stroke(); }
    for (let y = 0; y < this.H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.W, y); ctx.stroke(); }

    // Circuit Path Glow
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.16)';
    ctx.lineWidth = 22;
    ctx.beginPath();
    PATH_PTS.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 245, 212, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Build Nodes & Geometric Prism Towers
    BUILD_SLOTS.forEach((s, idx) => {
      const tw = this.towers[idx];
      if (!tw) {
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(s.x, s.y, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = '700 14px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', s.x, s.y);
      } else {
        const spec = TOWERS[tw.type];
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 17, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = spec.color;
        ctx.lineWidth = 2.4;
        const sides = tw.type === 'laser' ? 3 : tw.type === 'cryo' ? 4 : tw.type === 'pulse' ? 6 : 5;
        this._drawPoly(ctx, s.x, s.y, 12 + tw.lvl * 1.5, sides, this.clock * 1.2);
        ctx.stroke();
        ctx.fillStyle = spec.color;
        ctx.globalAlpha = 0.28;
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 9px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`L${tw.lvl}`, s.x, s.y + 0.5);
      }
    });

    // Central/End Glowing Prism Core
    const core = PATH_PTS[PATH_PTS.length - 1];
    const pulseR = 16 + Math.sin(this.clock * 4) * 2.5;
    ctx.strokeStyle = '#ff4d8d';
    ctx.lineWidth = 3;
    this._drawPoly(ctx, core.x, core.y, pulseR, 6, -this.clock);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 77, 141, 0.28)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`💎${this.coreHp}`, core.x, core.y);

    // Enemies
    for (const e of this.enemies) {
      const p = this._posAtDist(e.dist);
      const col = e.slowTimer > 0 ? '#4cc9f0' : e.kind === 'boss' ? '#ff4d6d' : e.kind === 'tank' ? '#fee440' : e.kind === 'prism' ? '#c77dff' : '#00f5d4';
      const sides = e.kind === 'boss' ? 6 : e.kind === 'tank' ? 4 : e.kind === 'prism' ? 4 : 3;
      const rad = e.kind === 'boss' ? 14 : e.kind === 'tank' ? 10.5 : 9;
      ctx.fillStyle = col;
      this._drawPoly(ctx, p.x, p.y, rad, sides, this.clock * 2.5);
      ctx.fill();

      // HP bar
      if (e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(p.x - 11, p.y - rad - 7, 22, 3.5);
        ctx.fillStyle = col;
        ctx.fillRect(p.x - 11, p.y - rad - 7, 22 * Math.max(0, e.hp / e.maxHp), 3.5);
      }
    }

    // Laser Beams & Shockwave Rings
    for (const bm of this.beams) {
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();
    }
    for (const rg of this.rings) {
      ctx.strokeStyle = rg.color;
      ctx.globalAlpha = Math.max(0, rg.life * 2.5);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  renderDock() {
    const dock = this.stageEl.querySelector('#ptd-dock');
    const items = Object.values(TOWERS).map(
      (t) => `
        <button class="ptd-btn ${this.selectedType === t.id ? 'active' : ''}" type="button" data-tid="${t.id}">
          <span style="color:${t.color};font-size:1rem">${t.icon}</span>
          <span>${I18n.t(t.tr, t.en)}</span>
          <span style="opacity:0.75">${t.cost}⚡</span>
        </button>
      `
    );
    const pulseReady = this.corePulseCd <= 0;
    items.push(`
      <button class="ptd-btn ${pulseReady ? 'pulse-ready' : ''}" type="button" id="ptd-pulse">
        <span style="font-size:1rem">💥</span>
        <span>${I18n.t('Nabız', 'Pulse')}</span>
        <span id="ptd-pcd">${pulseReady ? 'HAZIR' : `${Math.ceil(this.corePulseCd)}s`}</span>
      </button>
    `);
    dock.innerHTML = items.join('');
    dock.querySelectorAll('[data-tid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedType = btn.dataset.tid;
        this.ui.sound?.tap();
        this.renderDock();
      });
    });
    dock.querySelector('#ptd-pulse').addEventListener('click', () => this.triggerCorePulse());
  }

  updateHUD() {
    this.hudEl.querySelector('#ptd-wave').textContent = this.wave;
    this.hudEl.querySelector('#ptd-en').textContent = `${this.energy}⚡`;
    this.hudEl.querySelector('#ptd-sc').textContent = this.score;
    const pcd = this.stageEl.querySelector('#ptd-pcd');
    if (pcd) pcd.textContent = this.corePulseCd <= 0 ? I18n.t('HAZIR', 'READY') : `${Math.ceil(this.corePulseCd)}s`;
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('DALGA', 'WAVE')}</span><span class="hud-value" id="ptd-wave">1</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('ENERJİ', 'ENERGY')}</span><span class="hud-value" id="ptd-en" style="color:#00b4d8">130⚡</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('SKOR', 'SCORE')}</span><span class="hud-value" id="ptd-sc">0</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="ptd-wrap">
        <canvas id="ptd-canvas" width="356" height="388" class="arcade-canvas"></canvas>
        <div class="ptd-dock" id="ptd-dock"></div>
      </div>
    `;
    this.canvas = this.stageEl.querySelector('#ptd-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * this.W;
      const y = ((e.clientY - rect.top) / rect.height) * this.H;
      for (let i = 0; i < BUILD_SLOTS.length; i++) {
        if (Math.hypot(x - BUILD_SLOTS[i].x, y - BUILD_SLOTS[i].y) <= 23) {
          this.tapSlot(i);
          return;
        }
      }
    });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="ptd-restart" type="button">${this.ui.toolbarIcons.restart}</button>
      <button class="hud-tag" id="ptd-spd" type="button">⏩ 1×</button>
    `;
    this.toolbarEl.querySelector('#ptd-restart').addEventListener('click', () => this.reset());
    const spdBtn = this.toolbarEl.querySelector('#ptd-spd');
    spdBtn.addEventListener('click', () => {
      this.fast = !this.fast;
      spdBtn.textContent = this.fast ? '⏩ 2×' : '⏩ 1×';
      this.ui.sound?.tap();
    });
  }
}
