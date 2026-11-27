import { Storage, DIFFICULTY_LABELS } from '../storage.js';

const CH_GLYPHS = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};
const CH_VALS = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };
const CH_DEPTH = { beginner: 1, easy: 1, medium: 2, hard: 2, extreme: 3 };

function chInitialBoard() {
  return [
    ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
    ['bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP'],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ['wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP'],
    ['wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR'],
  ];
}

function chClone(b) {
  return b.map((r) => [...r]);
}

function chPseudoMoves(board, r, c) {
  const p = board[r][c];
  if (!p) return [];
  const side = p[0], type = p[1];
  const opp = side === 'w' ? 'b' : 'w';
  const moves = [];
  const inB = (rr, cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8;

  if (type === 'P') {
    const dir = side === 'w' ? -1 : 1;
    const startR = side === 'w' ? 6 : 1;
    if (inB(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c]);
      if (r === startR && !board[r + 2 * dir][c]) moves.push([r + 2 * dir, c]);
    }
    for (const dc of [-1, 1]) {
      if (inB(r + dir, c + dc) && board[r + dir][c + dc]?.[0] === opp) {
        moves.push([r + dir, c + dc]);
      }
    }
  } else if (type === 'N') {
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
      const nr = r + dr, nc = c + dc;
      if (inB(nr, nc) && board[nr][nc]?.[0] !== side) moves.push([nr, nc]);
    }
  } else if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (inB(nr, nc) && board[nr][nc]?.[0] !== side) moves.push([nr, nc]);
      }
    }
  } else {
    const dirs = [];
    if (type === 'R' || type === 'Q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
    if (type === 'B' || type === 'Q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc;
      while (inB(nr, nc)) {
        if (!board[nr][nc]) moves.push([nr, nc]);
        else {
          if (board[nr][nc][0] === opp) moves.push([nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }
  return moves;
}

function chApply(board, fr, fc, tr, tc) {
  const next = chClone(board);
  let piece = next[fr][fc];
  next[fr][fc] = null;
  if (piece === 'wP' && tr === 0) piece = 'wQ';
  if (piece === 'bP' && tr === 7) piece = 'bQ';
  next[tr][tc] = piece;
  return next;
}

function chInCheck(board, side) {
  let kr = -1, kc = -1;
  const opp = side === 'w' ? 'b' : 'w';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === side + 'K') { kr = r; kc = c; }
    }
  }
  if (kr === -1) return true;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.[0] === opp) {
        const ms = chPseudoMoves(board, r, c);
        if (ms.some(([mr, mc]) => mr === kr && mc === kc)) return true;
      }
    }
  }
  return false;
}

function chLegalMoves(board, side) {
  const res = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.[0] !== side) continue;
      for (const [tr, tc] of chPseudoMoves(board, r, c)) {
        const next = chApply(board, r, c, tr, tc);
        if (!chInCheck(next, side)) res.push({ fr: r, fc: c, tr, tc });
      }
    }
  }
  return res;
}

function chEvaluate(board) {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const centerBonus = (3.5 - Math.abs(c - 3.5)) * 8 + (3.5 - Math.abs(r - 3.5)) * 6;
      const val = CH_VALS[p[1]] + centerBonus;
      score += p[0] === 'b' ? val : -val;
    }
  }
  return score;
}

function chMinimax(board, depth, alpha, beta, maximizing) {
  const side = maximizing ? 'b' : 'w';
  const moves = chLegalMoves(board, side);
  if (depth === 0 || moves.length === 0) {
    if (moves.length === 0) {
      if (chInCheck(board, side)) return maximizing ? -99999 : 99999;
      return 0;
    }
    return chEvaluate(board);
  }
  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const val = chMinimax(chApply(board, m.fr, m.fc, m.tr, m.tc), depth - 1, alpha, beta, false);
      best = Math.max(best, val);
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const val = chMinimax(chApply(board, m.fr, m.fc, m.tr, m.tc), depth - 1, alpha, beta, true);
      best = Math.min(best, val);
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return best;
  }
}

