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

const CH_KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const CH_KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const CH_ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const CH_BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const chInB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

// A position carries everything the rules need beyond the board:
// castling rights ('KQkq' subset), en-passant target square and the halfmove clock (50-move rule).
function chPos(state) {
  return { board: state.board, castle: state.castle, ep: state.ep, half: state.half || 0 };
}

// Rights for old saves that predate castling support: grant them if king & rook are still home.
function chDeriveCastle(board) {
  let s = '';
  if (board[7][4] === 'wK' && board[7][7] === 'wR') s += 'K';
  if (board[7][4] === 'wK' && board[7][0] === 'wR') s += 'Q';
  if (board[0][4] === 'bK' && board[0][7] === 'bR') s += 'k';
  if (board[0][4] === 'bK' && board[0][0] === 'bR') s += 'q';
  return s;
}

// Is square (r,c) attacked by side `by`?
function chAttacked(board, r, c, by) {
  const pr = by === 'w' ? r + 1 : r - 1; // white pawns attack upward, so they sit one row below
  for (const dc of [-1, 1]) {
    if (chInB(pr, c + dc) && board[pr][c + dc] === by + 'P') return true;
  }
  for (const [dr, dc] of CH_KNIGHT) {
    const nr = r + dr, nc = c + dc;
    if (chInB(nr, nc) && board[nr][nc] === by + 'N') return true;
  }
  for (const [dr, dc] of CH_KING) {
    const nr = r + dr, nc = c + dc;
    if (chInB(nr, nc) && board[nr][nc] === by + 'K') return true;
  }
  const slide = (dirs, types) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc;
      while (chInB(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p[0] === by && types.includes(p[1])) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
    return false;
  };
  return slide(CH_ROOK_DIRS, 'RQ') || slide(CH_BISHOP_DIRS, 'BQ');
}

