import { Storage } from '../storage.js';

const WS_COLORS = ['#f27474', '#54b7e0', '#f7c948', '#56c271', '#a579d6', '#f09349', '#eb6c8b', '#4ecdc4'];

function wsGenerate(level) {
  const colorCount = Math.min(8, 3 + Math.floor((level - 1) / 2) + 1);
  const pool = [];
  for (let c = 0; c < colorCount; c++) {
    for (let k = 0; k < 4; k++) pool.push(WS_COLORS[c]);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const tubes = [];
  for (let i = 0; i < colorCount; i++) tubes.push(pool.slice(i * 4, i * 4 + 4));
  tubes.push([], []); // 2 empty helper tubes
  return tubes;
}

export class WaterSortGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'watersort';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.selected = null;
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.tubes) && !saved.won) {
      this.state = saved;
    } else {
      this.startLevel(1, false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  startLevel(level = 1, renderNow = true) {
    this.state = {
      level,
      tubes: wsGenerate(level),
      moves: 0,
      history: [],
      won: false,
    };
    this.selected = null;
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.setHighScore(this.id, this.state.level);
    Storage.saveGameState(this.id, { ...this.state, history: this.state.history.slice(-30) });
  }

  tapTube(idx) {
    if (this.state.won) return;
    if (this.selected === null) {
      if (this.state.tubes[idx].length === 0) return;
      this.selected = idx;
      this.ui.sound?.tap();
      this.render();
      return;
    }
    if (this.selected === idx) {
      this.selected = null;
      this.render();
      return;
    }

    const src = this.state.tubes[this.selected];
    const dst = this.state.tubes[idx];
    const topColor = src[src.length - 1];
    if (dst.length < 4 && (dst.length === 0 || dst[dst.length - 1] === topColor)) {
      this.state.history.push(this.state.tubes.map((t) => [...t]));
      while (src.length > 0 && src[src.length - 1] === topColor && dst.length < 4) {
        dst.push(src.pop());
      }
      this.state.moves += 1;
      this.selected = null;
      this.ui.sound?.place();
      this._checkWin();
      this.save();
      this.render();
    } else {
      this.selected = this.state.tubes[idx].length ? idx : null;
      this.ui.sound?.error();
      this.render();
    }
  }

  _checkWin() {
    const done = this.state.tubes.every(
      (t) => t.length === 0 || (t.length === 4 && t.every((c) => c === t[0]))
    );
    if (done) {
      this.state.won = true;
      this.save();
      this.ui.showResultModal({
        title: `Seviye ${this.state.level} Tamamlandı!`,
        subtitle: `Tüm renkler ayrıştırıldı • Hamle: ${this.state.moves}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: `Seviye ${this.state.level + 1}`,
        onPrimary: () => this.startLevel(this.state.level + 1, true),
      });
    }
  }

  undo() {
    if (!this.state.history.length) return;
    this.state.tubes = this.state.history.pop();
    this.selected = null;
    this.save();
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SEVİYE</span><span class="hud-value" id="ws-lvl">1</span></div>
      <div class="hud-pill"><span class="hud-label">HAMLE</span><span class="hud-value" id="ws-moves">0</span></div>
    `;
    this.stageEl.innerHTML = `<div class="ws-grid" id="ws-grid"></div>`;
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="ws-restart" type="button" title="Yeniden">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="ws-undo" type="button" title="Geri Al">${this.ui.toolbarIcons.undo}</button>
    `;
    this.toolbarEl.querySelector('#ws-restart').addEventListener('click', () => this.startLevel(this.state.level, true));
    this.toolbarEl.querySelector('#ws-undo').addEventListener('click', () => this.undo());
  }

  render() {
    this.hudEl.querySelector('#ws-lvl').textContent = this.state.level;
    this.hudEl.querySelector('#ws-moves').textContent = this.state.moves;
    this.toolbarEl.querySelector('#ws-undo').disabled = this.state.history.length === 0;

    const grid = this.stageEl.querySelector('#ws-grid');
    grid.innerHTML = '';
    this.state.tubes.forEach((tube, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ws-tube' + (this.selected === idx ? ' selected' : '');
      btn.innerHTML = tube
        .map((col) => `<div class="ws-layer" style="background:${col}"></div>`)
        .join('');
      btn.addEventListener('click', () => this.tapTube(idx));
      grid.appendChild(btn);
    });
  }
}