export class ChessGame {
  constructor({ hudEl, stageEl, toolbarEl, ui, gameDef, initialDifficulty }) {
    this.id = 'chess';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.gameDef = gameDef;
    this.initialDifficulty = initialDifficulty;
    this.selected = null;
    this.validTargets = [];
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (!this.initialDifficulty && saved && Array.isArray(saved.board) && !saved.gameOver && !saved.won) {
      this.state = saved;
    } else {
      this.startNew(this.initialDifficulty || 'easy', false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() { this.destroyed = true; }

  startNew(difficulty, renderNow = true) {
    this.state = {
      difficulty,
      mode: this.state?.mode || 'ai', // 'ai' | 'pvp'
      board: chInitialBoard(),
      turn: 'w',
      lastMove: null,
      moves: 0,
      history: [],
      gameOver: false,
      won: false,
    };
    this.selected = null;
    this.validTargets = [];
    this.save();
    if (renderNow) {
      this.buildDOM();
      this.render();
    }
  }

  save() {
    Storage.saveGameState(this.id, { ...this.state, history: this.state.history.slice(-20) });
  }

  tapCell(r, c) {
    if (this.state.gameOver || this.state.won) return;
    if (this.state.mode !== 'pvp' && this.state.turn !== 'w') return;

    const activeSide = this.state.turn;
    const nextSide = activeSide === 'w' ? 'b' : 'w';

    const match = this.validTargets.find((m) => m.tr === r && m.tc === c);
    if (match) {
      this.state.history.push({ board: chClone(this.state.board), turn: activeSide });
      this.state.board = chApply(this.state.board, match.fr, match.fc, match.tr, match.tc);
      this.state.lastMove = match;
      this.state.moves += 1;
      this.selected = null;
      this.validTargets = [];
      this.ui.sound?.place();

      if (this._checkEnd(nextSide)) return;
      this.state.turn = nextSide;
      this.save();
      this.render();

      if (this.state.mode !== 'pvp' && nextSide === 'b') {
        setTimeout(() => this._aiMove(), 240);
      }
      return;
    }

    if (this.state.board[r][c]?.[0] === activeSide) {
      this.selected = [r, c];
      this.validTargets = chLegalMoves(this.state.board, activeSide).filter((m) => m.fr === r && m.fc === c);
      this.ui.sound?.tap();
      this.render();
    } else {
      this.selected = null;
      this.validTargets = [];
      this.render();
    }
  }

  _aiMove() {
    if (this.destroyed || this.state.gameOver || this.state.won) return;
    const moves = chLegalMoves(this.state.board, 'b');
    if (!moves.length) {
      this._checkEnd('b');
      return;
    }

    let chosen = moves[0];
    if (this.state.difficulty === 'beginner' && Math.random() < 0.55) {
      chosen = moves[Math.floor(Math.random() * moves.length)];
    } else {
      const depth = CH_DEPTH[this.state.difficulty] || 2;
      let bestScore = -Infinity;
      for (const m of moves) {
        const val =
          chMinimax(chApply(this.state.board, m.fr, m.fc, m.tr, m.tc), depth - 1, -Infinity, Infinity, false) +
          (Math.random() - 0.5) * 6;
        if (val > bestScore) {
          bestScore = val;
          chosen = m;
        }
      }
    }

    this.state.board = chApply(this.state.board, chosen.fr, chosen.fc, chosen.tr, chosen.tc);
    this.state.lastMove = chosen;
    this.state.turn = 'w';
    this.ui.sound?.place();
    if (!this._checkEnd('w')) {
      this.save();
      this.render();
    }
  }

  _checkEnd(nextSide) {
    const moves = chLegalMoves(this.state.board, nextSide);
    if (moves.length > 0) return false;
    const inChk = chInCheck(this.state.board, nextSide);
    if (inChk && nextSide === 'b') {
      this.state.won = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: 'Şah Mat! Kazandın!',
        subtitle: `${DIFFICULTY_LABELS[this.state.difficulty]} • Hamle: ${this.state.moves}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: 'Yeni Oyun',
        onPrimary: () => this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true)),
      });
    } else if (inChk && nextSide === 'w') {
      this.state.gameOver = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: 'Şah Mat! Kaybettin',
        subtitle: `${DIFFICULTY_LABELS[this.state.difficulty]} • Tekrar dene!`,
        primaryLabel: 'Tekrar Oyna',
        onPrimary: () => this.startNew(this.state.difficulty, true),
      });
    } else {
      this.state.gameOver = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: 'Pat — Berabere!',
        subtitle: 'Yapılacak geçerli hamle kalmadı.',
        primaryLabel: 'Yeni Oyun',
        onPrimary: () => this.startNew(this.state.difficulty, true),
      });
    }
    return true;
  }

  undo() {
    if (!this.state.history.length) return;
    const prev = this.state.history.pop();
    this.state.board = prev.board || prev;
    this.state.turn = prev.turn || 'w';
    this.selected = null;
    this.validTargets = [];
    this.save();
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SIRA</span><span class="hud-value" id="ch-turn">Beyaz</span></div>
      <button class="hud-tag" id="ch-mode" type="button">${this.state.mode === 'pvp' ? '2 Kişilik' : 'vs AI'} ⇄</button>
      <button class="hud-tag" id="ch-diff" type="button">${DIFFICULTY_LABELS[this.state.difficulty]} ▾</button>
    `;
    this.hudEl.querySelector('#ch-mode').addEventListener('click', () => {
      this.state.mode = this.state.mode === 'pvp' ? 'ai' : 'pvp';
      this.startNew(this.state.difficulty, true);
      this.ui.showToast(this.state.mode === 'pvp' ? '2 Kişilik Mod Açıldı' : 'Yapay Zekaya Karşı Mod');
    });
    this.hudEl.querySelector('#ch-diff').addEventListener('click', () =>
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true))
    );
    this.stageEl.innerHTML = `<div class="ch-board" id="ch-board"></div>`;
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="ch-restart" type="button" title="Yeni Oyun">${this.ui.toolbarIcons.restart}</button>
      <button class="tool-btn" id="ch-undo" type="button" title="Geri Al">${this.ui.toolbarIcons.undo}</button>
    `;
    this.toolbarEl.querySelector('#ch-restart').addEventListener('click', () =>
      this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true))
    );
    this.toolbarEl.querySelector('#ch-undo').addEventListener('click', () => this.undo());
  }

  render() {
    const inChk = chInCheck(this.state.board, this.state.turn);
    this.hudEl.querySelector('#ch-turn').textContent =
      (this.state.turn === 'w' ? 'Beyaz' : 'Siyah') + (inChk ? ' (ŞAH!)' : '');
    this.toolbarEl.querySelector('#ch-undo').disabled = this.state.history.length === 0;

    const boardEl = this.stageEl.querySelector('#ch-board');
    boardEl.innerHTML = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        const isDark = (r + c) % 2 === 1;
        cell.className = 'ch-cell ' + (isDark ? 'dark' : 'light');
        if (this.selected && this.selected[0] === r && this.selected[1] === c) cell.classList.add('selected');
        if (
          this.state.lastMove &&
          ((this.state.lastMove.fr === r && this.state.lastMove.fc === c) ||
            (this.state.lastMove.tr === r && this.state.lastMove.tc === c))
        ) {
          cell.classList.add('last-move');
        }
        const isTarget = this.validTargets.some((m) => m.tr === r && m.tc === c);
        if (isTarget) cell.classList.add(this.state.board[r][c] ? 'capture' : 'valid');

        const piece = this.state.board[r][c];
        if (piece) {
          cell.innerHTML = `<span class="ch-piece ch-${piece[0]}">${CH_GLYPHS[piece]}</span>`;
        }
        cell.addEventListener('click', () => this.tapCell(r, c));
        boardEl.appendChild(cell);
      }
    }
  }
}
