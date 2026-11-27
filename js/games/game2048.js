import { Storage } from '../storage.js';

const SIZE = 4;

function emptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

function cloneBoard(b) {
  return b.map((row) => [...row]);
}

function slideRowLeft(row) {
  const nonZero = row.filter((v) => v !== 0);
  const result = [];
  let gained = 0;
  const mergedIndices = [];

  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      result.push(val);
      mergedIndices.push(result.length - 1);
      gained += val;
      i++;
    } else {
      result.push(nonZero[i]);
    }
  }

  while (result.length < SIZE) result.push(0);
  return { row: result, gained, mergedIndices };
}

function applyMoveToBoard(board, dir) {
  const next = cloneBoard(board);
  let moved = false;
  let gained = 0;
  const mergedCells = [];

  if (dir === 'left' || dir === 'right') {
    for (let r = 0; r < SIZE; r++) {
      const src = dir === 'left' ? next[r] : [...next[r]].reverse();
      const { row, gained: g, mergedIndices } = slideRowLeft(src);
      const finalRow = dir === 'left' ? row : [...row].reverse();
      for (let c = 0; c < SIZE; c++) {
        if (next[r][c] !== finalRow[c]) moved = true;
        next[r][c] = finalRow[c];
      }
      gained += g;
      mergedIndices.forEach((idx) => {
        mergedCells.push([r, dir === 'left' ? idx : SIZE - 1 - idx]);
      });
    }
  } else {
    for (let c = 0; c < SIZE; c++) {
      const col = [];
      for (let r = 0; r < SIZE; r++) col.push(next[r][c]);
      const src = dir === 'up' ? col : [...col].reverse();
      const { row, gained: g, mergedIndices } = slideRowLeft(src);
      const finalCol = dir === 'up' ? row : [...row].reverse();
      for (let r = 0; r < SIZE; r++) {
        if (next[r][c] !== finalCol[r]) moved = true;
        next[r][c] = finalCol[r];
      }
      gained += g;
      mergedIndices.forEach((idx) => {
        mergedCells.push([dir === 'up' ? idx : SIZE - 1 - idx, c]);
      });
    }
  }

  return { board: next, moved, gained, mergedCells };
}

export class Game2048 {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'game2048';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;

    this.lastSpawn = null;
    this.lastMerged = [];
    this.pointerStart = null;

