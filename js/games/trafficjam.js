import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// 6x6 Traffic Jam Escape (Rush Hour style) with BFS Shortest-Path Hint Solver!
// Car 0 is ALWAYS the Hero Red Car (row: 2, dir: 'H', len: 2) trying to reach col = 4 (Exit on right wall of row 2!).
const TJ_LEVELS = [
  [
    { r: 2, c: 1, len: 2, dir: 'H', hero: true, color: '#e04f4f' },
    { r: 0, c: 0, len: 2, dir: 'H', color: '#54b7e0' },
    { r: 1, c: 3, len: 3, dir: 'V', color: '#f7c948' },
    { r: 4, c: 2, len: 2, dir: 'H', color: '#56c271' },
    { r: 3, c: 5, len: 3, dir: 'V', color: '#a579d6' },
  ],
  [
    { r: 2, c: 0, len: 2, dir: 'H', hero: true, color: '#e04f4f' },
    { r: 0, c: 2, len: 3, dir: 'V', color: '#f09349' },
    { r: 0, c: 3, len: 2, dir: 'H', color: '#54b7e0' },
    { r: 1, c: 4, len: 3, dir: 'V', color: '#56c271' },
    { r: 3, c: 1, len: 2, dir: 'V', color: '#a579d6' },
    { r: 4, c: 3, len: 2, dir: 'H', color: '#f7c948' },
    { r: 5, c: 0, len: 3, dir: 'H', color: '#4ecdc4' },
  ],
  [
    { r: 2, c: 1, len: 2, dir: 'H', hero: true, color: '#e04f4f' },
    { r: 0, c: 0, len: 3, dir: 'V', color: '#f7c948' },
    { r: 0, c: 1, len: 2, dir: 'H', color: '#54b7e0' },
    { r: 1, c: 3, len: 2, dir: 'V', color: '#56c271' },
    { r: 0, c: 4, len: 3, dir: 'V', color: '#a579d6' },
    { r: 3, c: 2, len: 2, dir: 'H', color: '#f09349' },
    { r: 3, c: 4, len: 2, dir: 'H', color: '#eb6c8b' },
    { r: 4, c: 1, len: 2, dir: 'V', color: '#4ecdc4' },
    { r: 5, c: 3, len: 3, dir: 'H', color: '#7986cb' },
  ],
  [
    { r: 2, c: 0, len: 2, dir: 'H', hero: true, color: '#e04f4f' },
    { r: 0, c: 0, len: 2, dir: 'V', color: '#54b7e0' },
    { r: 0, c: 1, len: 3, dir: 'H', color: '#f7c948' },
    { r: 1, c: 2, len: 2, dir: 'V', color: '#56c271' },
    { r: 1, c: 3, len: 2, dir: 'V', color: '#f09349' },
    { r: 1, c: 5, len: 3, dir: 'V', color: '#a579d6' },
    { r: 3, c: 0, len: 3, dir: 'H', color: '#4ecdc4' },
    { r: 4, c: 2, len: 2, dir: 'V', color: '#eb6c8b' },
    { r: 4, c: 3, len: 2, dir: 'H', color: '#7986cb' },
    { r: 5, c: 3, len: 3, dir: 'H', color: '#8fd14f' },
  ],
  [
    { r: 2, c: 1, len: 2, dir: 'H', hero: true, color: '#e04f4f' },
    { r: 0, c: 0, len: 2, dir: 'H', color: '#54b7e0' },
    { r: 0, c: 2, len: 2, dir: 'V', color: '#56c271' },
    { r: 0, c: 3, len: 3, dir: 'V', color: '#f7c948' },
    { r: 1, c: 0, len: 3, dir: 'V', color: '#a579d6' },
    { r: 1, c: 4, len: 3, dir: 'V', color: '#f09349' },
    { r: 3, c: 1, len: 2, dir: 'H', color: '#eb6c8b' },
    { r: 4, c: 2, len: 2, dir: 'V', color: '#4ecdc4' },
    { r: 4, c: 3, len: 3, dir: 'H', color: '#7986cb' },
    { r: 5, c: 0, len: 2, dir: 'H', color: '#8fd14f' },
  ],
];

