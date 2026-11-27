import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Candy Crush Style Match-3 ("Şeker Patlat / Sweet Crush"):
// 8x8 Candy Board, Striped Row/Col Blasters (Match-4), Wrapped 3x3 Bombs (L/T), Rainbow Color Bombs (Match-5), Cascades & Hints!

const N = 8;
const CANDY_TYPES = [
  { color: '#ff4d6d', hi: '#ff9ebb' }, // 0: Ruby Berry
  { color: '#ff922b', hi: '#ffd09b' }, // 1: Tangerine Drop
  { color: '#fcc419', hi: '#fff099' }, // 2: Lemon Star
  { color: '#40c057', hi: '#a3f7b5' }, // 3: Mint Pillow
  { color: '#339af0', hi: '#a5d8ff' }, // 4: Sky Diamond
  { color: '#9c36b5', hi: '#e599f7' }, // 5: Grape Gem
];

export class CandyMatchGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'candymatch';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
  }

  init() {
    this.buildDOM();
    this.startLevel(1, 0);
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
  }

  startLevel(level = 1, carryScore = 0) {
    this.level = level;
    this.score = carryScore;
    this.target = carryScore + 900 + (level - 1) * 450;
    this.moves = 22;
    this.selected = null;
    this.hintPair = null;
    this.busy = false;
    this.particles = [];
    this.board = Array.from({ length: N }, () => Array(N).fill(null));
    this._fillInitialBoard();
    if (!this._findValidMove()) this._shuffleBoard();
    this.updateHUD();
  }

  _randCandy(avoidA = -1, avoidB = -1) {
    let t;
    do {
      t = Math.floor(Math.random() * CANDY_TYPES.length);
    } while (t === avoidA || t === avoidB);
    return { type: t, special: null, yOff: 0, scale: 1 };
  }

  _fillInitialBoard() {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const left2 = c >= 2 && this.board[r][c - 1].type === this.board[r][c - 2].type ? this.board[r][c - 1].type : -1;
        const up2 = r >= 2 && this.board[r - 1][c].type === this.board[r - 2][c].type ? this.board[r - 1][c].type : -1;
        this.board[r][c] = this._randCandy(left2, up2);
      }
    }
  }

  _findMatches() {
    const groups = [];
    // Horizontal runs
    for (let r = 0; r < N; r++) {
      let c = 0;
      while (c < N) {
        const cell = this.board[r][c];
        if (!cell || cell.special === 'color') { c++; continue; }
        let end = c + 1;
        while (end < N && this.board[r][end] && this.board[r][end].special !== 'color' && this.board[r][end].type === cell.type) end++;
        if (end - c >= 3) {
          const cells = [];
          for (let k = c; k < end; k++) cells.push([r, k]);
          groups.push({ dir: 'h', cells, type: cell.type });
        }
        c = end;
      }
    }
    // Vertical runs
    for (let c = 0; c < N; c++) {
      let r = 0;
      while (r < N) {
        const cell = this.board[r][c];
        if (!cell || cell.special === 'color') { r++; continue; }
        let end = r + 1;
        while (end < N && this.board[end][c] && this.board[end][c].special !== 'color' && this.board[end][c].type === cell.type) end++;
        if (end - r >= 3) {
          const cells = [];
          for (let k = r; k < end; k++) cells.push([k, c]);
          groups.push({ dir: 'v', cells, type: cell.type });
        }
        r = end;
      }
    }
    return groups;
  }

  _findValidMove() {
    const dirs = [[0, 1], [1, 0]];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        for (const [dr, dc] of dirs) {
          const nr = r + dr, nc = c + dc;
          if (nr >= N || nc >= N) continue;
          const a = this.board[r][c], b = this.board[nr][nc];
          if (!a || !b) continue;
          if (a.special === 'color' || b.special === 'color') return [[r, c], [nr, nc]];
          this.board[r][c] = b;
          this.board[nr][nc] = a;
          const ok = this._findMatches().length > 0;
          this.board[r][c] = a;
          this.board[nr][nc] = b;
          if (ok) return [[r, c], [nr, nc]];
        }
      }
    }
    return null;
  }

  _shuffleBoard() {
    const flat = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) flat.push(this.board[r][c]);
    for (let attempt = 0; attempt < 15; attempt++) {
      for (let i = flat.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [flat[i], flat[j]] = [flat[j], flat[i]];
      }
      let k = 0;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) this.board[r][c] = flat[k++];
      if (this._findMatches().length === 0 && this._findValidMove()) return;
    }
    this._fillInitialBoard();
  }

  showHint() {
    if (this.busy) return;
    const mv = this._findValidMove();
    if (mv) {
      this.hintPair = mv;
      this.ui.sound?.tap();
    }
  }

  async trySwap(r1, c1, r2, c2) {
    if (this.busy || this.moves <= 0) return;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    this.busy = true;
    this.selected = null;
    this.hintPair = null;

    const a = this.board[r1][c1];
    const b = this.board[r2][c2];
    this.board[r1][c1] = b;
    this.board[r2][c2] = a;
    this.ui.sound?.tap();
    await this._sleep(130);

    // Rainbow Color Bomb activation!
    if (a.special === 'color' || b.special === 'color') {
      this.moves -= 1;
      const targetType = a.special === 'color' ? b.type : a.type;
      const clearSet = new Set([`${r1},${c1}`, `${r2},${c2}`]);
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (this.board[r][c] && (a.special === 'color' && b.special === 'color' ? true : this.board[r][c].type === targetType)) {
            clearSet.add(`${r},${c}`);
          }
        }
      }
      this._clearCellsSet(clearSet, 1);
      await this._sleep(170);
      await this._applyGravityAndCascade(2, null);
      this._checkEndOfTurn();
      this.busy = false;
      return;
    }

    const matches = this._findMatches();
    if (matches.length === 0) {
      // Revert invalid swap
      this.board[r1][c1] = a;
      this.board[r2][c2] = b;
      this.ui.sound?.error();
      await this._sleep(110);
      this.busy = false;
      return;
    }

    this.moves -= 1;
    await this._resolveMatchesLoop(1, [r2, c2]);
    this._checkEndOfTurn();
    this.busy = false;
  }

  _clearCellsSet(clearSet, combo) {
    const queue = [...clearSet].map((s) => s.split(',').map(Number));
    const visited = new Set(clearSet);

    // Trigger special candy chain reactions!
    while (queue.length) {
      const [r, c] = queue.shift();
      const cell = this.board[r][c];
      if (!cell) continue;
      if (cell.special === 'stripeH') {
        for (let cc = 0; cc < N; cc++) {
          const k = `${r},${cc}`;
          if (!visited.has(k)) { visited.add(k); queue.push([r, cc]); }
        }
      } else if (cell.special === 'stripeV') {
        for (let rr = 0; rr < N; rr++) {
          const k = `${rr},${c}`;
          if (!visited.has(k)) { visited.add(k); queue.push([rr, c]); }
        }
      } else if (cell.special === 'bomb') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < N && nc >= 0 && nc < N) {
              const k = `${nr},${nc}`;
              if (!visited.has(k)) { visited.add(k); queue.push([nr, nc]); }
            }
          }
        }
      }
    }

    const cellPx = this.W / N;
    for (const key of visited) {
      const [r, c] = key.split(',').map(Number);
      const cell = this.board[r][c];
      if (!cell) continue;
      const col = CANDY_TYPES[cell.type]?.color || '#fff';
      for (let p = 0; p < 5; p++) {
        this.particles.push({
          x: (c + 0.5) * cellPx,
          y: (r + 0.5) * cellPx,
          vx: (Math.random() - 0.5) * 180,
          vy: (Math.random() - 0.5) * 180,
          life: 0.38,
          color: col,
        });
      }
      this.board[r][c] = null;
    }

    this.score += visited.size * 20 * combo;
    Storage.setHighScore(this.id, this.score);
    this.ui.sound?.clear(Math.min(3, combo));
    this.updateHUD();
  }

  async _resolveMatchesLoop(startCombo, swapAnchor) {
    let combo = startCombo;
    while (true) {
      const groups = this._findMatches();
      if (!groups.length) break;

      const clearSet = new Set();
      const countMap = new Map();
      const spawns = [];

      for (const g of groups) {
        for (const [r, c] of g.cells) {
          const k = `${r},${c}`;
          clearSet.add(k);
          countMap.set(k, (countMap.get(k) || 0) + 1);
        }
        if (g.cells.length >= 5) {
          const spot = (swapAnchor && g.cells.some(([r, c]) => r === swapAnchor[0] && c === swapAnchor[1])) ? swapAnchor : g.cells[2];
          spawns.push({ r: spot[0], c: spot[1], type: g.type, special: 'color' });
        } else if (g.cells.length === 4) {
          const spot = (swapAnchor && g.cells.some(([r, c]) => r === swapAnchor[0] && c === swapAnchor[1])) ? swapAnchor : g.cells[1];
          spawns.push({ r: spot[0], c: spot[1], type: g.type, special: g.dir === 'h' ? 'stripeV' : 'stripeH' });
        }
      }

      // L / T intersection -> Wrapped 3x3 Bomb!
      for (const [k, cnt] of countMap.entries()) {
        if (cnt >= 2) {
          const [r, c] = k.split(',').map(Number);
          const t = this.board[r][c]?.type ?? 0;
          spawns.push({ r, c, type: t, special: 'bomb' });
        }
      }

      this._clearCellsSet(clearSet, combo);
      for (const sp of spawns) {
        this.board[sp.r][sp.c] = { type: sp.type, special: sp.special, yOff: 0, scale: 1.15 };
      }
      swapAnchor = null;
      await this._sleep(165);
      await this._applyGravityAndCascade(combo + 1, null);
      combo++;
    }
  }

  async _applyGravityAndCascade() {
    const cellPx = this.W / N;
    for (let c = 0; c < N; c++) {
      let writeR = N - 1;
      for (let r = N - 1; r >= 0; r--) {
        if (this.board[r][c]) {
          if (writeR !== r) {
            const moved = this.board[r][c];
            moved.yOff = (r - writeR) * cellPx;
            this.board[writeR][c] = moved;
            this.board[r][c] = null;
          }
          writeR--;
        }
      }
      for (let r = writeR; r >= 0; r--) {
        const fresh = this._randCandy();
        fresh.yOff = -(writeR - r + 1.5) * cellPx;
        this.board[r][c] = fresh;
      }
    }
    await this._sleep(190);
  }

  _checkEndOfTurn() {
    this.updateHUD();
    if (this.score >= this.target) {
      const bonus = this.moves * 35;
      this.score += bonus;
      Storage.setHighScore(this.id, this.score);
      this.updateHUD();
      this.ui.showResultModal({
        title: I18n.t(`Seviye ${this.level} Tamamlandı!`, `Level ${this.level} Sweet Clear!`),
        subtitle: `${I18n.t('Skor', 'Score')}: ${this.score} (+${bonus} ${I18n.t('Hamle Bonusu', 'Move Bonus')})`,
        isWin: true,
        gameId: this.id,
        primaryLabel: I18n.t('Sonraki Seviye', 'Next Level'),
        onPrimary: () => this.startLevel(this.level + 1, this.score),
      });
      return;
    }
    if (this.moves <= 0) {
      this.ui.showResultModal({
        title: I18n.t('Hamle Kalmadı!', 'Out of Moves!'),
        subtitle: `${I18n.t('Skor', 'Score')}: ${this.score} / ${this.target}`,
        primaryLabel: I18n.t('Tekrar Dene', 'Try Again'),
        onPrimary: () => this.startLevel(1, 0),
      });
      return;
    }
    if (!this._findValidMove()) {
      this._shuffleBoard();
      this.ui.showToast(I18n.t('Şekerler Karıştırıldı!', 'Candies Shuffled!'), 1000);
    }
  }

  _sleep(ms) {
    return new Promise((res) => setTimeout(res, ms));
  }

  _loop(now) {
    const dt = Math.min(0.035, (now - this.lastTime) / 1000);
    this.lastTime = now;

    // Animate falling yOff & particles
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const cell = this.board[r][c];
        if (!cell) continue;
        if (Math.abs(cell.yOff) > 0.5) cell.yOff *= Math.pow(0.001, dt * 3.5);
        else cell.yOff = 0;
        if (cell.scale > 1) cell.scale = Math.max(1, cell.scale - dt * 2);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    this._draw();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _drawCandyShape(ctx, cx, cy, rad, cell) {
    if (cell.special === 'color') {
      // Rainbow Sprinkle Choco Bomb!
      const grad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, rad);
      grad.addColorStop(0, '#7a5230');
      grad.addColorStop(1, '#3b2312');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      CANDY_TYPES.forEach((ct, idx) => {
        const ang = (idx / 6) * Math.PI * 2;
        ctx.fillStyle = ct.color;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * rad * 0.55, cy + Math.sin(ang) * rad * 0.55, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      return;
    }

    const pal = CANDY_TYPES[cell.type];
    ctx.save();
    ctx.translate(cx, cy);

    if (cell.special === 'bomb') {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.roundRect(-rad - 2, -rad - 2, (rad + 2) * 2, (rad + 2) * 2, 8);
      ctx.fill();
    }

    ctx.fillStyle = pal.color;
    ctx.beginPath();
    if (cell.type === 0) {
      ctx.arc(0, 0, rad * 0.92, 0, Math.PI * 2);
    } else if (cell.type === 1) {
      ctx.ellipse(0, 0, rad, rad * 0.78, -0.3, 0, Math.PI * 2);
    } else if (cell.type === 2) {
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? rad : rad * 0.52;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
    } else if (cell.type === 3) {
      ctx.roundRect(-rad * 0.86, -rad * 0.86, rad * 1.72, rad * 1.72, 7);
    } else if (cell.type === 4) {
      ctx.moveTo(0, -rad);
      ctx.lineTo(rad * 0.9, 0);
      ctx.lineTo(0, rad);
      ctx.lineTo(-rad * 0.9, 0);
      ctx.closePath();
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad * 0.94, Math.sin(a) * rad * 0.94);
        else ctx.lineTo(Math.cos(a) * rad * 0.94, Math.sin(a) * rad * 0.94);
      }
      ctx.closePath();
    }
    ctx.fill();

    // Glossy highlight
    ctx.fillStyle = pal.hi;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(-rad * 0.28, -rad * 0.28, rad * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Stripes indicator
    if (cell.special === 'stripeH' || cell.special === 'stripeV') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (cell.special === 'stripeH') {
        ctx.moveTo(-rad * 0.75, -4); ctx.lineTo(rad * 0.75, -4);
        ctx.moveTo(-rad * 0.75, 4); ctx.lineTo(rad * 0.75, 4);
      } else {
        ctx.moveTo(-4, -rad * 0.75); ctx.lineTo(-4, rad * 0.75);
        ctx.moveTo(4, -rad * 0.75); ctx.lineTo(4, rad * 0.75);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const surface = cs.getPropertyValue('--surface').trim() || '#242b38';
    const cardBg = cs.getPropertyValue('--card-bg').trim() || '#1c2230';
    const accent = cs.getPropertyValue('--accent').trim() || '#3aa8db';

    ctx.fillStyle = surface;
    ctx.fillRect(0, 0, this.W, this.W);

    const cellPx = this.W / N;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? cardBg : 'rgba(128,128,128,0.12)';
        ctx.beginPath();
        ctx.roundRect(c * cellPx + 2, r * cellPx + 2, cellPx - 4, cellPx - 4, 8);
        ctx.fill();

        const isSel = this.selected && this.selected[0] === r && this.selected[1] === c;
        const isHint = this.hintPair && this.hintPair.some(([hr, hc]) => hr === r && hc === c);
        if (isSel || isHint) {
          ctx.strokeStyle = isSel ? accent : '#fcc419';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
    }

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const cell = this.board[r][c];
        if (!cell) continue;
        const cx = (c + 0.5) * cellPx;
        const cy = (r + 0.5) * cellPx + (cell.yOff || 0);
        this._drawCandyShape(ctx, cx, cy, cellPx * 0.37 * (cell.scale || 1), cell);
      }
    }

    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / 0.38);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  updateHUD() {
    this.hudEl.querySelector('#cm-score').textContent = `${this.score}/${this.target}`;
    this.hudEl.querySelector('#cm-moves').textContent = this.moves;
    this.hudEl.querySelector('#cm-lvl').textContent = this.level;
  }

  buildDOM() {
    this.W = 352;
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SEVİYE', 'LEVEL')}</span><span class="hud-value" id="cm-lvl">1</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('SKOR', 'SCORE')}</span><span class="hud-value" id="cm-score">0/900</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('HAMLE', 'MOVES')}</span><span class="hud-value" id="cm-moves">22</span></div>
    `;
    this.stageEl.innerHTML = `<div class="arcade-canvas-wrap"><canvas id="cm-canvas" width="352" height="352" class="arcade-canvas" style="touch-action:none"></canvas></div>`;
    this.canvas = this.stageEl.querySelector('#cm-canvas');
    this.ctx = this.canvas.getContext('2d');

    const getRC = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const c = Math.floor(((e.clientX - rect.left) / rect.width) * N);
      const r = Math.floor(((e.clientY - rect.top) / rect.height) * N);
      if (r < 0 || r >= N || c < 0 || c >= N) return null;
      return [r, c];
    };

    let dragStart = null;
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.busy) return;
      const rc = getRC(e);
      if (!rc) return;
      dragStart = { rc, x: e.clientX, y: e.clientY };
      if (this.selected && (Math.abs(this.selected[0] - rc[0]) + Math.abs(this.selected[1] - rc[1]) === 1)) {
        const [sr, sc] = this.selected;
        dragStart = null;
        this.trySwap(sr, sc, rc[0], rc[1]);
      } else {
        this.selected = rc;
        this.ui.sound?.tap();
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!dragStart || this.busy) return;
      const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 22) {
        const [r, c] = dragStart.rc;
        dragStart = null;
        const nr = r + (Math.abs(dy) >= Math.abs(dx) ? Math.sign(dy) : 0);
        const nc = c + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0);
        if (nr >= 0 && nr < N && nc >= 0 && nc < N) {
          this.trySwap(r, c, nr, nc);
        }
      }
    });

    this.canvas.addEventListener('pointerup', () => { dragStart = null; });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="cm-restart" type="button">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="cm-hint" type="button">${this.ui.toolbarIcons.hint}</button>
    `;
    this.toolbarEl.querySelector('#cm-restart').addEventListener('click', () => this.startLevel(1, 0));
    this.toolbarEl.querySelector('#cm-hint').addEventListener('click', () => this.showHint());
  }
}