    this._onKeyDown = this._onKeyDown.bind(this);
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.board) && saved.board.length === SIZE && !saved.gameOver) {
      this.state = {
        board: saved.board,
        score: saved.score || 0,
        moveCount: saved.moveCount || 0,
        undoLeft: typeof saved.undoLeft === 'number' ? saved.undoLeft : 5,
        nextUndoMilestone: saved.nextUndoMilestone || 10,
        history: Array.isArray(saved.history) ? saved.history : [],
        reached2048: !!saved.reached2048,
        gameOver: false,
      };
    } else {
      this.newGame(false);
    }

    this.buildDOM();
    this.render();
    window.addEventListener('keydown', this._onKeyDown);
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
  }

  newGame(renderNow = true) {
    this.state = {
      board: emptyBoard(),
      score: 0,
      moveCount: 0,
      undoLeft: 5,
      nextUndoMilestone: 10,
      history: [],
      reached2048: false,
      gameOver: false,
    };
    this.lastMerged = [];
    this.spawnTile();
    this.spawnTile();
    this.save();
    if (renderNow) {
      this.render();
      if (this.hintDirEl) this.hintDirEl.textContent = '';
    }
  }

  save() {
    Storage.setHighScore(this.id, this.state.score);
    Storage.saveGameState(this.id, {
      ...this.state,
      history: this.state.history.slice(-30),
    });
  }

  spawnTile() {
    const empty = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (this.state.board[r][c] === 0) empty.push([r, c]);
      }
    }
    if (empty.length === 0) return null;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    this.state.board[r][c] = Math.random() < 0.9 ? 2 : 4;
    this.lastSpawn = [r, c];
    return [r, c];
  }

  hasMovesAvailable(board = this.state.board) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const v = board[r][c];
        if (v === 0) return true;
        if (r + 1 < SIZE && board[r + 1][c] === v) return true;
        if (c + 1 < SIZE && board[r][c + 1] === v) return true;
      }
    }
    return false;
  }

  move(dir) {
    if (this.state.gameOver) return false;
    const { board, moved, gained, mergedCells } = applyMoveToBoard(this.state.board, dir);
    if (!moved) return false;

    this.state.history.push({
      board: cloneBoard(this.state.board),
      score: this.state.score,
      moveCount: this.state.moveCount,
    });
    if (this.state.history.length > 35) this.state.history.shift();

    this.state.board = board;
    this.state.score += gained;
    this.state.moveCount += 1;
    this.lastMerged = mergedCells;
    if (this.hintDirEl) this.hintDirEl.textContent = '';

    if (gained > 0) {
      this.ui.sound?.merge(gained);
    } else {
      this.ui.sound?.tap();
    }

    this.spawnTile();

    // Every 10 valid moves grants +1 undo charge
    if (this.state.moveCount >= this.state.nextUndoMilestone) {
      this.state.undoLeft += 1;
      this.state.nextUndoMilestone += 10;
      this.ui.showToast('+1 Geri Alma Hakkı Kazandın!');
    }

    // Check 2048 milestone
    if (!this.state.reached2048 && this.state.board.some((row) => row.includes(2048))) {
      this.state.reached2048 = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: 'Tebrikler! 2048!',
        subtitle: `Skorun: ${this.state.score} • İstersen daha yüksek skor için devam edebilirsin.`,
        isWin: true,
        gameId: this.id,
        primaryLabel: 'Devam Et',
        onPrimary: () => {},
        secondaryLabel: 'Yeni Oyun',
        onSecondary: () => this.newGame(true),
      });
      return true;
    }

    // Check Game Over
    if (!this.hasMovesAvailable()) {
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
    this.state.board = prev.board;
    this.state.score = prev.score;
    this.state.moveCount = prev.moveCount;
    this.state.undoLeft -= 1;
    this.state.gameOver = false;
    this.lastSpawn = null;
    this.lastMerged = [];
    this.save();
    this.render();
  }

  showHint() {
    const dirs = [
      { dir: 'up', label: 'Yukarı ↑' },
      { dir: 'right', label: 'Sağa →' },
      { dir: 'down', label: 'Aşağı ↓' },
      { dir: 'left', label: 'Sola ←' },
    ];
    let bestDir = null;
    let bestScore = -Infinity;

    for (const d of dirs) {
      const res = applyMoveToBoard(this.state.board, d.dir);
      if (!res.moved) continue;
      let empty = 0;
      let maxVal = 0;
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const v = res.board[r][c];
          if (v === 0) empty++;
          if (v > maxVal) maxVal = v;
        }
      }
      const cornerBonus =
        res.board[0][0] === maxVal ||
        res.board[0][3] === maxVal ||
        res.board[3][0] === maxVal ||
        res.board[3][3] === maxVal
          ? 25
          : 0;
      const evalScore = res.gained + empty * 14 + cornerBonus;
      if (evalScore > bestScore) {
        bestScore = evalScore;
        bestDir = d;
      }
    }

    if (bestDir) {
      this.hintDirEl.textContent = `Önerilen Hamle: ${bestDir.label}`;
      this.ui.showToast(`İpucu: ${bestDir.label}`);
    } else {
      this.ui.showToast('Uygun hamle yok');
    }
  }

  _onKeyDown(e) {
    const map = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      w: 'up',
      s: 'down',
      a: 'left',
      d: 'right',
      W: 'up',
      S: 'down',
      A: 'left',
      D: 'right',
    };
    if (map[e.key]) {
      e.preventDefault();
      this.move(map[e.key]);
    }
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill">
        <span class="hud-label">SKOR</span>
        <span class="hud-value" id="g2048-score">0</span>
      </div>
      <div class="hud-pill">
        <span class="hud-label">HAMLE</span>
        <span class="hud-value" id="g2048-moves">0</span>
      </div>
      <div class="hud-pill">
        <span class="hud-label">YÜKSEK SKOR</span>
        <span class="hud-value" id="g2048-best">0</span>
      </div>
    `;

    this.stageEl.innerHTML = `
      <div class="g2048-wrap">
        <div class="g2048-hint-dir" id="g2048-hint-dir"></div>
        <div class="g2048-board" id="g2048-board"></div>
      </div>
    `;

    this.boardEl = this.stageEl.querySelector('#g2048-board');
    this.hintDirEl = this.stageEl.querySelector('#g2048-hint-dir');

    this.cellEls = [];
    for (let r = 0; r < SIZE; r++) {
      this.cellEls[r] = [];
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'g2048-cell';
        this.boardEl.appendChild(cell);
        this.cellEls[r][c] = cell;
      }
    }

    // Touch / Pointer swipe support on board
    this.boardEl.addEventListener('pointerdown', (e) => {
      this.pointerStart = { x: e.clientX, y: e.clientY };
    });

    this.boardEl.addEventListener('pointerup', (e) => {
      if (!this.pointerStart) return;
      const dx = e.clientX - this.pointerStart.x;
      const dy = e.clientY - this.pointerStart.y;
      this.pointerStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        this.move(dx > 0 ? 'right' : 'left');
      } else {
        this.move(dy > 0 ? 'down' : 'up');
      }
    });

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="g2048-restart" type="button" title="Yeniden Başla" aria-label="Yeniden Başla">
        ${this.ui.toolbarIcons.restart}
      </button>
      <button class="tool-btn" id="g2048-hint" type="button" title="İpucu" aria-label="İpucu">
        ${this.ui.toolbarIcons.hint}
      </button>
      <button class="tool-btn" id="g2048-undo" type="button" title="Geri Al" aria-label="Geri Al">
        ${this.ui.toolbarIcons.undo}
        <span class="tool-badge" id="g2048-undo-badge">5</span>
        <span class="tool-sub" id="g2048-undo-sub">+1: 10</span>
      </button>
    `;

    this.toolbarEl.querySelector('#g2048-restart').addEventListener('click', () => {
      this.newGame(true);
      this.ui.showToast('Yeni 2048 oyunu başladı');
    });
    this.toolbarEl.querySelector('#g2048-hint').addEventListener('click', () => this.showHint());
    this.toolbarEl.querySelector('#g2048-undo').addEventListener('click', () => this.undo());
  }

  render() {
    this.hudEl.querySelector('#g2048-score').textContent = this.state.score;
    this.hudEl.querySelector('#g2048-moves').textContent = this.state.moveCount;
    this.hudEl.querySelector('#g2048-best').textContent = Math.max(
      this.state.score,
      Storage.getHighScore(this.id)
    );

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const val = this.state.board[r][c];
        const cell = this.cellEls[r][c];
        cell.className = 'g2048-cell';
        if (val > 0) {
          cell.textContent = val;
          if (val <= 2048) cell.setAttribute('data-val', String(val));
          else {
            cell.removeAttribute('data-val');
            cell.classList.add('super');
          }
          if (this.lastSpawn && this.lastSpawn[0] === r && this.lastSpawn[1] === c) {
            cell.classList.add('tile-new');
          }
          if (this.lastMerged.some(([mr, mc]) => mr === r && mc === c)) {
            cell.classList.add('tile-merged');
          }
        } else {
          cell.textContent = '';
          cell.removeAttribute('data-val');
        }
      }
    }

    const undoBtn = this.toolbarEl.querySelector('#g2048-undo');
    const undoBadge = this.toolbarEl.querySelector('#g2048-undo-badge');
    const undoSub = this.toolbarEl.querySelector('#g2048-undo-sub');
    undoBadge.textContent = this.state.undoLeft;
    const movesToNext = Math.max(1, this.state.nextUndoMilestone - this.state.moveCount);
    undoSub.textContent = `+1: ${movesToNext}`;
    undoBtn.disabled = this.state.undoLeft <= 0 || this.state.history.length === 0;
  }
}