function tjOccupancy(cars, ignoreIdx = -1) {
  const g = Array.from({ length: 6 }, () => Array(6).fill(-1));
  cars.forEach((car, idx) => {
    if (idx === ignoreIdx) return;
    for (let k = 0; k < car.len; k++) {
      const rr = car.dir === 'V' ? car.r + k : car.r;
      const cc = car.dir === 'H' ? car.c + k : car.c;
      if (rr >= 0 && rr < 6 && cc >= 0 && cc < 6) g[rr][cc] = idx;
    }
  });
  return g;
}

// Fast BFS solver returning the first optimal step { idx, r, c } from current state
function tjSolveNextStep(cars) {
  const encode = (cs) => cs.map((c) => `${c.r},${c.c}`).join('|');
  const startState = cars.map((c) => ({ ...c }));
  const visited = new Set([encode(startState)]);
  const queue = [{ state: startState, firstMove: null }];
  let iter = 0;

  while (queue.length > 0 && iter++ < 4000) {
    const { state, firstMove } = queue.shift();
    if (state[0].c === 4) return firstMove;

    const occ = tjOccupancy(state);
    for (let i = 0; i < state.length; i++) {
      const car = state[i];
      for (const delta of [-1, 1]) {
        let step = 1;
        while (true) {
          const nr = car.dir === 'V' ? car.r + delta * step : car.r;
          const nc = car.dir === 'H' ? car.c + delta * step : car.c;
          const checkR = car.dir === 'V' ? (delta > 0 ? nr + car.len - 1 : nr) : nr;
          const checkC = car.dir === 'H' ? (delta > 0 ? nc + car.len - 1 : nc) : nc;
          if (checkR < 0 || checkR >= 6 || checkC < 0 || checkC >= 6) break;
          if (occ[checkR][checkC] !== -1) break;

          const nextState = state.map((c, idx) => (idx === i ? { ...c, r: nr, c: nc } : c));
          const key = encode(nextState);
          if (!visited.has(key)) {
            visited.add(key);
            queue.push({ state: nextState, firstMove: firstMove || { idx: i, r: nr, c: nc } });
          }
          step++;
        }
      }
    }
  }
  return null;
}

