import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

const WF_WORDS_TR = [
  'BULMACA', 'GALAKSİ', 'FIRTINA', 'HAZİNE', 'KAPTAN', 'ZÜMRÜT',
  'PİYANO', 'KORSAN', 'ŞİMŞEK', 'PUSULA', 'ELMAS', 'KARTAL',
  'DENİZ', 'ORMAN', 'YILDIZ', 'BAHAR', 'KİTAP', 'MÜZİK',
  'KAHVE', 'GÜNEŞ', 'DALGA', 'ÇİÇEK', 'ZAMAN', 'KÖPRÜ',
];

const WF_WORDS_EN = [
  'PUZZLE', 'GALAXY', 'PIRATE', 'PLANET', 'KNIGHT', 'DRAGON',
  'FOREST', 'OCEAN', 'ROCKET', 'CASTLE', 'BRIDGE', 'ISLAND',
  'SUNSET', 'MUSIC', 'GARDEN', 'FALCON', 'SILVER', 'TIGER',
  'STORM', 'MAGIC', 'FLAME', 'CROWN', 'PEARL', 'RIVER',
];

const WF_RIBBONS = ['#f27474', '#54b7e0', '#56c271', '#f09349', '#a579d6', '#4ecdc4'];
const WF_DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];

function wfGenerate(size, lang) {
  const bank = [...(lang === 'en' ? WF_WORDS_EN : WF_WORDS_TR)];
  for (let i = bank.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bank[i], bank[j]] = [bank[j], bank[i]];
  }
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  const placed = [];

  for (const word of bank) {
    if (placed.length >= 6) break;
    if (word.length > size) continue;
    let ok = false;
    for (let attempt = 0; attempt < 60 && !ok; attempt++) {
      const [dr, dc] = WF_DIRS[Math.floor(Math.random() * WF_DIRS.length)];
      const r0 = Math.floor(Math.random() * size);
      const c0 = Math.floor(Math.random() * size);
      const rEnd = r0 + dr * (word.length - 1);
      const cEnd = c0 + dc * (word.length - 1);
      if (rEnd < 0 || rEnd >= size || cEnd < 0 || cEnd >= size) continue;

      let fits = true;
      for (let k = 0; k < word.length; k++) {
        const ch = grid[r0 + dr * k][c0 + dc * k];
        if (ch !== '' && ch !== word[k]) { fits = false; break; }
      }
      if (fits) {
        const cells = [];
        for (let k = 0; k < word.length; k++) {
          const rr = r0 + dr * k, cc = c0 + dc * k;
          grid[rr][cc] = word[k];
          cells.push([rr, cc]);
        }
        placed.push({ word, cells, found: false, color: WF_RIBBONS[placed.length % WF_RIBBONS.length] });
        ok = true;
      }
    }
  }

  const alpha = lang === 'en' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) grid[r][c] = alpha[Math.floor(Math.random() * alpha.length)];
    }
  }
  return { grid, placed };
}