function chPseudoMoves(pos, r, c) {
  const board = pos.board;
  const p = board[r][c];
  if (!p) return [];
  const side = p[0], type = p[1];
  const opp = side === 'w' ? 'b' : 'w';
  const moves = [];
  const add = (tr, tc, extra = {}) => moves.push({ fr: r, fc: c, tr, tc, ...extra });

  if (type === 'P') {
    const dir = side === 'w' ? -1 : 1;
    const startR = side === 'w' ? 6 : 1;
    const lastR = side === 'w' ? 0 : 7;
    const pawnTo = (tr, tc) => {
      if (tr === lastR) for (const promo of ['Q', 'R', 'B', 'N']) add(tr, tc, { promo });
      else add(tr, tc);
    };
    if (chInB(r + dir, c) && !board[r + dir][c]) {
      pawnTo(r + dir, c);
      if (r === startR && !board[r + 2 * dir][c]) add(r + 2 * dir, c, { double: true });
    }
    for (const dc of [-1, 1]) {
      const tr = r + dir, tc = c + dc;
      if (!chInB(tr, tc)) continue;
      if (board[tr][tc]?.[0] === opp) pawnTo(tr, tc);
      else if (pos.ep && pos.ep[0] === tr && pos.ep[1] === tc) add(tr, tc, { ep: true });
    }
  } else if (type === 'N' || type === 'K') {
    for (const [dr, dc] of type === 'N' ? CH_KNIGHT : CH_KING) {
      const nr = r + dr, nc = c + dc;
      if (chInB(nr, nc) && board[nr][nc]?.[0] !== side) add(nr, nc);
    }
    if (type === 'K') {
      const home = side === 'w' ? 7 : 0;
      const castle = pos.castle || '';
      const kFlag = side === 'w' ? 'K' : 'k';
      const qFlag = side === 'w' ? 'Q' : 'q';
      if (r === home && c === 4 && !chAttacked(board, home, 4, opp)) {
        if (
          castle.includes(kFlag) && board[home][7] === side + 'R' &&
          !board[home][5] && !board[home][6] &&
          !chAttacked(board, home, 5, opp) && !chAttacked(board, home, 6, opp)
        ) add(home, 6, { castle: 'K' });
        if (
          castle.includes(qFlag) && board[home][0] === side + 'R' &&
          !board[home][1] && !board[home][2] && !board[home][3] &&
          !chAttacked(board, home, 3, opp) && !chAttacked(board, home, 2, opp)
        ) add(home, 2, { castle: 'Q' });
      }
    }
  } else {
    const dirs = [];
    if (type === 'R' || type === 'Q') dirs.push(...CH_ROOK_DIRS);
    if (type === 'B' || type === 'Q') dirs.push(...CH_BISHOP_DIRS);
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc;
      while (chInB(nr, nc)) {
        if (!board[nr][nc]) add(nr, nc);
        else {
          if (board[nr][nc][0] === opp) add(nr, nc);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }
  return moves;
}

function chApply(pos, m) {
  const board = chClone(pos.board);
  const moving = board[m.fr][m.fc];
  const side = moving[0];
  const captured = board[m.tr][m.tc];
  board[m.fr][m.fc] = null;
  if (m.ep) board[m.fr][m.tc] = null; // en passant removes the pawn that just passed
  board[m.tr][m.tc] = m.promo ? side + m.promo : moving;
  if (m.castle) {
    const row = m.fr;
    if (m.castle === 'K') { board[row][5] = board[row][7]; board[row][7] = null; }
    else { board[row][3] = board[row][0]; board[row][0] = null; }
  }

  let castle = pos.castle || '';
  const strip = (flags) => { for (const f of flags) castle = castle.replace(f, ''); };
  if (moving[1] === 'K') strip(side === 'w' ? 'KQ' : 'kq');
  for (const [r, c] of [[m.fr, m.fc], [m.tr, m.tc]]) {
    if (r === 7 && c === 0) strip('Q');
    if (r === 7 && c === 7) strip('K');
    if (r === 0 && c === 0) strip('q');
    if (r === 0 && c === 7) strip('k');
  }

  return {
    board,
    castle,
    ep: m.double ? [(m.fr + m.tr) / 2, m.fc] : null,
    half: moving[1] === 'P' || captured || m.ep ? 0 : (pos.half || 0) + 1,
  };
}

function chInCheck(board, side) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === side + 'K') return chAttacked(board, r, c, side === 'w' ? 'b' : 'w');
    }
  }
  return true;
}

function chLegalMoves(pos, side) {
  const res = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (pos.board[r][c]?.[0] !== side) continue;
      for (const m of chPseudoMoves(pos, r, c)) {
        if (!chInCheck(chApply(pos, m).board, side)) res.push(m);
      }
    }
  }
  return res;
}

// Dead positions: K v K, K+minor v K, or only bishops all on the same square colour.
function chInsufficientMaterial(board) {
  const minors = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p[1] === 'K') continue;
      if (p[1] === 'P' || p[1] === 'R' || p[1] === 'Q') return false;
      minors.push({ type: p[1], sq: (r + c) % 2 });
    }
  }
  if (minors.length <= 1) return true;
  return minors.every((m) => m.type === 'B' && m.sq === minors[0].sq);
}

function chPosKey(pos, turn) {
  return (
    pos.board.map((row) => row.map((p) => p || '.').join('')).join('/') +
    turn + (pos.castle || '-') + (pos.ep ? pos.ep.join(',') : '-')
  );
}

function chEvaluate(board) {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const centerBonus = p[1] === 'K' ? 0 : (3.5 - Math.abs(c - 3.5)) * 8 + (3.5 - Math.abs(r - 3.5)) * 6;
      const val = CH_VALS[p[1]] + centerBonus;
      score += p[0] === 'b' ? val : -val;
    }
  }
  return score;
}