export class TrafficJamGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'trafficjam';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.drag = null;
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.cars) && !saved.won) {
      this.state = saved;
    } else {
      this.startLevel(saved?.level || 1, false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  startLevel(level = 1, renderNow = true) {
    const template = TJ_LEVELS[(level - 1) % TJ_LEVELS.length];
    this.state = {
      level,
      cars: template.map((c) => ({ ...c })),
      moves: 0,
      history: [],
      won: false,
    };
    this.drag = null;
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.setHighScore(this.id, this.state.level);
    Storage.saveGameState(this.id, { ...this.state, history: this.state.history.slice(-30) });
  }

  _canSlideTo(idx, targetR, targetC) {
    const car = this.state.cars[idx];
    const occ = tjOccupancy(this.state.cars, idx);
    if (car.dir === 'H') {
      if (targetR !== car.r || targetC < 0 || targetC + car.len > 6) return false;
      const minC = Math.min(car.c, targetC);
      const maxC = Math.max(car.c + car.len - 1, targetC + car.len - 1);
      for (let c = minC; c <= maxC; c++) if (occ[car.r][c] !== -1) return false;
      return true;
    } else {
      if (targetC !== car.c || targetR < 0 || targetR + car.len > 6) return false;
      const minR = Math.min(car.r, targetR);
      const maxR = Math.max(car.r + car.len - 1, targetR + car.len - 1);
      for (let r = minR; r <= maxR; r++) if (occ[r][car.c] !== -1) return false;
      return true;
    }
  }

  moveCar(idx, nr, nc) {
    if (this.state.won) return;
    const car = this.state.cars[idx];
    if (car.r === nr && car.c === nc) return;
    if (!this._canSlideTo(idx, nr, nc)) return;

    this.state.history.push(this.state.cars.map((c) => ({ ...c })));
    car.r = nr;
    car.c = nc;
    this.state.moves += 1;
    this.ui.sound?.place();

    // Check if Hero Red Car (idx 0) has a clear path to Exit (col 4 -> out!)
    const occ = tjOccupancy(this.state.cars, 0);
    let clearToExit = true;
    for (let c = this.state.cars[0].c + 2; c < 6; c++) {
      if (occ[2][c] !== -1) clearToExit = false;
    }
    if (this.state.cars[0].c === 4 || clearToExit) {
      this.state.cars[0].c = 4;
      this.state.won = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: I18n.t('Trafikten Çıktın! 🚗💨', 'Escaped the Traffic Jam! 🚗💨'),
        subtitle: `${I18n.t('Seviye', 'Level')} ${this.state.level} • ${I18n.t('Hamle', 'Moves')}: ${this.state.moves}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: `${I18n.t('Seviye', 'Level')} ${this.state.level + 1}`,
        onPrimary: () => this.startLevel(this.state.level + 1, true),
      });
      return;
    }

    this.save();
    this.render();
  }

  showHint() {
    if (this.state.won) return;
    const next = tjSolveNextStep(this.state.cars);
    if (next) {
      this.moveCar(next.idx, next.r, next.c);
      this.ui.showToast(I18n.t('İpucu hamlesi uygulandı', 'Hint move applied'), 1100);
    } else {
      this.ui.showToast(I18n.t('Seviyeyi baştan başlatmayı dene', 'Try resetting the level'));
    }
  }

  undo() {
    if (!this.state.history.length) return;
    this.state.cars = this.state.history.pop();
    this.save();
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SEVİYE', 'LEVEL')}</span><span class="hud-value" id="tj-lvl">1</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('HAMLE', 'MOVES')}</span><span class="hud-value" id="tj-moves">0</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="tj-outer">
        <div class="tj-lot" id="tj-lot"></div>
        <div class="tj-exit-badge">EXIT ➔</div>
      </div>
    `;
    this.lotEl = this.stageEl.querySelector('#tj-lot');

    window.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const rect = this.lotEl.getBoundingClientRect();
      const cellPx = rect.width / 6;
      const car = this.state.cars[this.drag.idx];
      if (car.dir === 'H') {
        const dc = Math.round((e.clientX - this.drag.startX) / cellPx);
        const targetC = Math.max(0, Math.min(6 - car.len, this.drag.origC + dc));
        if (targetC !== car.c && this._canSlideTo(this.drag.idx, car.r, targetC)) {
          this.moveCar(this.drag.idx, car.r, targetC);
        }
      } else {
        const dr = Math.round((e.clientY - this.drag.startY) / cellPx);
        const targetR = Math.max(0, Math.min(6 - car.len, this.drag.origR + dr));
        if (targetR !== car.r && this._canSlideTo(this.drag.idx, targetR, car.c)) {
          this.moveCar(this.drag.idx, targetR, car.c);
        }
      }
    });
    window.addEventListener('pointerup', () => { this.drag = null; });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="tj-restart" type="button">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="tj-hint" type="button">${this.ui.toolbarIcons.hint}</button>
      <button class="tool-btn" id="tj-undo" type="button">${this.ui.toolbarIcons.undo}</button>
    `;
    this.toolbarEl.querySelector('#tj-restart').addEventListener('click', () => this.startLevel(this.state.level, true));
    this.toolbarEl.querySelector('#tj-hint').addEventListener('click', () => this.showHint());
    this.toolbarEl.querySelector('#tj-undo').addEventListener('click', () => this.undo());
  }

  render() {
    this.hudEl.querySelector('#tj-lvl').textContent = this.state.level;
    this.hudEl.querySelector('#tj-moves').textContent = this.state.moves;
    this.toolbarEl.querySelector('#tj-undo').disabled = this.state.history.length === 0;

    this.lotEl.innerHTML = '';
    // Parking grid slots
    for (let i = 0; i < 36; i++) {
      const slot = document.createElement('div');
      slot.className = 'tj-slot';
      this.lotEl.appendChild(slot);
    }

    // Vehicles
    this.state.cars.forEach((car, idx) => {
      const el = document.createElement('div');
      el.className = 'tj-car ' + (car.dir === 'H' ? 'horiz' : 'vert') + (car.hero ? ' hero-car' : '');
      const pct = 100 / 6;
      el.style.left = `calc(${car.c * pct}% + 3px)`;
      el.style.top = `calc(${car.r * pct}% + 3px)`;
      el.style.width = `calc(${(car.dir === 'H' ? car.len : 1) * pct}% - 6px)`;
      el.style.height = `calc(${(car.dir === 'V' ? car.len : 1) * pct}% - 6px)`;
      el.style.background = car.color;
      el.innerHTML = car.hero ? `<span class="tj-roof">★ ➔</span>` : `<span class="tj-roof">${car.dir === 'H' ? '↔' : '↕'}</span>`;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.drag = { idx, startX: e.clientX, startY: e.clientY, origR: car.r, origC: car.c };
      });
      this.lotEl.appendChild(el);
    });
  }
}