export class WordFinderGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'wordfinder';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.size = 9;
    this.dragStart = null;
    this.previewCells = [];
    this.hintCell = null;
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.grid) && saved.lang === I18n.lang() && !saved.won) {
      this.state = saved;
    } else {
      this.newLevel(saved?.level || 1, false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  newLevel(level = 1, renderNow = true) {
    const lang = I18n.lang();
    const { grid, placed } = wfGenerate(this.size, lang);
    this.state = {
      level,
      lang,
      grid,
      placed,
      won: false,
    };
    this.dragStart = null;
    this.previewCells = [];
    this.hintCell = null;
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.setHighScore(this.id, this.state.level);
    Storage.saveGameState(this.id, this.state);
  }

  _lineCells(r0, c0, r1, c1) {
    const drRaw = r1 - r0, dcRaw = c1 - c0;
    if (drRaw === 0 && dcRaw === 0) return [[r0, c0]];
    const dist = Math.max(Math.abs(drRaw), Math.abs(dcRaw));
    // Snap to 8-way straight line if reasonably aligned
    if (drRaw !== 0 && dcRaw !== 0 && Math.abs(Math.abs(drRaw) - Math.abs(dcRaw)) > 1) {
      if (Math.abs(drRaw) > Math.abs(dcRaw)) c1 = c0;
      else r1 = r0;
    }
    const steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
    const dr = Math.sign(r1 - r0), dc = Math.sign(c1 - c0);
    const res = [];
    for (let k = 0; k <= steps && k < this.size; k++) {
      const rr = r0 + dr * k, cc = c0 + dc * k;
      if (rr >= 0 && rr < this.size && cc >= 0 && cc < this.size) res.push([rr, cc]);
    }
    return res;
  }

  _commitSelection(cells) {
    if (cells.length < 2) return;
    const str = cells.map(([r, c]) => this.state.grid[r][c]).join('');
    const rev = [...str].reverse().join('');
    const match = this.state.placed.find((p) => !p.found && (p.word === str || p.word === rev));
    if (match) {
      match.found = true;
      this.hintCell = null;
      this.ui.sound?.clear(1);
      if (this.state.placed.every((p) => p.found)) {
        this.state.won = true;
        this.save();
        this.render();
        this.ui.showResultModal({
          title: I18n.t('Tüm Kelimeler Bulundu!', 'All Words Found!'),
          subtitle: `${I18n.t('Seviye', 'Level')} ${this.state.level}`,
          isWin: true,
          gameId: this.id,
          primaryLabel: I18n.t('Sonraki Seviye', 'Next Level'),
          onPrimary: () => this.newLevel(this.state.level + 1, true),
        });
        return;
      }
      this.save();
    }
  }

  showHint() {
    const target = this.state.placed.find((p) => !p.found);
    if (!target) return;
    this.hintCell = target.cells[0];
    this.ui.sound?.tap();
    this.ui.showToast(`${I18n.t('İpucu', 'Hint')}: "${target.word[0]}..."`, 1300);
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SEVİYE', 'LEVEL')}</span><span class="hud-value" id="wf-lvl">1</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('KELİME', 'WORDS')}</span><span class="hud-value" id="wf-cnt">0/6</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="wf-wrap">
        <div class="wf-words" id="wf-words"></div>
        <div class="wf-board" id="wf-board"></div>
      </div>
    `;
    this.boardEl = this.stageEl.querySelector('#wf-board');

    const cellFromPoint = (clientX, clientY) => {
      const rect = this.boardEl.getBoundingClientRect();
      const c = Math.floor(((clientX - rect.left) / rect.width) * this.size);
      const r = Math.floor(((clientY - rect.top) / rect.height) * this.size);
      if (r < 0 || r >= this.size || c < 0 || c >= this.size) return null;
      return [r, c];
    };

    this.boardEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const pos = cellFromPoint(e.clientX, e.clientY);
      if (!pos) return;
      if (this.dragStart && (this.dragStart[0] !== pos[0] || this.dragStart[1] !== pos[1])) {
        const line = this._lineCells(this.dragStart[0], this.dragStart[1], pos[0], pos[1]);
        this._commitSelection(line);
        this.dragStart = null;
        this.previewCells = [];
        this.render();
        return;
      }
      this.dragStart = pos;
      this.previewCells = [pos];
      this.render();
    });

    this.boardEl.addEventListener('pointermove', (e) => {
      if (!this.dragStart || (e.buttons === 0 && e.pointerType === 'mouse')) return;
      const pos = cellFromPoint(e.clientX, e.clientY);
      if (!pos) return;
      this.previewCells = this._lineCells(this.dragStart[0], this.dragStart[1], pos[0], pos[1]);
      this.render();
    });

    this.boardEl.addEventListener('pointerup', () => {
      if (this.previewCells.length >= 2) {
        this._commitSelection(this.previewCells);
        this.dragStart = null;
        this.previewCells = [];
        this.render();
      }
    });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="wf-restart" type="button" title="Yeni Bulmaca">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="wf-hint" type="button" title="İpucu">${this.ui.toolbarIcons.hint}</button>
    `;
    this.toolbarEl.querySelector('#wf-restart').addEventListener('click', () => this.newLevel(this.state.level, true));
    this.toolbarEl.querySelector('#wf-hint').addEventListener('click', () => this.showHint());
  }

  render() {
    if (this.state.lang !== I18n.lang()) {
      this.newLevel(this.state.level, false);
    }
    const foundCnt = this.state.placed.filter((p) => p.found).length;
    this.hudEl.querySelector('#wf-lvl').textContent = this.state.level;
    this.hudEl.querySelector('#wf-cnt').textContent = `${foundCnt}/${this.state.placed.length}`;

    this.stageEl.querySelector('#wf-words').innerHTML = this.state.placed
      .map(
        (p) =>
          `<span class="wf-chip ${p.found ? 'found' : ''}" style="${p.found ? `background:${p.color};color:#fff` : ''}">${p.word}</span>`
      )
      .join('');

    const colorMap = new Map();
    for (const p of this.state.placed) {
      if (!p.found) continue;
      for (const [r, c] of p.cells) colorMap.set(`${r},${c}`, p.color);
    }
    const prevSet = new Set(this.previewCells.map(([r, c]) => `${r},${c}`));

    this.boardEl.innerHTML = '';
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const div = document.createElement('div');
        const key = `${r},${c}`;
        const isHint = this.hintCell && this.hintCell[0] === r && this.hintCell[1] === c;
        div.className = 'wf-cell' + (prevSet.has(key) ? ' preview' : '') + (isHint ? ' hint' : '');
        if (colorMap.has(key) && !prevSet.has(key)) {
          div.style.background = colorMap.get(key);
          div.style.color = '#ffffff';
        }
        div.textContent = this.state.grid[r][c];
        this.boardEl.appendChild(div);
      }
    }
  }
}