function chMinimax(pos, depth, alpha, beta, maximizing) {
  const side = maximizing ? 'b' : 'w';
  const moves = chLegalMoves(pos, side);
  if (moves.length === 0) {
    // Faster mates score higher (depth remaining is larger)
    if (chInCheck(pos.board, side)) return maximizing ? -99999 - depth : 99999 + depth;
    return 0;
  }
  if (depth === 0) return chEvaluate(pos.board);
  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const val = chMinimax(chApply(pos, m), depth - 1, alpha, beta, false);
      best = Math.max(best, val);
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const val = chMinimax(chApply(pos, m), depth - 1, alpha, beta, true);
      best = Math.min(best, val);
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return best;
  }
}

const CH_PROMO_NAMES = { Q: 'Vezir', R: 'Kale', B: 'Fil', N: 'At' };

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
      if (typeof this.state.castle !== 'string') this.state.castle = chDeriveCastle(this.state.board);
      if (this.state.ep === undefined) this.state.ep = null;
      if (typeof this.state.half !== 'number') this.state.half = 0;
      if (!Array.isArray(this.state.reps)) this.state.reps = [];
    } else {
      this.startNew(this.initialDifficulty || 'easy', false);
    }
    this.buildDOM();
    this.render();
    if (this.state.mode !== 'pvp' && this.state.turn === 'b') setTimeout(() => this._aiMove(), 240);
  }

  destroy() { this.destroyed = true; }

  startNew(difficulty, renderNow = true) {
    const board = chInitialBoard();
    this.state = {
      difficulty,
      mode: this.state?.mode || 'ai', // 'ai' | 'pvp'
      board,
      castle: 'KQkq',
      ep: null,
      half: 0,
      reps: [],
      turn: 'w',
      lastMove: null,
      moves: 0,
      history: [],
      gameOver: false,
      won: false,
    };
    this.state.reps.push(chPosKey(chPos(this.state), 'w'));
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

  // Apply a legal move to the game state (board + rights + clocks + repetition record)
  _commitMove(m) {
    const next = chApply(chPos(this.state), m);
    this.state.board = next.board;
    this.state.castle = next.castle;
    this.state.ep = next.ep;
    this.state.half = next.half;
    this.state.lastMove = m;
    const nextSide = this.state.turn === 'w' ? 'b' : 'w';
    if (next.half === 0) this.state.reps = []; // irreversible move: earlier positions can't repeat
    this.state.reps.push(chPosKey(next, nextSide));
    if (this.state.reps.length > 120) this.state.reps.shift();
    if (m.castle) this.ui.showToast(m.castle === 'K' ? 'Kısa Rok' : 'Uzun Rok', 900);
    else if (m.ep) this.ui.showToast('Geçerken Alma!', 900);
  }

  tapCell(r, c) {
    if (this.state.gameOver || this.state.won) return;
    if (this.state.mode !== 'pvp' && this.state.turn !== 'w') return;

    const activeSide = this.state.turn;
    const matches = this.validTargets.filter((m) => m.tr === r && m.tc === c);
    if (matches.length) {
      if (matches.length > 1 && matches[0].promo) {
        this._askPromotion(matches);
        return;
      }
      this._playerMove(matches[0], activeSide);
      return;
    }

    if (this.state.board[r][c]?.[0] === activeSide) {
      this.selected = [r, c];
      this.validTargets = chLegalMoves(chPos(this.state), activeSide).filter((m) => m.fr === r && m.fc === c);
      this.ui.sound?.tap();
      this.render();
    } else {
      this.selected = null;
      this.validTargets = [];
      this.render();
    }
  }

  _askPromotion(matches) {
    const side = this.state.turn;
    this.ui.showModal(
      `
        <h2 class="modal-title">Piyon Terfisi</h2>
        <p class="modal-subtitle">Piyonun hangi taşa dönüşsün?</p>
        <div class="diff-list">
          ${['Q', 'R', 'B', 'N']
            .map((t) => `<button class="diff-btn" data-promo="${t}" type="button"><span>${CH_GLYPHS[side + t]} ${CH_PROMO_NAMES[t]}</span></button>`)
            .join('')}
        </div>
      `,
      (card, close) => {
        card.querySelectorAll('[data-promo]').forEach((b) =>
          b.addEventListener('click', () => {
            close();
            const m = matches.find((x) => x.promo === b.dataset.promo);
            if (m && !this.state.gameOver && this.state.turn === side) this._playerMove(m, side);
          })
        );
      }
    );
  }

  _playerMove(match, activeSide) {
    const nextSide = activeSide === 'w' ? 'b' : 'w';
    this.state.history.push({
      board: chClone(this.state.board),
      turn: activeSide,
      castle: this.state.castle,
      ep: this.state.ep,
      half: this.state.half,
      reps: [...this.state.reps],
      lastMove: this.state.lastMove,
      moves: this.state.moves,
    });
    this._commitMove(match);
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
  }

  _aiMove() {
    if (this.destroyed || this.state.gameOver || this.state.won || this.state.turn !== 'b') return;
    const pos = chPos(this.state);
    const moves = chLegalMoves(pos, 'b');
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
        const val = chMinimax(chApply(pos, m), depth - 1, -Infinity, Infinity, false) + (Math.random() - 0.5) * 6;
        if (val > bestScore) {
          bestScore = val;
          chosen = m;
        }
      }
    }

    this._commitMove(chosen);
    this.state.turn = 'w';
    this.ui.sound?.place();
    if (!this._checkEnd('w')) {
      this.save();
      this.render();
    }
  }

  _drawReason() {
    if (chInsufficientMaterial(this.state.board)) return 'Yetersiz materyal — mat mümkün değil.';
    if ((this.state.half || 0) >= 100) return '50 hamle kuralı — piyon hamlesi veya taş alma olmadı.';
    const key = this.state.reps[this.state.reps.length - 1];
    if (key && this.state.reps.filter((k) => k === key).length >= 3) return 'Aynı pozisyon 3 kez tekrarlandı.';
    return null;
  }

  _checkEnd(nextSide) {
    const moves = chLegalMoves(chPos(this.state), nextSide);
    if (moves.length > 0) {
      const reason = this._drawReason();
      if (!reason) return false;
      this.state.turn = nextSide;
      this.state.gameOver = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: 'Berabere!',
        subtitle: reason,
        primaryLabel: 'Yeni Oyun',
        onPrimary: () => this.startNew(this.state.difficulty, true),
      });
      return true;
    }
    this.state.turn = nextSide;
    const inChk = chInCheck(this.state.board, nextSide);
    const pvp = this.state.mode === 'pvp';
    if (inChk && (nextSide === 'b' || pvp)) {
      this.state.won = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: pvp ? `Şah Mat! ${nextSide === 'b' ? 'Beyaz' : 'Siyah'} Kazandı!` : 'Şah Mat! Kazandın!',
        subtitle: `${pvp ? '2 Kişilik' : DIFFICULTY_LABELS[this.state.difficulty]} • Hamle: ${this.state.moves}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: 'Yeni Oyun',
        onPrimary: () => this.ui.promptDifficulty(this.gameDef, (d) => this.startNew(d, true)),
      });
    } else if (inChk) {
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
        subtitle: 'Şahta olmayan taraf için geçerli hamle kalmadı.',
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
    this.state.castle = typeof prev.castle === 'string' ? prev.castle : chDeriveCastle(this.state.board);
    this.state.ep = prev.ep || null;
    this.state.half = prev.half || 0;
    this.state.reps = prev.reps || [];
    this.state.lastMove = prev.lastMove || null;
    if (typeof prev.moves === 'number') this.state.moves = prev.moves;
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
        const target = this.validTargets.find((m) => m.tr === r && m.tc === c);
        if (target) cell.classList.add(this.state.board[r][c] || target.ep ? 'capture' : 'valid');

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
