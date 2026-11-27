import { Storage } from '../storage.js';

const GRID_SIZE = 10;

// Official 1010! polyomino shapes with vibrant palette matching reference screenshot
const SHAPES = [
  { cells: [[0, 0]], color: '#7986cb' }, // 1x1 indigo
  { cells: [[0, 0], [0, 1]], color: '#f7c948' }, // 1x2 yellow
  { cells: [[0, 0], [1, 0]], color: '#f7c948' }, // 2x1 yellow
  { cells: [[0, 0], [0, 1], [0, 2]], color: '#f09349' }, // 1x3 orange
  { cells: [[0, 0], [1, 0], [2, 0]], color: '#f09349' }, // 3x1 orange
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: '#eb6c8b' }, // 1x4 pink
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], color: '#eb6c8b' }, // 4x1 pink
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], color: '#df6451' }, // 1x5 red-coral
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], color: '#df6451' }, // 5x1 red-coral
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: '#8fd14f' }, // 2x2 lime
  {
    cells: [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1], [1, 2],
      [2, 0], [2, 1], [2, 2],
    ],
    color: '#4ecdc4', // 3x3 teal
  },
  // Small L-shapes (3 cells)
  { cells: [[0, 0], [1, 0], [1, 1]], color: '#56c271' },
  { cells: [[0, 1], [1, 0], [1, 1]], color: '#56c271' },
  { cells: [[0, 0], [0, 1], [1, 0]], color: '#56c271' },
  { cells: [[0, 0], [0, 1], [1, 1]], color: '#56c271' },
  // Big L-shapes (5 cells)
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], color: '#54b7e0' },
  { cells: [[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]], color: '#54b7e0' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], color: '#54b7e0' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], color: '#54b7e0' },
];

function createEmptyGrid() {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
}

function randomPiece() {
  const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const maxR = Math.max(...s.cells.map((c) => c[0]));
  const maxC = Math.max(...s.cells.map((c) => c[1]));
  return {
    cells: s.cells.map((c) => [...c]),
    color: s.color,
    rows: maxR + 1,
    cols: maxC + 1,
    used: false,
  };
}

function cloneState(s) {
  return {
    grid: s.grid.map((row) => [...row]),
    pieces: s.pieces.map((p) => ({
      ...p,
      cells: p.cells.map((c) => [...c]),
    })),
    score: s.score,
    moveCount: s.moveCount,
  };
}

export class Game1010 {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'game1010';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;

