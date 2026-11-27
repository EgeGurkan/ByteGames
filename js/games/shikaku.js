import { Storage, DIFFICULTY_LABELS } from '../storage.js';
import { I18n } from '../i18n.js';

// Shikaku (Rectangles Logic Puzzle): Divide the grid into rectangles so each rectangle contains exactly ONE number equal to its area!
const SK_SIZES = {
  beginner: 5,
  easy: 6,
  medium: 7,
  hard: 8,
  extreme: 9,
};

const SK_COLORS = [
  'rgba(242, 116, 116, 0.34)',
  'rgba(84, 183, 224, 0.34)',
  'rgba(247, 201, 72, 0.34)',
  'rgba(86, 194, 113, 0.34)',
  'rgba(165, 121, 214, 0.34)',
  'rgba(240, 147, 73, 0.34)',
  'rgba(78, 205, 196, 0.34)',
];

function skGeneratePuzzle(N) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const used = Array.from({ length: N }, () => Array(N).fill(false));
    const rects = [];
    let ok = true;

    for (let r = 0; r < N && ok; r++) {
      for (let c = 0; c < N && ok; c++) {
        if (used[r][c]) continue;
        // Collect candidate (w, h) rectangles starting at (r, c) with area 2..12
        const cands = [];
        for (let h = 1; h <= Math.min(4, N - r); h++) {
          for (let w = 1; w <= Math.min(4, N - c); w++) {
            const area = w * h;
            if (area < 2 || area > 12) continue;
            let clear = true;
            for (let dr = 0; dr < h && clear; dr++) {
              for (let dc = 0; dc < w && clear; dc++) {
                if (used[r + dr][c + dc]) clear = false;
              }
            }
            if (clear) cands.push([w, h]);
          }
        }
        if (!cands.length) {
          ok = false;
          break;
        }
        const [w, h] = cands[Math.floor(Math.random() * cands.length)];
        for (let dr = 0; dr < h; dr++) {
          for (let dc = 0; dc < w; dc++) used[r + dr][c + dc] = true;
        }
        const cr = r + Math.floor(Math.random() * h);
        const cc = c + Math.floor(Math.random() * w);
        rects.push({ r0: r, c0: c, r1: r + h - 1, c1: c + w - 1, area: w * h, cr, cc });
      }
    }

    if (ok) {
      const clues = Array.from({ length: N }, () => Array(N).fill(0));
      rects.forEach((rc) => { clues[rc.cr][rc.cc] = rc.area; });
      return { size: N, clues, solution: rects };
    }
  }

  // Guaranteed strip fallback
  const clues = Array.from({ length: N }, () => Array(N).fill(0));
  const solution = [];
  for (let r = 0; r < N; r++) {
    clues[r][0] = N;
    solution.push({ r0: r, c0: 0, r1: r, c1: N - 1, area: N, cr: r, cc: 0 });
  }
  return { size: N, clues, solution };
}

