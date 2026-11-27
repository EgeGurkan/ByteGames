import { Storage, DIFFICULTY_LABELS } from '../storage.js';

const MS_CONFIG = {
  beginner: { cols: 8, rows: 10, mines: 10 },
  easy: { cols: 9, rows: 12, mines: 16 },
  medium: { cols: 10, rows: 14, mines: 26 },
  hard: { cols: 12, rows: 16, mines: 42 },
  extreme: { cols: 13, rows: 18, mines: 60 },
};

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export class MinesweeperGame {
  constructor({ hudEl, stageEl, toolbarEl, ui, gameDef, initialDifficulty }) {
    this.id = 'minesweeper';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.gameDef = gameDef;
    this.initialDifficulty = initialDifficulty;
    this.mode = 'dig'; // 'dig' | 'flag'
    this.timerInterval = null;
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (
      !this.initialDifficulty &&
      saved &&
      saved.difficulty &&
      Array.isArray(saved.grid) &&
      !saved.gameOver &&
      !saved.won
    ) {
      this.state = saved;
    } else {
      this.startNew(this.initialDifficulty || 'easy', false);
    }

    this.buildDOM();
    this.render();
    this._startTimer();
  }

  destroy() {
    clearInterval(this.timerInterval);
  }

  startNew(difficulty, renderNow = true) {
    const cfg = MS_CONFIG[difficulty] || MS_CONFIG.easy;
    const grid = Array.from({ length: cfg.rows }, () =>
      Array.from({ length: cfg.cols }, () => ({
        mine: false,
        revealed: false,
        flagged: false,
        adj: 0,
      }))
    );

    this.state = {
      difficulty,
      rows: cfg.rows,
      cols: cfg.cols,
      mines: cfg.mines,
      grid,
      generated: false,
      elapsed: 0,
      exploded: null,
      gameOver: false,
      won: false,
    };
    this.mode = 'dig';
    this.save();
    if (renderNow) {
      this.buildDOM();
      this.render();
    }
  }

  save() {
    Storage.saveGameState(this.id, this.state);
  }

  _startTimer() {
    clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      if (this.state.generated && !this.state.gameOver && !this.state.won) {
        this.state.elapsed += 1;
        const el = this.hudEl.querySelector('#ms-time');
        if (el) el.textContent = `${this.state.elapsed}s`;
      }
    }, 1000);
  }

  _placeMines(safeR, safeC) {
    const { rows, cols, mines, grid } = this.state;
    const forbidden = new Set();
    forbidden.add(`${safeR},${safeC}`);
    for (const [dr, dc] of DIRS) {
      const nr = safeR + dr;
      const nc = safeC + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        forbidden.add(`${nr},${nc}`);
      }
    }

    const candidates = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!forbidden.has(`${r},${c}`)) candidates.push([r, c]);
      }
    }

    // Shuffle candidates
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    const mineCount = Math.min(mines, candidates.length);
    for (let i = 0; i < mineCount; i++) {
      const [r, c] = candidates[i];
      grid[r][c].mine = true;
    }

    // Compute neighbor counts
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].mine) continue;
        let count = 0;
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc].mine) {
            count++;
          }
        }
        grid[r][c].adj = count;
      }
    }

    this.state.generated = true;
  }

  _floodReveal(startR, startC) {
    const { rows, cols, grid } = this.state;
    const queue = [[startR, startC]];
    while (queue.length > 0) {
      const [r, c] = queue.shift();
      const cell = grid[r][c];
      if (cell.revealed || cell.flagged) continue;
      cell.revealed = true;
      if (cell.adj === 0 && !cell.mine) {
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            if (!grid[nr][nc].revealed && !grid[nr][nc].flagged) {
              queue.push([nr, nc]);
            }
          }
        }
      }
    }
  }

  _checkWin() {
    const { rows, cols, grid } = this.state;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!grid[r][c].mine && !grid[r][c].revealed) return false;
      }
    }
    this.state.won = true;
    // Auto-flag all remaining mines
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].mine) grid[r][c].flagged = true;
      }
    }
    const best = Storage.setBestTime(this.id, this.state.difficulty, this.state.elapsed);
    this.save();
    this.render();
    this.ui.showResultModal({
      title: 'Tebrikler! Kazandın!',
      subtitle: `${DIFFICULTY_LABELS[this.state.difficulty]} • Süre: ${this.state.elapsed}s${best ? ` • En İyi: ${best}s` : ''}`,
      isWin: true,
      gameId: this.id,
      primaryLabel: 'Yeni Oyun',
      onPrimary: () => this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true)),
    });
    return true;
  }

  _triggerLoss(r, c) {
    this.state.gameOver = true;
    this.state.exploded = [r, c];
    for (let rr = 0; rr < this.state.rows; rr++) {
      for (let cc = 0; cc < this.state.cols; cc++) {
        if (this.state.grid[rr][cc].mine) {
          this.state.grid[rr][cc].revealed = true;
        }
      }
    }
    this.save();
    this.render();
    this.ui.showResultModal({
      title: 'Mayına Bastın!',
      subtitle: `${DIFFICULTY_LABELS[this.state.difficulty]} • Süre: ${this.state.elapsed}s`,
      primaryLabel: 'Tekrar Dene',
      onPrimary: () => this.startNew(this.state.difficulty, true),
      secondaryLabel: 'Zorluk Değiştir',
      onSecondary: () => this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true)),
    });
  }

  handleCellTap(r, c, forceFlag = false) {
    if (this.state.gameOver || this.state.won) return;
    const cell = this.state.grid[r][c];

    if (forceFlag || this.mode === 'flag') {
      if (cell.revealed) return;
      cell.flagged = !cell.flagged;
      this.ui.sound?.flag();
      this.save();
      this.render();
      return;
    }

    // Chording if tapping an already revealed number
    if (cell.revealed && cell.adj > 0) {
      let flagsAround = 0;
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (
          nr >= 0 && nr < this.state.rows &&
          nc >= 0 && nc < this.state.cols &&
          this.state.grid[nr][nc].flagged
        ) {
          flagsAround++;
        }
      }
      if (flagsAround === cell.adj) {
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < this.state.rows && nc >= 0 && nc < this.state.cols) {
            const nCell = this.state.grid[nr][nc];
            if (!nCell.revealed && !nCell.flagged) {
              if (nCell.mine) {
                this._triggerLoss(nr, nc);
                return;
              }
              this._floodReveal(nr, nc);
            }
          }
        }
        if (!this._checkWin()) {
          this.save();
          this.render();
        }
      }
      return;
    }

    if (cell.flagged || cell.revealed) return;

    if (!this.state.generated) {
      this._placeMines(r, c);
    }

    if (cell.mine) {
      this._triggerLoss(r, c);
      return;
    }

    this._floodReveal(r, c);
    this.ui.sound?.place();
    if (!this._checkWin()) {
      this.save();
      this.render();
    }
  }

  showHint() {
    if (this.state.gameOver || this.state.won) return;
    if (!this.state.generated) {
      this.handleCellTap(Math.floor(this.state.rows / 2), Math.floor(this.state.cols / 2));
      return;
    }
    // Find a safe unrevealed cell adjacent to revealed area
    const safeCandidates = [];
    for (let r = 0; r < this.state.rows; r++) {
      for (let c = 0; c < this.state.cols; c++) {
        const cell = this.state.grid[r][c];
        if (!cell.revealed && !cell.mine && !cell.flagged) {
          safeCandidates.push([r, c]);
        }
      }
    }
    if (safeCandidates.length === 0) return;
    const [hr, hc] = safeCandidates[Math.floor(Math.random() * safeCandidates.length)];
    this._floodReveal(hr, hc);
    this.ui.showToast('Güvenli bir kare açıldı');
    if (!this._checkWin()) {
      this.save();
      this.render();
    }
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill">
        <span class="hud-label">MAYIN</span>
        <span class="hud-value" id="ms-mines">${this.state.mines}</span>
      </div>
      <button class="hud-tag" id="ms-diff-btn" type="button">${DIFFICULTY_LABELS[this.state.difficulty]} ▾</button>
      <div class="hud-pill">
        <span class="hud-label">SÜRE</span>
        <span class="hud-value" id="ms-time">${this.state.elapsed}s</span>
      </div>
    `;

    this.hudEl.querySelector('#ms-diff-btn').addEventListener('click', () => {
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true));
    });

    this.stageEl.innerHTML = `
      <div class="ms-wrap">
        <div class="ms-board-scroll">
          <div class="ms-board" id="ms-board"></div>
        </div>
        <div class="ms-mode-pill" role="group" aria-label="Kazma veya Bayrak Modu">
          <button class="ms-mode-btn ${this.mode === 'dig' ? 'active' : ''}" id="ms-mode-dig" type="button" title="Kazma Modu" aria-label="Kazma Modu">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
              <path d="M12 2a1 1 0 0 1 1 1v1.1a7 7 0 0 1 2.55 1.06l.78-.78a1 1 0 1 1 1.41 1.41l-.78.78A7 7 0 0 1 18.9 11H20a1 1 0 1 1 0 2h-1.1a7 7 0 0 1-1.06 2.55l.78.78a1 1 0 1 1-1.41 1.41l-.78-.78A7 7 0 0 1 13 18.9V20a1 1 0 1 1-2 0v-1.1a7 7 0 0 1-2.55-1.06l-.78.78a1 1 0 1 1-1.41-1.41l.78-.78A7 7 0 0 1 5.1 13H4a1 1 0 1 1 0-2h1.1a7 7 0 0 1 1.06-2.55l-.78-.78a1 1 0 1 1 1.41-1.41l.78.78A7 7 0 0 1 11 5.1V3a1 1 0 0 1 1-1zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>
            </svg>
          </button>
          <button class="ms-mode-btn ${this.mode === 'flag' ? 'active' : ''}" id="ms-mode-flag" type="button" title="Bayrak Modu" aria-label="Bayrak Modu">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M5 3v18h2v-7h10l-2-4 2-4H7V3H5z"/>
            </svg>
          </button>
        </div>
      </div>
    `;

    this.boardEl = this.stageEl.querySelector('#ms-board');
    const maxW = Math.min(window.innerWidth - 32, 410);
    const cellPx = Math.max(24, Math.min(36, Math.floor(maxW / this.state.cols)));
    this.boardEl.style.gridTemplateColumns = `repeat(${this.state.cols}, ${cellPx}px)`;
    this.boardEl.style.gridTemplateRows = `repeat(${this.state.rows}, ${cellPx}px)`;

    this.cellEls = [];
    for (let r = 0; r < this.state.rows; r++) {
      this.cellEls[r] = [];
      for (let c = 0; c < this.state.cols; c++) {
        const cell = document.createElement('div');
        cell.className = 'ms-cell';
        cell.style.width = `${cellPx}px`;
        cell.style.height = `${cellPx}px`;
        cell.style.fontSize = `${Math.max(12, Math.floor(cellPx * 0.52))}px`;
        let pressTimer = null;
        let longPressed = false;
        cell.addEventListener('pointerdown', (e) => {
          if (e.button && e.button !== 0) return;
          longPressed = false;
          clearTimeout(pressTimer);
          pressTimer = setTimeout(() => {
            if (!this.state.grid[r][c].revealed) {
              longPressed = true;
              this.handleCellTap(r, c, true);
            }
          }, 360);
        });
        cell.addEventListener('pointerup', () => clearTimeout(pressTimer));
        cell.addEventListener('pointerleave', () => clearTimeout(pressTimer));
        cell.addEventListener('pointercancel', () => clearTimeout(pressTimer));
        cell.addEventListener('click', () => {
          if (longPressed) {
            longPressed = false;
            return;
          }
          this.handleCellTap(r, c, false);
        });
        cell.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          this.handleCellTap(r, c, true);
        });
        this.boardEl.appendChild(cell);
        this.cellEls[r][c] = cell;
      }
    }

    const digBtn = this.stageEl.querySelector('#ms-mode-dig');
    const flagBtn = this.stageEl.querySelector('#ms-mode-flag');
    digBtn.addEventListener('click', () => {
      this.mode = 'dig';
      digBtn.classList.add('active');
      flagBtn.classList.remove('active');
    });
    flagBtn.addEventListener('click', () => {
      this.mode = 'flag';
      flagBtn.classList.add('active');
      digBtn.classList.remove('active');
    });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="ms-restart" type="button" title="Yeni Oyun" aria-label="Yeni Oyun">
        ${this.ui.toolbarIcons.restart}
      </button>
      <button class="tool-btn" id="ms-hint" type="button" title="İpucu" aria-label="İpucu">
        ${this.ui.toolbarIcons.hint}
      </button>
    `;

    this.toolbarEl.querySelector('#ms-restart').addEventListener('click', () => {
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true));
    });
    this.toolbarEl.querySelector('#ms-hint').addEventListener('click', () => this.showHint());
  }

  _isHiddenBlock(r, c) {
    if (r < 0 || r >= this.state.rows || c < 0 || c >= this.state.cols) return false;
    return !this.state.grid[r][c].revealed;
  }

  render() {
    let flagCount = 0;
    const { rows, cols, grid } = this.state;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        const el = this.cellEls[r][c];
        if (cell.flagged) flagCount++;

        el.className = 'ms-cell';
        el.style.borderRadius = '0px';
        el.innerHTML = '';

        if (!cell.revealed) {
          el.classList.add('hidden-cell');
          // Seamless merged-island corner radius matching reference screenshot!
          const up = this._isHiddenBlock(r - 1, c);
          const down = this._isHiddenBlock(r + 1, c);
          const left = this._isHiddenBlock(r, c - 1);
          const right = this._isHiddenBlock(r, c + 1);
          const tl = !up && !left ? '6px' : '0px';
          const tr = !up && !right ? '6px' : '0px';
          const br = !down && !right ? '6px' : '0px';
          const bl = !down && !left ? '6px' : '0px';
          el.style.borderRadius = `${tl} ${tr} ${br} ${bl}`;

          if (cell.flagged) {
            el.classList.add('flagged');
            el.innerHTML = `<svg viewBox="0 0 24 24" width="60%" height="60%" fill="currentColor"><path d="M5 3v18h2v-7h10l-2-4 2-4H7V3H5z"/></svg>`;
          }
        } else if (cell.mine) {
          const isExp =
            this.state.exploded &&
            this.state.exploded[0] === r &&
            this.state.exploded[1] === c;
          el.classList.add(isExp ? 'mine-exploded' : 'mine-revealed');
          el.textContent = '✸';
        } else {
          el.classList.add('revealed');
          if (cell.adj > 0) {
            el.classList.add(`num-${cell.adj}`);
            el.textContent = cell.adj;
          }
        }
      }
    }

    const minesLeft = this.state.mines - flagCount;
    const minesEl = this.hudEl.querySelector('#ms-mines');
    if (minesEl) minesEl.textContent = minesLeft;
  }
}