    this.selectedPieceIdx = null;
    this.dragState = null;
    this.ghostEl = null;
    this.hintCells = [];

    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.grid) && saved.grid.length === GRID_SIZE && !saved.gameOver) {
      this.state = {
        grid: saved.grid,
        pieces: saved.pieces,
        score: saved.score || 0,
        moveCount: saved.moveCount || 0,
        undoLeft: typeof saved.undoLeft === 'number' ? saved.undoLeft : 5,
        nextUndoMilestone: saved.nextUndoMilestone || 10,
        history: Array.isArray(saved.history) ? saved.history : [],
        gameOver: false,
      };
    } else {
      this.newGame(false);
    }

    this.buildDOM();
    this.render();
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  destroy() {
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this._removeGhost();
  }

  newGame(renderNow = true) {
    this.state = {
      grid: createEmptyGrid(),
      pieces: [randomPiece(), randomPiece(), randomPiece()],
      score: 0,
      moveCount: 0,
      undoLeft: 5,
      nextUndoMilestone: 10,
      history: [],
      gameOver: false,
    };
    this.selectedPieceIdx = null;
    this.hintCells = [];
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.setHighScore(this.id, this.state.score);
    Storage.saveGameState(this.id, {
      ...this.state,
      history: this.state.history.slice(-25),
    });
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill">
        <span class="hud-label">SKOR</span>
        <span class="hud-value" id="g1010-score">0</span>
      </div>
      <div class="hud-pill">
        <span class="hud-label">HAMLE</span>
        <span class="hud-value" id="g1010-moves">0</span>
      </div>
      <div class="hud-pill">
        <span class="hud-label">EN YÜKSEK</span>
        <span class="hud-value" id="g1010-best">0</span>
      </div>
    `;

    this.stageEl.innerHTML = `
      <div class="g1010-wrap">
        <div class="g1010-board" id="g1010-board"></div>
        <div class="g1010-tray" id="g1010-tray"></div>
      </div>
    `;

    this.boardEl = this.stageEl.querySelector('#g1010-board');
    this.trayEl = this.stageEl.querySelector('#g1010-tray');

    this.cellEls = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      this.cellEls[r] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'g1010-cell';
        cell.dataset.r = r;
        cell.dataset.c = c;
        cell.addEventListener('click', () => this._onBoardCellClick(r, c));
        this.boardEl.appendChild(cell);
        this.cellEls[r][c] = cell;
      }
    }

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="g1010-restart" type="button" title="Yeniden Başla" aria-label="Yeniden Başla">
        ${this.ui.toolbarIcons.restart}
      </button>
      <button class="tool-btn" id="g1010-hint" type="button" title="İpucu" aria-label="İpucu">
        ${this.ui.toolbarIcons.hint}
      </button>
      <button class="tool-btn" id="g1010-undo" type="button" title="Geri Al" aria-label="Geri Al">
        ${this.ui.toolbarIcons.undo}
        <span class="tool-badge" id="g1010-undo-badge">5</span>
        <span class="tool-sub" id="g1010-undo-sub">+1: 10</span>
      </button>
    `;

    this.toolbarEl.querySelector('#g1010-restart').addEventListener('click', () => {
      this.newGame(true);
      this.ui.showToast('Yeni 1010! oyunu başladı');
    });
    this.toolbarEl.querySelector('#g1010-hint').addEventListener('click', () => this.showHint());
    this.toolbarEl.querySelector('#g1010-undo').addEventListener('click', () => this.undo());
  }

  canPlace(piece, baseR, baseC) {
    if (!piece || piece.used) return false;
    for (const [dr, dc] of piece.cells) {
      const r = baseR + dr;
      const c = baseC + dc;
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
      if (this.state.grid[r][c] !== null) return false;
    }
    return true;
  }

  placePiece(pieceIdx, baseR, baseC) {
    const piece = this.state.pieces[pieceIdx];
    if (!this.canPlace(piece, baseR, baseC)) return false;

    // Save snapshot for undo
    this.state.history.push(cloneState(this.state));
    if (this.state.history.length > 30) this.state.history.shift();

    for (const [dr, dc] of piece.cells) {
      this.state.grid[baseR + dr][baseC + dc] = piece.color;
    }
    piece.used = true;
    this.state.score += piece.cells.length;
    this.state.moveCount += 1;
    this.selectedPieceIdx = null;
    this.hintCells = [];

    // Check full rows and columns simultaneously
    const fullRows = [];
    const fullCols = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      if (this.state.grid[r].every((v) => v !== null)) fullRows.push(r);
    }
    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (this.state.grid[r][c] === null) {
          full = false;
          break;
        }
      }
      if (full) fullCols.push(c);
    }

    const clearedLines = fullRows.length + fullCols.length;
    if (clearedLines > 0) {
      const clearedSet = new Set();
      fullRows.forEach((r) => {
        for (let c = 0; c < GRID_SIZE; c++) clearedSet.add(`${r},${c}`);
      });
      fullCols.forEach((c) => {
        for (let r = 0; r < GRID_SIZE; r++) clearedSet.add(`${r},${c}`);
      });

      clearedSet.forEach((key) => {
        const [r, c] = key.split(',').map(Number);
        this.state.grid[r][c] = null;
        this.cellEls[r][c].classList.add('clearing');
        setTimeout(() => this.cellEls[r][c]?.classList.remove('clearing'), 280);
      });

      // Combo scoring: 10 per line + bonus for multiple lines at once
      const bonus = clearedLines * 10 + (clearedLines > 1 ? clearedLines * 5 : 0);
      this.state.score += bonus;
      this.ui.sound?.clear(clearedLines);
      if (clearedLines > 1) {
        this.ui.showToast(`Kombo ×${clearedLines}! +${bonus} Puan`, 1400);
      }
    } else {
      this.ui.sound?.place();
    }

    // Undo grant rule: every 10 valid moves grants +1 undo charge
    if (this.state.moveCount >= this.state.nextUndoMilestone) {
      this.state.undoLeft += 1;
      this.state.nextUndoMilestone += 10;
      this.ui.showToast('+1 Geri Alma Hakkı Kazandın!');
    }

    // Deal 3 fresh pieces when all 3 are used
    if (this.state.pieces.every((p) => p.used)) {
      this.state.pieces = [randomPiece(), randomPiece(), randomPiece()];
    }

    // Check game over
    if (!this.hasAnyValidMove()) {
      this.state.gameOver = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: 'Oyun Bitti!',
        subtitle: `Skorun: ${this.state.score} • En Yüksek: ${Storage.getHighScore(this.id)}`,
        primaryLabel: 'Tekrar Oyna',
        onPrimary: () => this.newGame(true),
      });
      return true;
    }

    this.save();
    this.render();
    return true;
  }

  hasAnyValidMove() {
    for (const piece of this.state.pieces) {
      if (piece.used) continue;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (this.canPlace(piece, r, c)) return true;
        }
      }
    }
    return false;
  }

  undo() {
    if (this.state.undoLeft <= 0) {
      this.ui.showToast('Geri alma hakkın kalmadı!');
      return;
    }
    if (this.state.history.length === 0) {
      this.ui.showToast('Geri alınacak hamle yok');
      return;
    }
    const prev = this.state.history.pop();
    this.state.grid = prev.grid;
    this.state.pieces = prev.pieces;
    this.state.score = prev.score;
    this.state.moveCount = prev.moveCount;
    this.state.undoLeft -= 1;
    this.state.gameOver = false;
    this.selectedPieceIdx = null;
    this.hintCells = [];
    this.save();
    this.render();
  }

  showHint() {
    let best = null;
    let bestScore = -1;

    this.state.pieces.forEach((piece, idx) => {
      if (piece.used) return;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (!this.canPlace(piece, r, c)) continue;
          // Evaluate lines cleared + edge contact
          let score = piece.cells.length;
          const tempGrid = this.state.grid.map((row) => [...row]);
          for (const [dr, dc] of piece.cells) tempGrid[r + dr][c + dc] = piece.color;
          for (let rr = 0; rr < GRID_SIZE; rr++) {
            if (tempGrid[rr].every((v) => v !== null)) score += 50;
          }
          for (let cc = 0; cc < GRID_SIZE; cc++) {
            if (tempGrid.every((row) => row[cc] !== null)) score += 50;
          }
          if (score > bestScore) {
            bestScore = score;
            best = { idx, r, c, piece };
          }
        }
      }
    });

    if (!best) {
      this.ui.showToast('Uygun hamle bulunamadı');
      return;
    }

    this.selectedPieceIdx = best.idx;
    this.hintCells = best.piece.cells.map(([dr, dc]) => [best.r + dr, best.c + dc]);
    this.render();
    this.ui.showToast('Önerilen konum vurgulandı');
  }

  _onBoardCellClick(r, c) {
    if (this.selectedPieceIdx === null) return;
    const piece = this.state.pieces[this.selectedPieceIdx];
    if (!piece || piece.used) return;

    // Try placing with clicked cell as top-left, or centered if needed
    const centerR = r - Math.floor(piece.rows / 2);
    const centerC = c - Math.floor(piece.cols / 2);
    if (this.canPlace(piece, r, c)) {
      this.placePiece(this.selectedPieceIdx, r, c);
    } else if (this.canPlace(piece, centerR, centerC)) {
      this.placePiece(this.selectedPieceIdx, centerR, centerC);
    } else {
      this.ui.showToast('Bu blok buraya sığmıyor');
    }
  }

  _startDrag(idx, e) {
    const piece = this.state.pieces[idx];
    if (!piece || piece.used || this.state.gameOver) return;

    e.preventDefault();
    this.selectedPieceIdx = idx;
    this.hintCells = [];

    const boardRect = this.boardEl.getBoundingClientRect();
    const cellSize = (boardRect.width - 4 * (GRID_SIZE - 1)) / GRID_SIZE;

    const ghost = document.createElement('div');
    ghost.className = 'g1010-drag-ghost';
    ghost.style.gridTemplateColumns = `repeat(${piece.cols}, ${cellSize}px)`;
    ghost.style.gridTemplateRows = `repeat(${piece.rows}, ${cellSize}px)`;

    for (let r = 0; r < piece.rows; r++) {
      for (let c = 0; c < piece.cols; c++) {
        const div = document.createElement('div');
        div.className = 'g1010-piece-cell';
        div.style.width = `${cellSize}px`;
        div.style.height = `${cellSize}px`;
        const filled = piece.cells.some(([pr, pc]) => pr === r && pc === c);
        div.style.background = filled ? piece.color : 'transparent';
        ghost.appendChild(div);
      }
    }
    document.body.appendChild(ghost);
    this.ghostEl = ghost;

    this.dragState = {
      idx,
      piece,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      cellSize,
      hoverPos: null,
    };

    this._updateGhost(e.clientX, e.clientY);
    this.render();
  }

  _updateGhost(clientX, clientY) {
    if (!this.ghostEl || !this.dragState) return;
    this.ghostEl.style.left = `${clientX}px`;
    this.ghostEl.style.top = `${clientY}px`;

    // Clear previous previews
    this._clearPreview();

    const boardRect = this.boardEl.getBoundingClientRect();
    const step = (boardRect.width + 4) / GRID_SIZE;
    const { piece } = this.dragState;

    // Ghost is visually lifted slightly above finger (-85% Y)
    const ghostRect = this.ghostEl.getBoundingClientRect();
    const relX = ghostRect.left - boardRect.left;
    const relY = ghostRect.top - boardRect.top;

    const baseC = Math.round(relX / step);
    const baseR = Math.round(relY / step);

    if (
      baseR >= -1 &&
      baseR < GRID_SIZE &&
      baseC >= -1 &&
      baseC < GRID_SIZE
    ) {
      let targetR = baseR;
      let targetC = baseC;
      let valid = this.canPlace(piece, targetR, targetC);
      // Forgiving snap to immediate neighbor if exact rounded cell is blocked
      if (!valid) {
        for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          if (this.canPlace(piece, baseR + dr, baseC + dc)) {
            targetR = baseR + dr;
            targetC = baseC + dc;
            valid = true;
            break;
          }
        }
      }
      this.dragState.hoverPos = valid ? { r: targetR, c: targetC } : null;
      for (const [dr, dc] of piece.cells) {
        const rr = targetR + dr;
        const cc = targetC + dc;
        if (rr >= 0 && rr < GRID_SIZE && cc >= 0 && cc < GRID_SIZE) {
          this.cellEls[rr][cc].classList.add(valid ? 'preview-valid' : 'preview-invalid');
          if (valid) this.cellEls[rr][cc].style.background = piece.color;
        }
      }
    } else {
      this.dragState.hoverPos = null;
    }
  }

  _clearPreview() {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const el = this.cellEls[r][c];
        el.classList.remove('preview-valid', 'preview-invalid');
        el.style.background = this.state.grid[r][c] || '';
      }
    }
  }

  _onPointerMove(e) {
    if (!this.dragState) return;
    const dist = Math.hypot(e.clientX - this.dragState.startX, e.clientY - this.dragState.startY);
    if (dist > 6) this.dragState.moved = true;
    this._updateGhost(e.clientX, e.clientY);
  }

  _onPointerUp() {
    if (!this.dragState) return;
    const { idx, moved, hoverPos } = this.dragState;
    this._removeGhost();
    this._clearPreview();
    this.dragState = null;

    if (moved && hoverPos) {
      this.placePiece(idx, hoverPos.r, hoverPos.c);
    } else {
      // Keep piece selected for tap-to-place
      this.render();
    }
  }

  _removeGhost() {
    if (this.ghostEl) {
      this.ghostEl.remove();
      this.ghostEl = null;
    }
  }

  render() {
    this.hudEl.querySelector('#g1010-score').textContent = this.state.score;
    this.hudEl.querySelector('#g1010-moves').textContent = this.state.moveCount;
    this.hudEl.querySelector('#g1010-best').textContent = Math.max(
      this.state.score,
      Storage.getHighScore(this.id)
    );

    // Board cells
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const el = this.cellEls[r][c];
        el.classList.remove('preview-valid', 'preview-invalid');
        const val = this.state.grid[r][c];
        el.style.background = val || '';
        el.classList.toggle('filled', Boolean(val));
        const isHint = this.hintCells.some(([hr, hc]) => hr === r && hc === c);
        if (isHint && !val) {
          el.classList.add('preview-valid');
          el.style.background = this.state.pieces[this.selectedPieceIdx]?.color || 'var(--accent)';
        }
      }
    }

    // Tray pieces
    this.trayEl.innerHTML = '';
    this.state.pieces.forEach((piece, idx) => {
      const slot = document.createElement('div');
      slot.className = 'g1010-slot';
      if (piece.used) slot.classList.add('used');
      if (this.selectedPieceIdx === idx && !piece.used) slot.classList.add('selected');
      if (this.dragState && this.dragState.idx === idx) slot.classList.add('dragging');
      slot.dataset.pieceIdx = idx;

      if (!piece.used) {
        const grid = document.createElement('div');
        grid.className = 'g1010-piece-grid';
        grid.style.gridTemplateColumns = `repeat(${piece.cols}, 14px)`;
        grid.style.gridTemplateRows = `repeat(${piece.rows}, 14px)`;
        for (let r = 0; r < piece.rows; r++) {
          for (let c = 0; c < piece.cols; c++) {
            const cell = document.createElement('div');
            cell.className = 'g1010-piece-cell';
            const filled = piece.cells.some(([pr, pc]) => pr === r && pc === c);
            cell.style.background = filled ? piece.color : 'transparent';
            grid.appendChild(cell);
          }
        }
        slot.appendChild(grid);
        slot.addEventListener('pointerdown', (e) => this._startDrag(idx, e));
      }

      this.trayEl.appendChild(slot);
    });

    // Undo button state
    const undoBtn = this.toolbarEl.querySelector('#g1010-undo');
    const undoBadge = this.toolbarEl.querySelector('#g1010-undo-badge');
    const undoSub = this.toolbarEl.querySelector('#g1010-undo-sub');
    undoBadge.textContent = this.state.undoLeft;
    const movesToNext = Math.max(1, this.state.nextUndoMilestone - this.state.moveCount);
    undoSub.textContent = `+1: ${movesToNext}`;
    undoBtn.disabled = this.state.undoLeft <= 0 || this.state.history.length === 0;
  }
}