export class ShikakuGame {
  constructor({ hudEl, stageEl, toolbarEl, ui, gameDef, initialDifficulty }) {
    this.id = 'shikaku';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.gameDef = gameDef;
    this.initialDifficulty = initialDifficulty;
    this.drag = null; // { r0, c0, r1, c1 }
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (!this.initialDifficulty && saved && Array.isArray(saved.clues) && !saved.won) {
      this.state = saved;
    } else {
      this.startNew(this.initialDifficulty || 'easy', false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  startNew(difficulty, renderNow = true) {
    const N = SK_SIZES[difficulty] || 6;
    const { size, clues, solution } = skGeneratePuzzle(N);
    this.state = {
      difficulty,
      size,
      clues,
      solution,
      boxes: [], // { r0, c0, r1, c1, colorIdx }
      history: [],
      won: false,
    };
    this.drag = null;
    this.save();
    if (renderNow) {
      this.buildDOM();
      this.render();
    }
  }

  save() {
    Storage.saveGameState(this.id, { ...this.state, history: this.state.history.slice(-25) });
  }

  _normalizeRect(a, b) {
    return {
      r0: Math.min(a[0], b[0]),
      c0: Math.min(a[1], b[1]),
      r1: Math.max(a[0], b[0]),
      c1: Math.max(a[1], b[1]),
    };
  }

  _overlaps(x, y) {
    return !(x.r1 < y.r0 || x.r0 > y.r1 || x.c1 < y.c0 || x.c0 > y.c1);
  }

  _isBoxValid(box) {
    const area = (box.r1 - box.r0 + 1) * (box.c1 - box.c0 + 1);
    let clueCount = 0;
    let clueVal = 0;
    for (let r = box.r0; r <= box.r1; r++) {
      for (let c = box.c0; c <= box.c1; c++) {
        if (this.state.clues[r][c] > 0) {
          clueCount++;
          clueVal = this.state.clues[r][c];
        }
      }
    }
    return clueCount === 1 && clueVal === area;
  }

  placeBox(rect) {
    if (this.state.won) return;
    this.state.history.push(this.state.boxes.map((b) => ({ ...b })));
    // If single-tapping an existing box with a 1x1 tap, remove it
    if (rect.r0 === rect.r1 && rect.c0 === rect.c1) {
      const idx = this.state.boxes.findIndex((b) => this._overlaps(b, rect));
      if (idx !== -1) {
        this.state.boxes.splice(idx, 1);
        this.ui.sound?.tap();
        this.save();
        this.render();
      }
      return;
    }
    // Remove overlapping existing boxes
    this.state.boxes = this.state.boxes.filter((b) => !this._overlaps(b, rect));
    this.state.boxes.push({
      ...rect,
      colorIdx: this.state.boxes.length % SK_COLORS.length,
    });
    this.ui.sound?.place();
    this._checkWin();
    this.save();
    this.render();
  }

  _checkWin() {
    const N = this.state.size;
    let covered = 0;
    for (const b of this.state.boxes) {
      if (!this._isBoxValid(b)) return;
      covered += (b.r1 - b.r0 + 1) * (b.c1 - b.c0 + 1);
    }
    if (covered === N * N) {
      this.state.won = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: I18n.t('Tebrikler! Shikaku Çözüldü!', 'Shikaku Solved!'),
        subtitle: `${DIFFICULTY_LABELS[this.state.difficulty]} (${N}×${N})`,
        isWin: true,
        gameId: this.id,
        primaryLabel: I18n.t('Yeni Oyun', 'New Game'),
        onPrimary: () => this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true)),
      });
    }
  }

  showHint() {
    if (this.state.won) return;
    const missing = this.state.solution.find(
      (s) =>
        !this.state.boxes.some(
          (b) => b.r0 === s.r0 && b.c0 === s.c0 && b.r1 === s.r1 && b.c1 === s.c1
        )
    );
    if (!missing) return;
    this.placeBox({ r0: missing.r0, c0: missing.c0, r1: missing.r1, c1: missing.c1 });
  }

  undo() {
    if (!this.state.history.length) return;
    this.state.boxes = this.state.history.pop();
    this.save();
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('KUTU', 'BOXES')}</span><span class="hud-value" id="sk-cnt">0</span></div>
      <button class="hud-tag" id="sk-diff" type="button">${DIFFICULTY_LABELS[this.state.difficulty]} ▾</button>
      <div class="hud-pill"><span class="hud-label">${I18n.t('DOLULUK', 'FILLED')}</span><span class="hud-value" id="sk-pct">0%</span></div>
    `;
    this.hudEl.querySelector('#sk-diff').addEventListener('click', () =>
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true))
    );
    this.stageEl.innerHTML = `
      <div class="sk-wrap">
        <div class="ok-msg" id="sk-preview">&nbsp;</div>
        <div class="sk-board" id="sk-board"></div>
      </div>
    `;
    this.boardEl = this.stageEl.querySelector('#sk-board');
    this.previewEl = this.stageEl.querySelector('#sk-preview');

    const getCell = (e) => {
      const rect = this.boardEl.getBoundingClientRect();
      const c = Math.max(0, Math.min(this.state.size - 1, Math.floor(((e.clientX - rect.left) / rect.width) * this.state.size)));
      const r = Math.max(0, Math.min(this.state.size - 1, Math.floor(((e.clientY - rect.top) / rect.height) * this.state.size)));
      return [r, c];
    };

    this.boardEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const p = getCell(e);
      this.drag = { start: p, end: p };
      this.render();
    });
    this.boardEl.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      this.drag.end = getCell(e);
      this.render();
    });
    window.addEventListener('pointerup', () => {
      if (!this.drag) return;
      const rect = this._normalizeRect(this.drag.start, this.drag.end);
      this.drag = null;
      this.placeBox(rect);
    });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="sk-restart" type="button">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="sk-hint" type="button">${this.ui.toolbarIcons.hint}</button>
      <button class="tool-btn" id="sk-undo" type="button">${this.ui.toolbarIcons.undo}</button>
    `;
    this.toolbarEl.querySelector('#sk-restart').addEventListener('click', () =>
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true))
    );
    this.toolbarEl.querySelector('#sk-hint').addEventListener('click', () => this.showHint());
    this.toolbarEl.querySelector('#sk-undo').addEventListener('click', () => this.undo());
  }

  render() {
    const N = this.state.size;
    let covered = 0;
    this.state.boxes.forEach((b) => { covered += (b.r1 - b.r0 + 1) * (b.c1 - b.c0 + 1); });
    this.hudEl.querySelector('#sk-cnt').textContent = `${this.state.boxes.length}/${this.state.solution.length}`;
    this.hudEl.querySelector('#sk-pct').textContent = `${Math.min(100, Math.round((covered / (N * N)) * 100))}%`;
    this.toolbarEl.querySelector('#sk-undo').disabled = this.state.history.length === 0;

    const dragRect = this.drag ? this._normalizeRect(this.drag.start, this.drag.end) : null;
    if (dragRect) {
      const w = dragRect.c1 - dragRect.c0 + 1;
      const h = dragRect.r1 - dragRect.r0 + 1;
      this.previewEl.textContent = `${w} × ${h} = ${w * h}`;
    } else {
      this.previewEl.innerHTML = '&nbsp;';
    }

    this.boardEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
    this.boardEl.style.gridTemplateRows = `repeat(${N}, 1fr)`;
    this.boardEl.innerHTML = '';

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const cell = document.createElement('div');
        cell.className = 'sk-cell';
        const box = this.state.boxes.find((b) => r >= b.r0 && r <= b.r1 && c >= b.c0 && c <= b.c1);
        if (box) {
          const valid = this._isBoxValid(box);
          cell.style.background = valid ? SK_COLORS[box.colorIdx] : 'rgba(224, 90, 90, 0.25)';
          const bColor = valid ? 'var(--accent)' : 'var(--danger)';
          if (r === box.r0) cell.style.borderTop = `2.5px solid ${bColor}`;
          if (r === box.r1) cell.style.borderBottom = `2.5px solid ${bColor}`;
          if (c === box.c0) cell.style.borderLeft = `2.5px solid ${bColor}`;
          if (c === box.c1) cell.style.borderRight = `2.5px solid ${bColor}`;
        }
        if (dragRect && r >= dragRect.r0 && r <= dragRect.r1 && c >= dragRect.c0 && c <= dragRect.c1) {
          cell.classList.add('dragging');
        }
        if (this.state.clues[r][c] > 0) {
          cell.textContent = this.state.clues[r][c];
        }
        this.boardEl.appendChild(cell);
      }
    }
  }
}
