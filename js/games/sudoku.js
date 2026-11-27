import { Storage, DIFFICULTY_LABELS } from '../storage.js';

const SUD_CLUES = {
  beginner: 48,
  easy: 40,
  medium: 34,
  hard: 28,
  extreme: 23,
};

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function isValidPlacement(grid, r, c, num) {
  for (let i = 0; i < 9; i++) {
    if (grid[r][i] === num || grid[i][c] === num) return false;
  }
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      if (grid[br + dr][bc + dc] === num) return false;
    }
  }
  return true;
}

function generateFullSolution() {
  const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
  function fill(pos) {
    if (pos === 81) return true;
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const n of nums) {
      if (isValidPlacement(grid, r, c, n)) {
        grid[r][c] = n;
        if (fill(pos + 1)) return true;
        grid[r][c] = 0;
      }
    }
    return false;
  }
  fill(0);
  return grid;
}

function countSolutions(board, limit = 2) {
  let count = 0;
  let steps = 0;
  const maxSteps = 2500;

  function solve() {
    if (count >= limit || ++steps > maxSteps) return;
    // MRV heuristic: pick empty cell with fewest candidates
    let bestR = -1;
    let bestC = -1;
    let bestCands = null;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) continue;
        const cands = [];
        for (let n = 1; n <= 9; n++) {
          if (isValidPlacement(board, r, c, n)) cands.push(n);
        }
        if (cands.length === 0) return;
        if (!bestCands || cands.length < bestCands.length) {
          bestR = r;
          bestC = c;
          bestCands = cands;
          if (cands.length === 1) break;
        }
      }
      if (bestCands && bestCands.length === 1) break;
    }

    if (bestR === -1) {
      count++;
      return;
    }

    for (const n of bestCands) {
      board[bestR][bestC] = n;
      solve();
      board[bestR][bestC] = 0;
      if (count >= limit || steps > maxSteps) return;
    }
  }

  solve();
  return count;
}

function generatePuzzle(difficulty) {
  const solution = generateFullSolution();
  const puzzle = solution.map((row) => [...row]);
  const targetClues = SUD_CLUES[difficulty] || 36;
  const positions = shuffle(Array.from({ length: 81 }, (_, i) => i));
  let clues = 81;

  for (const pos of positions) {
    if (clues <= targetClues) break;
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;

    const copy = puzzle.map((row) => [...row]);
    if (countSolutions(copy, 2) === 1) {
      clues--;
    } else {
      puzzle[r][c] = backup;
    }
  }

  return { puzzle, solution };
}

export class SudokuGame {
  constructor({ hudEl, stageEl, toolbarEl, ui, gameDef, initialDifficulty }) {
    this.id = 'sudoku';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.gameDef = gameDef;
    this.initialDifficulty = initialDifficulty;
    this.selected = null; // [r, c]
    this.noteMode = false;
    this.timerInterval = null;
    this._onKeyDown = this._onKeyDown.bind(this);
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (
      !this.initialDifficulty &&
      saved &&
      saved.difficulty &&
      Array.isArray(saved.board) &&
      !saved.won
    ) {
      this.state = saved;
    } else {
      this.startNew(this.initialDifficulty || 'easy', false);
    }

    this.buildDOM();
    this.render();
    this._startTimer();
    window.addEventListener('keydown', this._onKeyDown);
  }

  destroy() {
    clearInterval(this.timerInterval);
    window.removeEventListener('keydown', this._onKeyDown);
  }

