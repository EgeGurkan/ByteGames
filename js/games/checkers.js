import { Storage } from '../storage.js';

// Classic 8x8 Checkers (Dama) with vs AI & 2-Player Pass-and-Play mode!
function ckInitialBoard() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r][c] = { side: 'b', king: false };
  }
  for (let r = 5; r < 8; r++) {
    for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r][c] = { side: 'w', king: false };
  }
  return b;
}

// `only` restricts generation to one piece (used while a multi-jump chain is in progress).
// Captures are mandatory: if any capture exists, only captures are returned.
function ckGetMoves(board, side, only = null) {
  const captures = [];
  const normals = [];
  const inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (only && (only[0] !== r || only[1] !== c)) continue;
      const p = board[r][c];
      if (!p || p.side !== side) continue;
      const dirs = p.king ? [[-1,-1],[-1,1],[1,-1],[1,1]] : side === 'w' ? [[-1,-1],[-1,1]] : [[1,-1],[1,1]];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (!inB(nr, nc)) continue;
        if (!board[nr][nc]) {
          normals.push({ fr: r, fc: c, tr: nr, tc: nc, cap: null });
        } else if (board[nr][nc].side !== side) {
          const jr = r + 2 * dr, jc = c + 2 * dc;
          if (inB(jr, jc) && !board[jr][jc]) {
            captures.push({ fr: r, fc: c, tr: jr, tc: jc, cap: [nr, nc] });
          }
        }
      }
    }
  }
  if (only) return captures; // a chain may only continue by capturing
  return captures.length ? captures : normals;
}

// Would a piece of `side` standing on (r,c) be capturable right away?
function ckIsExposed(board, r, c, side) {
  const opp = side === 'w' ? 'b' : 'w';
  const inB = (rr, cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8;
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const ar = r + dr, ac = c + dc; // attacker square
    const lr = r - dr, lc = c - dc; // landing square behind us
    if (!inB(ar, ac) || !inB(lr, lc)) continue;
    const a = board[ar][ac];
    if (!a || a.side !== opp || board[lr][lc]) continue;
    const forward = opp === 'w' ? -1 : 1;
    if (a.king || -dr === forward) return true;
  }
  return false;
}

