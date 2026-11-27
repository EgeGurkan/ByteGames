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

function ckGetMoves(board, side) {
  const captures = [];
  const normals = [];
  const inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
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
  return captures.length ? captures : normals;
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
    this.buildDOM();
    this.render();
  }

  destroy() { this.destroyed = true; }

  reset(mode = this.state?.mode || 'ai', renderNow = true) {
    this.state = {
      mode,
      board: ckInitialBoard(),
      turn: 'w',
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

  _applyMove(m) {
    const p = this.state.board[m.fr][m.fc];
    this.state.board[m.fr][m.fc] = null;
    if (m.cap) this.state.board[m.cap[0]][m.cap[1]] = null;
    if (p.side === 'w' && m.tr === 0) p.king = true;
    if (p.side === 'b' && m.tr === 7) p.king = true;
    this.state.board[m.tr][m.tc] = p;
    this.ui.sound?.place();
  }

  tap(r, c) {
    if (this.state.over) return;
    if (this.state.mode === 'ai' && this.state.turn !== 'w') return;

    const match = this.targets.find((m) => m.tr === r && m.tc === c);
    if (match) {
      this._applyMove(match);
      this.selected = null;
      this.targets = [];
      const next = this.state.turn === 'w' ? 'b' : 'w';
      if (ckGetMoves(this.state.board, next).length === 0) {
        this.state.over = true;
        this.save();
        this.render();
        this.ui.showResultModal({
          title: this.state.turn === 'w' ? 'Beyaz Kazandı!' : 'Siyah Kazandı!',
          subtitle: 'Rakibin hamlesi kalmadı.',
          isWin: this.state.turn === 'w',
          gameId: this.id,
          primaryLabel: 'Yeni Oyun',
          onPrimary: () => this.reset(this.state.mode, true),
        });
        return;
      }
      this.state.turn = next;
      this.save();
      this.render();
      if (this.state.mode === 'ai' && next === 'b') {
        setTimeout(() => this._aiMove(), 280);
      }
      return;
    }

    if (this.state.board[r][c]?.side === this.state.turn) {
      const all = ckGetMoves(this.state.board, this.state.turn);
      this.targets = all.filter((m) => m.fr === r && m.fc === c);
      this.selected = this.targets.length ? [r, c] : null;
      this.ui.sound?.tap();
      this.render();
    } else {
      this.selected = null;
      this.targets = [];
      this.render();
    }
  }

  _aiMove() {
    if (this.destroyed || this.state.over) return;
    const moves = ckGetMoves(this.state.board, 'b');
    if (!moves.length) return;
    const pick = moves[Math.floor(Math.random() * moves.length)];
    this._applyMove(pick);
    if (ckGetMoves(this.state.board, 'w').length === 0) {
      this.state.over = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: 'Yapay Zeka Kazandı!',
        subtitle: 'Yeni oyunda rövanşı al!',
        primaryLabel: 'Tekrar Oyna',
        onPrimary: () => this.reset(this.state.mode, true),
      });
      return;
    }
    this.state.turn = 'w';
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
