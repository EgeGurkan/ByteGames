import { Storage } from '../storage.js';

const TTT_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function tttWinner(b) {
  for (const line of TTT_LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { win: b[a], line };
  }
  if (b.every((v) => v !== null)) return { win: 'draw', line: [] };
  return null;
}

function tttMinimax(b, isMax) {
  const res = tttWinner(b);
  if (res) return res.win === 'O' ? 10 : res.win === 'X' ? -10 : 0;
  let best = isMax ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = isMax ? 'O' : 'X';
    const score = tttMinimax(b, !isMax);
    b[i] = null;
    best = isMax ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

export class TicTacToeGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'tictactoe';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
  }

  init() {
    this.state = {
      mode: 'ai', // ai | pvp
      board: Array(9).fill(null),
      turn: 'X',
      scores: { X: 0, O: 0 },
      result: null,
    };
    this.buildDOM();
    this.render();
  }

  destroy() { this.destroyed = true; }

  resetRound() {
    this.state.board = Array(9).fill(null);
    this.state.turn = 'X';
    this.state.result = null;
    this.render();
  }

  tap(idx) {
    if (this.state.board[idx] || this.state.result) return;
    this.state.board[idx] = this.state.turn;
    this.ui.sound?.place();

    const res = tttWinner(this.state.board);
    if (res) {
      this._finish(res);
      return;
    }

    this.state.turn = this.state.turn === 'X' ? 'O' : 'X';
    this.render();

    if (this.state.mode === 'ai' && this.state.turn === 'O') {
      setTimeout(() => this._aiTurn(), 240);
    }
  }

  _aiTurn() {
    if (this.destroyed || this.state.result) return;
    let bestScore = -Infinity;
    let move = -1;
    for (let i = 0; i < 9; i++) {
      if (this.state.board[i]) continue;
      this.state.board[i] = 'O';
      const s = tttMinimax(this.state.board, false);
      this.state.board[i] = null;
      if (s > bestScore) { bestScore = s; move = i; }
    }
    if (move >= 0) this.tap(move);
  }

  _finish(res) {
    this.state.result = res;
    if (res.win === 'X') {
      this.state.scores.X++;
      Storage.recordWin(this.id);
      this.ui.sound?.win();
    } else if (res.win === 'O') {
      this.state.scores.O++;
      this.ui.sound?.lose();
    } else {
      this.ui.sound?.tap();
    }
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">X SKOR</span><span class="hud-value" id="ttt-x">0</span></div>
      <button class="hud-tag" id="ttt-mode" type="button">vs AI ⇄</button>
      <div class="hud-pill"><span class="hud-label">O SKOR</span><span class="hud-value" id="ttt-o">0</span></div>
    `;
    this.hudEl.querySelector('#ttt-mode').addEventListener('click', (e) => {
      this.state.mode = this.state.mode === 'ai' ? 'pvp' : 'ai';
      e.target.textContent = this.state.mode === 'pvp' ? '2 Kişilik ⇄' : 'vs AI ⇄';
      this.state.scores = { X: 0, O: 0 };
      this.resetRound();
    });
    this.stageEl.innerHTML = `
      <div class="ttt-wrap">
        <div class="bj-msg" id="ttt-msg"></div>
        <div class="ttt-board" id="ttt-board"></div>
      </div>
    `;
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="ttt-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#ttt-restart').addEventListener('click', () => this.resetRound());
  }

  render() {
    this.hudEl.querySelector('#ttt-x').textContent = this.state.scores.X;
    this.hudEl.querySelector('#ttt-o').textContent = this.state.scores.O;
    const msg = this.stageEl.querySelector('#ttt-msg');
    if (this.state.result) {
      msg.textContent = this.state.result.win === 'draw' ? 'Berabere!' : `${this.state.result.win} Kazandı!`;
    } else {
      msg.textContent = `Sıra: ${this.state.turn}`;
    }

    const board = this.stageEl.querySelector('#ttt-board');
    board.innerHTML = '';
    this.state.board.forEach((v, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ttt-cell' + (this.state.result?.line?.includes(idx) ? ' win-cell' : '');
      btn.textContent = v || '';
      if (v === 'X') btn.style.color = 'var(--accent)';
      if (v === 'O') btn.style.color = 'var(--danger)';
      btn.addEventListener('click', () => this.tap(idx));
      board.appendChild(btn);
    });
  }
}