export class CheckersGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'checkers';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.selected = null;
    this.targets = [];
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.board) && !saved.over) {
      this.state = saved;
    } else {
      this.reset('ai', false);
    }
    if (this.state.chain) {
      this.selected = [...this.state.chain];
      this.targets = ckGetMoves(this.state.board, this.state.turn, this.state.chain);
    }
    this.buildDOM();
    this.render();
    if (this.state.mode === 'ai' && this.state.turn === 'b') setTimeout(() => this._aiMove(), 280);
  }

  destroy() { this.destroyed = true; }

  reset(mode = this.state?.mode || 'ai', renderNow = true) {
    this.state = {
      mode,
      board: ckInitialBoard(),
      turn: 'w',
      chain: null,
      over: false,
    };
    this.selected = null;
    this.targets = [];
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.saveGameState(this.id, this.state);
  }

  // Applies one step. Returns true when the same piece must keep jumping (multi-jump chain).
  _applyMove(m) {
    const p = this.state.board[m.fr][m.fc];
    this.state.board[m.fr][m.fc] = null;
    if (m.cap) this.state.board[m.cap[0]][m.cap[1]] = null;
    let crowned = false;
    if (!p.king && ((p.side === 'w' && m.tr === 0) || (p.side === 'b' && m.tr === 7))) {
      p.king = true;
      crowned = true;
    }
    this.state.board[m.tr][m.tc] = p;
    this.ui.sound?.place();
    // A capture continues if the same piece can capture again; being crowned ends the turn.
    if (m.cap && !crowned && ckGetMoves(this.state.board, p.side, [m.tr, m.tc]).length) {
      this.state.chain = [m.tr, m.tc];
      return true;
    }
    this.state.chain = null;
    return false;
  }

  // Called after a side finishes its turn. Returns true when the game ended.
  _finishTurn() {
    const mover = this.state.turn;
    const next = mover === 'w' ? 'b' : 'w';
    if (ckGetMoves(this.state.board, next).length === 0) {
      this.state.over = true;
      this.save();
      this.render();
      const aiWon = this.state.mode === 'ai' && mover === 'b';
      this.ui.showResultModal({
        title: aiWon ? 'Yapay Zeka Kazandı!' : mover === 'w' ? 'Beyaz Kazandı!' : 'Siyah Kazandı!',
        subtitle: aiWon ? 'Yeni oyunda rövanşı al!' : 'Rakibin hamlesi kalmadı.',
        isWin: !aiWon,
        gameId: aiWon ? undefined : this.id,
        primaryLabel: aiWon ? 'Tekrar Oyna' : 'Yeni Oyun',
        onPrimary: () => this.reset(this.state.mode, true),
      });
      return true;
    }
    this.state.turn = next;
    return false;
  }

  tap(r, c) {
    if (this.state.over) return;
    if (this.state.mode === 'ai' && this.state.turn !== 'w') return;

    const match = this.targets.find((m) => m.tr === r && m.tc === c);
    if (match) {
      const again = this._applyMove(match);
      if (again) {
        // Must keep jumping with the same piece
        this.selected = [...this.state.chain];
        this.targets = ckGetMoves(this.state.board, this.state.turn, this.state.chain);
        this.ui.showToast('Tekrar ye!', 800);
        this.save();
        this.render();
        return;
      }
      this.selected = null;
      this.targets = [];
      if (this._finishTurn()) return;
      this.save();
      this.render();
      if (this.state.mode === 'ai' && this.state.turn === 'b') {
        setTimeout(() => this._aiMove(), 280);
      }
      return;
    }

    if (this.state.chain) return; // mid-chain: only the jumping piece may move
    if (this.state.board[r][c]?.side === this.state.turn) {
      const all = ckGetMoves(this.state.board, this.state.turn);
      this.targets = all.filter((m) => m.fr === r && m.fc === c);
      this.selected = this.targets.length ? [r, c] : null;
      if (!this.targets.length && all.some((m) => m.cap)) this.ui.showToast('Taş yemek zorunlu!', 1000);
      this.ui.sound?.tap();
      this.render();
    } else {
      this.selected = null;
      this.targets = [];
      this.render();
    }
  }

  _aiPick(moves) {
    const scored = moves.map((m) => {
      const b = this.state.board.map((row) => row.map((x) => (x ? { ...x } : null)));
      const p = b[m.fr][m.fc];
      b[m.fr][m.fc] = null;
      if (m.cap) b[m.cap[0]][m.cap[1]] = null;
      b[m.tr][m.tc] = p;
      let s = Math.random();
      if (m.cap) s += 5;
      if (!p.king && m.tr === 7) s += 4;
      if (ckIsExposed(b, m.tr, m.tc, 'b')) s -= 6;
      return { m, s };
    });
    scored.sort((a, b) => b.s - a.s);
    return scored[0].m;
  }

  _aiMove() {
    if (this.destroyed || this.state.over || this.state.turn !== 'b') return;
    const moves = ckGetMoves(this.state.board, 'b', this.state.chain);
    if (!moves.length) {
      this.state.chain = null;
      if (!this._finishTurn()) { this.save(); this.render(); }
      return;
    }
    const again = this._applyMove(this._aiPick(moves));
    this.save();
    this.render();
    if (again) {
      setTimeout(() => this._aiMove(), 320);
      return;
    }
    if (this._finishTurn()) return;
    this.save();
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SIRA</span><span class="hud-value" id="ck-turn">Beyaz</span></div>
      <button class="hud-tag" id="ck-mode" type="button">vs AI ⇄</button>
    `;
    this.hudEl.querySelector('#ck-mode').addEventListener('click', (e) => {
      const nextMode = this.state.mode === 'ai' ? 'pvp' : 'ai';
      e.target.textContent = nextMode === 'pvp' ? '2 Kişilik ⇄' : 'vs AI ⇄';
      this.reset(nextMode, true);
    });
    this.stageEl.innerHTML = `<div class="ch-board" id="ck-board"></div>`;
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="ck-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#ck-restart').addEventListener('click', () => this.reset(this.state.mode, true));
  }

  render() {
    this.hudEl.querySelector('#ck-turn').textContent = this.state.turn === 'w' ? 'Beyaz' : 'Siyah';
    const boardEl = this.stageEl.querySelector('#ck-board');
    boardEl.innerHTML = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'ch-cell ' + ((r + c) % 2 === 1 ? 'dark' : 'light');
        if (this.selected && this.selected[0] === r && this.selected[1] === c) cell.classList.add('selected');
        if (this.targets.some((m) => m.tr === r && m.tc === c)) cell.classList.add('valid');
        const p = this.state.board[r][c];
        if (p) {
          cell.innerHTML = `<div class="ck-disc ck-${p.side}">${p.king ? '♛' : ''}</div>`;
        }
        cell.addEventListener('click', () => this.tap(r, c));
        boardEl.appendChild(cell);
      }
    }
  }
}