  startNew(difficulty, renderNow = true) {
    const { puzzle, solution } = generatePuzzle(difficulty);
    this.state = {
      difficulty,
      given: puzzle.map((row) => row.map((v) => v !== 0)),
      board: puzzle.map((row) => [...row]),
      solution,
      notes: Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => [])),
      mistakes: 0,
      elapsed: 0,
      history: [],
      won: false,
    };
    this.selected = null;
    this.noteMode = false;
    this.save();
    if (renderNow) {
      this.buildDOM();
      this.render();
    }
  }

  save() {
    Storage.saveGameState(this.id, {
      ...this.state,
      history: this.state.history.slice(-40),
    });
  }

  _startTimer() {
    clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      if (!this.state.won) {
        this.state.elapsed += 1;
        const el = this.hudEl.querySelector('#sud-time');
        if (el) el.textContent = this._fmtTime(this.state.elapsed);
      }
    }, 1000);
  }

  _fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  _pushHistory() {
    this.state.history.push({
      board: this.state.board.map((r) => [...r]),
      notes: this.state.notes.map((r) => r.map((c) => [...c])),
    });
    if (this.state.history.length > 50) this.state.history.shift();
  }

  inputNumber(num) {
    if (this.state.won || !this.selected) return;
    const [r, c] = this.selected;
    if (this.state.given[r][c]) return;

    this._pushHistory();

    if (num === 0) {
      this.state.board[r][c] = 0;
      this.state.notes[r][c] = [];
      this.save();
      this.render();
      return;
    }

    if (this.noteMode) {
      if (this.state.board[r][c] !== 0) return;
      const list = this.state.notes[r][c];
      const idx = list.indexOf(num);
      if (idx >= 0) list.splice(idx, 1);
      else {
        list.push(num);
        list.sort((a, b) => a - b);
      }
    } else {
      this.state.board[r][c] = num;
      this.state.notes[r][c] = [];
      if (num !== this.state.solution[r][c]) {
        this.state.mistakes += 1;
        this.ui.sound?.error();
      } else {
        this.ui.sound?.place();
        // Auto-clear peer notes
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        for (let i = 0; i < 9; i++) {
          this.state.notes[r][i] = this.state.notes[r][i].filter((n) => n !== num);
          this.state.notes[i][c] = this.state.notes[i][c].filter((n) => n !== num);
        }
        for (let dr = 0; dr < 3; dr++) {
          for (let dc = 0; dc < 3; dc++) {
            this.state.notes[br + dr][bc + dc] = this.state.notes[br + dr][bc + dc].filter(
              (n) => n !== num
            );
          }
        }
      }
    }

    this._checkWin();
    this.save();
    this.render();
  }

  _checkWin() {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (this.state.board[r][c] !== this.state.solution[r][c]) return;
      }
    }
    this.state.won = true;
    const best = Storage.setBestTime(this.id, this.state.difficulty, this.state.elapsed);
    this.save();
    this.ui.showResultModal({
      title: 'Tebrikler! Sudoku Çözüldü!',
      subtitle: `${DIFFICULTY_LABELS[this.state.difficulty]} • Süre: ${this._fmtTime(this.state.elapsed)} • Hata: ${this.state.mistakes}${best ? ` • En İyi: ${best}s` : ''}`,
      isWin: true,
      gameId: this.id,
      primaryLabel: 'Yeni Oyun',
      onPrimary: () => this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true)),
    });
  }

  undo() {
    if (this.state.history.length === 0) {
      this.ui.showToast('Geri alınacak hamle yok');
      return;
    }
    const prev = this.state.history.pop();
    this.state.board = prev.board;
    this.state.notes = prev.notes;
    this.state.won = false;
    this.save();
    this.render();
  }

  showHint() {
    if (this.state.won) return;
    let target = null;
    if (this.selected) {
      const [sr, sc] = this.selected;
      if (!this.state.given[sr][sc] && this.state.board[sr][sc] !== this.state.solution[sr][sc]) {
        target = [sr, sc];
      }
    }
    if (!target) {
      const empties = [];
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (this.state.board[r][c] !== this.state.solution[r][c]) empties.push([r, c]);
        }
      }
      if (empties.length === 0) return;
      target = empties[Math.floor(Math.random() * empties.length)];
    }

    const [r, c] = target;
    this._pushHistory();
    this.selected = [r, c];
    this.state.board[r][c] = this.state.solution[r][c];
    this.state.notes[r][c] = [];
    this.ui.showToast(`İpucu: (${r + 1}, ${c + 1}) → ${this.state.solution[r][c]}`);
    this._checkWin();
    this.save();
    this.render();
  }

  _onKeyDown(e) {
    if (e.key >= '1' && e.key <= '9') {
      this.inputNumber(Number(e.key));
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      this.inputNumber(0);
    } else if (e.key === 'n' || e.key === 'N') {
      this.noteMode = !this.noteMode;
      this.render();
    }
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill">
        <span class="hud-label">HATA</span>
        <span class="hud-value" id="sud-mistakes">0</span>
      </div>
      <button class="hud-tag" id="sud-diff-btn" type="button">${DIFFICULTY_LABELS[this.state.difficulty]} ▾</button>
      <div class="hud-pill">
        <span class="hud-label">SÜRE</span>
        <span class="hud-value" id="sud-time">${this._fmtTime(this.state.elapsed)}</span>
      </div>
    `;

    this.hudEl.querySelector('#sud-diff-btn').addEventListener('click', () => {
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true));
    });

    this.stageEl.innerHTML = `
      <div class="sud-wrap">
        <div class="sud-board" id="sud-board"></div>
        <div class="sud-pad" id="sud-pad"></div>
      </div>
    `;

    this.boardEl = this.stageEl.querySelector('#sud-board');
    this.padEl = this.stageEl.querySelector('#sud-pad');

    this.cellEls = [];
    for (let r = 0; r < 9; r++) {
      this.cellEls[r] = [];
      for (let c = 0; c < 9; c++) {
        const cell = document.createElement('div');
        cell.className = 'sud-cell';
        if (c === 2 || c === 5) cell.classList.add('box-right');
        if (r === 2 || r === 5) cell.classList.add('box-bottom');
        cell.addEventListener('click', () => {
          this.selected = [r, c];
          this.render();
        });
        this.boardEl.appendChild(cell);
        this.cellEls[r][c] = cell;
      }
    }

    // 1-9 + X pad matching screenshot
    this.padKeys = [];
    for (let n = 1; n <= 9; n++) {
      const btn = document.createElement('button');
      btn.className = 'sud-key';
      btn.type = 'button';
      btn.dataset.num = n;
      btn.innerHTML = `<span class="sud-key-num">${n}</span><span class="sud-key-rem">9</span>`;
      btn.addEventListener('click', () => this.inputNumber(n));
      this.padEl.appendChild(btn);
      this.padKeys[n] = btn;
    }

    const eraseBtn = document.createElement('button');
    eraseBtn.className = 'sud-key';
    eraseBtn.type = 'button';
    eraseBtn.setAttribute('aria-label', 'Sil');
    eraseBtn.innerHTML = `<span class="sud-key-num">✕</span>`;
    eraseBtn.addEventListener('click', () => this.inputNumber(0));
    this.padEl.appendChild(eraseBtn);

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="sud-restart" type="button" title="Yeni Oyun" aria-label="Yeni Oyun">
        ${this.ui.toolbarIcons.restart}
      </button>
      <button class="tool-btn" id="sud-hint" type="button" title="İpucu" aria-label="İpucu">
        ${this.ui.toolbarIcons.hint}
      </button>
      <button class="tool-btn" id="sud-notes" type="button" title="Not Modu" aria-label="Not Modu">
        ${this.ui.toolbarIcons.pencil}
      </button>
      <button class="tool-btn" id="sud-undo" type="button" title="Geri Al" aria-label="Geri Al">
        ${this.ui.toolbarIcons.undo}
      </button>
    `;

    this.toolbarEl.querySelector('#sud-restart').addEventListener('click', () => {
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true));
    });
    this.toolbarEl.querySelector('#sud-hint').addEventListener('click', () => this.showHint());
    this.toolbarEl.querySelector('#sud-notes').addEventListener('click', () => {
      this.noteMode = !this.noteMode;
      this.render();
      this.ui.showToast(this.noteMode ? 'Not Modu Açık' : 'Not Modu Kapalı', 1200);
    });
    this.toolbarEl.querySelector('#sud-undo').addEventListener('click', () => this.undo());
  }

  render() {
    this.hudEl.querySelector('#sud-mistakes').textContent = this.state.mistakes;
    this.toolbarEl.querySelector('#sud-notes').classList.toggle('active', this.noteMode);
    this.toolbarEl.querySelector('#sud-undo').disabled = this.state.history.length === 0;

    const selR = this.selected ? this.selected[0] : -1;
    const selC = this.selected ? this.selected[1] : -1;
    const selVal = this.selected ? this.state.board[selR][selC] : 0;
    const selBoxR = Math.floor(selR / 3);
    const selBoxC = Math.floor(selC / 3);

    const counts = Array(10).fill(0);

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = this.state.board[r][c];
        if (val > 0) counts[val]++;

        const cell = this.cellEls[r][c];
        cell.className = 'sud-cell';
        if (c === 2 || c === 5) cell.classList.add('box-right');
        if (r === 2 || r === 5) cell.classList.add('box-bottom');

        const isGiven = this.state.given[r][c];
        if (isGiven) cell.classList.add('given');
        else if (val > 0) cell.classList.add('user-val');

        if (selR !== -1) {
          if (r === selR && c === selC) {
            cell.classList.add('selected');
          } else if (
            r === selR ||
            c === selC ||
            (Math.floor(r / 3) === selBoxR && Math.floor(c / 3) === selBoxC)
          ) {
            cell.classList.add('peer');
          }
          if (selVal > 0 && val === selVal && !(r === selR && c === selC)) {
            cell.classList.add('same-num');
          }
        }

        if (!isGiven && val > 0 && val !== this.state.solution[r][c]) {
          cell.classList.add('error');
        }

        if (val > 0) {
          cell.innerHTML = `<div class="sud-circle">${val}</div>`;
        } else if (this.state.notes[r][c].length > 0) {
          const notesHtml = [1, 2, 3, 4, 5, 6, 7, 8, 9]
            .map((n) => `<span>${this.state.notes[r][c].includes(n) ? n : ''}</span>`)
            .join('');
          cell.innerHTML = `<div class="sud-notes">${notesHtml}</div>`;
        } else {
          cell.innerHTML = `<div class="sud-circle"></div>`;
        }
      }
    }

    // Update remaining counts on 1-9 pad
    for (let n = 1; n <= 9; n++) {
      const rem = Math.max(0, 9 - counts[n]);
      const btn = this.padKeys[n];
      btn.querySelector('.sud-key-rem').textContent = rem;
      btn.classList.toggle('completed', rem === 0);
    }
  }
}
