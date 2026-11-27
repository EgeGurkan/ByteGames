import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Authentic 24-Point Turkish Wooden Backgammon (Tavla) with Center Bar, Triangular Points & Bear-off Tray!
const DICE_GLYPHS = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function bgInitialPoints() {
  const pts = Array.from({ length: 24 }, () => ({ side: null, count: 0 }));
  const set = (idx, side, count) => { pts[idx] = { side, count }; };
  set(23, 'w', 2); set(12, 'w', 5); set(7, 'w', 3); set(5, 'w', 5);
  set(0, 'b', 2); set(11, 'b', 5); set(16, 'b', 3); set(18, 'b', 5);
  return pts;
}

export class BackgammonGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'backgammon';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.selected = null;
  }

  init() {
    this.destroyed = false;
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.points) && !saved.over) {
      this.state = saved;
    } else {
      this.reset('ai', false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {
    this.destroyed = true;
  }

  reset(mode = this.state?.mode || 'ai', renderNow = true) {
    this.state = {
      mode,
      points: bgInitialPoints(),
      bar: { w: 0, b: 0 },
      off: { w: 0, b: 0 },
      turn: 'w',
      dice: [],
      lastRoll: [],
      over: false,
      msg: I18n.t('Zar At butonuna dokun!', 'Tap Roll Dice to start!'),
    };
    this.selected = null;
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.saveGameState(this.id, this.state);
  }

  rollDice() {
    if (this.state.over || this.state.dice.length > 0) return;
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    this.state.dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    this.state.lastRoll = [d1, d2];
    this.ui.sound?.tap();
    const who = this.state.turn === 'w' ? I18n.t('Beyaz', 'White') : I18n.t('Siyah', 'Black');
    this.state.msg = `${who}: ${d1} - ${d2}`;
    this._checkNoMoves();
    this.save();
    this.render();
  }

  _allInHome(side) {
    if (this.state.bar[side] > 0) return false;
    for (let i = 0; i < 24; i++) {
      const p = this.state.points[i];
      if (p.side === side && p.count > 0) {
        if (side === 'w' && i > 5) return false;
        if (side === 'b' && i < 18) return false;
      }
    }
    return true;
  }

  _legalMoves(side) {
    const moves = [];
    const dir = side === 'w' ? -1 : 1;
    const opp = side === 'w' ? 'b' : 'w';
    const uniqDice = [...new Set(this.state.dice)];
    const canBearOff = this._allInHome(side);

    if (this.state.bar[side] > 0) {
      for (const d of uniqDice) {
        const dest = side === 'w' ? 24 - d : d - 1;
        const t = this.state.points[dest];
        if (t.side !== opp || t.count <= 1) moves.push({ from: 'bar', to: dest, die: d });
      }
      return moves;
    }

    for (let i = 0; i < 24; i++) {
      const p = this.state.points[i];
      if (p.side !== side || p.count === 0) continue;
      for (const d of uniqDice) {
        const dest = i + dir * d;
        if (dest >= 0 && dest < 24) {
          const t = this.state.points[dest];
          if (t.side !== opp || t.count <= 1) moves.push({ from: i, to: dest, die: d });
        } else if (canBearOff) {
          moves.push({ from: i, to: 'off', die: d });
        }
      }
    }
    return moves;
  }

  _applyMove(m) {
    const side = this.state.turn;
    const opp = side === 'w' ? 'b' : 'w';
    if (m.from === 'bar') {
      this.state.bar[side] -= 1;
    } else {
      const src = this.state.points[m.from];
      src.count -= 1;
      if (src.count === 0) src.side = null;
    }

    if (m.to === 'off') {
      this.state.off[side] += 1;
    } else {
      const dst = this.state.points[m.to];
      if (dst.side === opp && dst.count === 1) {
        dst.count = 0;
        this.state.bar[opp] += 1;
        this.ui.showToast(I18n.t('Taş Kırıldı!', 'Checker Hit!'));
      }
      dst.side = side;
      dst.count += 1;
    }

    const dIdx = this.state.dice.indexOf(m.die);
    if (dIdx >= 0) this.state.dice.splice(dIdx, 1);
    this.selected = null;
    this.ui.sound?.place();

    if (this.state.off[side] >= 15) {
      this.state.over = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: side === 'w' ? I18n.t('Beyaz Tavlayı Kazandı!', 'White Wins!') : I18n.t('Siyah Tavlayı Kazandı!', 'Black Wins!'),
        subtitle: I18n.t('Tüm 15 pul başarıyla toplandı!', 'All 15 checkers borne off!'),
        isWin: side === 'w',
        gameId: this.id,
        primaryLabel: I18n.t('Yeni Oyun', 'New Game'),
        onPrimary: () => this.reset(this.state.mode, true),
      });
      return;
    }

    if (this.state.dice.length === 0) {
      this._endTurn();
    } else {
      this._checkNoMoves();
      this.save();
      this.render();
    }
  }

  _checkNoMoves() {
    if (this.state.dice.length > 0 && this._legalMoves(this.state.turn).length === 0) {
      this.ui.showToast(I18n.t('Geçerli hamle yok — Sıra geçiyor', 'No legal moves — Turn passes'));
      this.state.dice = [];
      this._endTurn();
    }
  }

  _endTurn() {
    this.state.turn = this.state.turn === 'w' ? 'b' : 'w';
    const who = this.state.turn === 'w' ? I18n.t('Beyaz', 'White') : I18n.t('Siyah', 'Black');
    this.state.msg = I18n.t(`Sıra ${who}’da — Zar At!`, `${who}'s turn — Roll Dice!`);
    this.save();
    this.render();
    if (this.state.mode === 'ai' && this.state.turn === 'b' && !this.state.over) {
      setTimeout(() => this._aiTurn(), 450);
    }
  }

  _aiTurn() {
    if (this.destroyed || this.state.over || this.state.turn !== 'b') return;
    if (this.state.dice.length === 0) {
      const d1 = 1 + Math.floor(Math.random() * 6);
      const d2 = 1 + Math.floor(Math.random() * 6);
      this.state.dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
      this.state.lastRoll = [d1, d2];
      this.state.msg = `AI: ${d1} - ${d2}`;
      this.render();
    }
    const step = () => {
      if (this.destroyed || this.state.over || this.state.turn !== 'b') return;
      const moves = this._legalMoves('b');
      if (!moves.length) {
        this.state.dice = [];
        this._endTurn();
        return;
      }
      moves.sort((a, b) => (b.to === 'off' ? 10 : 0) - (a.to === 'off' ? 10 : 0));
      this._applyMove(moves[0]);
      if (this.state.turn === 'b' && this.state.dice.length > 0) setTimeout(step, 340);
    };
    setTimeout(step, 360);
  }

  tapPoint(idx) {
    if (this.state.over || !this.state.dice.length) return;
    if (this.state.mode === 'ai' && this.state.turn !== 'w') return;

    const legal = this._legalMoves(this.state.turn);
    if (this.selected !== null) {
      const match = legal.find((m) => m.from === this.selected && m.to === idx);
      if (match) {
        this._applyMove(match);
        return;
      }
      if (this.selected === idx) {
        const offMove = legal.find((m) => m.from === idx && m.to === 'off');
        if (offMove) { this._applyMove(offMove); return; }
        this.selected = null;
        this.render();
        return;
      }
    }

    if (legal.some((m) => m.from === idx)) {
      this.selected = idx;
      this.ui.sound?.tap();
      this.render();
    }
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('BEYAZ', 'WHITE')}</span><span class="hud-value" id="bg-wo">0/15</span></div>
      <button class="hud-tag" id="bg-mode" type="button">${this.state.mode === 'pvp' ? I18n.t('2 Kişilik ⇄', '2 Players ⇄') : 'vs AI ⇄'}</button>
      <div class="hud-pill"><span class="hud-label">${I18n.t('SİYAH', 'BLACK')}</span><span class="hud-value" id="bg-bo">0/15</span></div>
    `;
    this.hudEl.querySelector('#bg-mode').addEventListener('click', (e) => {
      const next = this.state.mode === 'ai' ? 'pvp' : 'ai';
      e.target.textContent = next === 'pvp' ? I18n.t('2 Kişilik ⇄', '2 Players ⇄') : 'vs AI ⇄';
      this.reset(next, true);
    });
    this.stageEl.innerHTML = `
      <div class="bg-wrap">
        <div class="ok-msg" id="bg-msg"></div>
        <div class="bg-wood-frame" id="bg-frame">
          <div class="bg-half" id="bg-left-half"></div>
          <div class="bg-center-bar" id="bg-bar-zone" title="Orta Bar (Kırık Taşlar)"></div>
          <div class="bg-half" id="bg-right-half"></div>
        </div>
        <div class="bg-controls">
          <button class="btn-primary" id="bg-roll" type="button">🎲 ${I18n.t('Zar At', 'Roll Dice')}</button>
          <button class="btn-secondary" id="bg-off-btn" type="button">${I18n.t('Pul Topla', 'Bear Off')}</button>
        </div>
      </div>
    `;
    this.stageEl.querySelector('#bg-roll').addEventListener('click', () => this.rollDice());
    this.stageEl.querySelector('#bg-bar-zone').addEventListener('click', () => this.tapPoint('bar'));
    this.stageEl.querySelector('#bg-off-btn').addEventListener('click', () => {
      if (this.selected !== null) {
        const legal = this._legalMoves(this.state.turn);
        const offMove = legal.find((m) => m.from === this.selected && m.to === 'off');
        if (offMove) this._applyMove(offMove);
      }
    });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="bg-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#bg-restart').addEventListener('click', () => this.reset(this.state.mode, true));
  }

  _makePointEl(idx, isTop, legal) {
    const p = this.state.points[idx];
    const pt = document.createElement('button');
    pt.type = 'button';
    const isTarget = this.selected !== null && legal.some((m) => m.from === this.selected && m.to === idx);
    const canSelect = legal.some((m) => m.from === idx);
    const altClass = idx % 2 === 0 ? 'tri-red' : 'tri-dark';
    pt.className =
      `bg-pt ${isTop ? 'pt-top' : 'pt-bot'} ${altClass}` +
      (this.selected === idx ? ' selected' : '') +
      (isTarget ? ' target' : '') +
      (canSelect && this.selected === null ? ' movable' : '');

    const shown = Math.min(5, p.count);
    let discs = '';
    for (let k = 0; k < shown; k++) {
      const extra = k === shown - 1 && p.count > 5 ? p.count : '';
      discs += `<div class="bg-disc bg-${p.side}">${extra}</div>`;
    }
    pt.innerHTML = `<div class="bg-tri"></div><div class="bg-stack">${discs}</div>`;
    pt.addEventListener('click', () => this.tapPoint(idx));
    return pt;
  }

  render() {
    if (this.destroyed) return;
    this.hudEl.querySelector('#bg-wo').textContent = `${this.state.off.w}/15`;
    this.hudEl.querySelector('#bg-bo').textContent = `${this.state.off.b}/15`;
    this.stageEl.querySelector('#bg-msg').textContent =
      this.state.msg + (this.state.dice.length ? ` [${this.state.dice.join(', ')}]` : '');
    this.stageEl.querySelector('#bg-roll').disabled =
      this.state.dice.length > 0 || (this.state.mode === 'ai' && this.state.turn === 'b');

    const legal = this.state.dice.length ? this._legalMoves(this.state.turn) : [];
    const canOff = this.selected !== null && legal.some((m) => m.from === this.selected && m.to === 'off');
    const offBtn = this.stageEl.querySelector('#bg-off-btn');
    offBtn.disabled = !canOff;
    offBtn.classList.toggle('ok-win-btn', canOff);

    const diceStrip =
      this.state.dice.length > 0
        ? `<div class="bg-dice-tray">${this.state.dice.map((d) => `<span class="bg-die">${DICE_GLYPHS[d]}</span>`).join('')}</div>`
        : `<div class="bg-dice-tray muted-tray">🎲</div>`;

    // Left Half (Outer Board): Top 12..17, Mid Dice, Bot 11..6
    const leftHalf = this.stageEl.querySelector('#bg-left-half');
    leftHalf.innerHTML = '';
    const lTop = document.createElement('div'); lTop.className = 'bg-six-row';
    [12, 13, 14, 15, 16, 17].forEach((i) => lTop.appendChild(this._makePointEl(i, true, legal)));
    const lMid = document.createElement('div'); lMid.className = 'bg-mid-lane'; lMid.innerHTML = diceStrip;
    const lBot = document.createElement('div'); lBot.className = 'bg-six-row';
    [11, 10, 9, 8, 7, 6].forEach((i) => lBot.appendChild(this._makePointEl(i, false, legal)));
    leftHalf.append(lTop, lMid, lBot);

    // Right Half (Home Board): Top 18..23, Mid Turn Badge, Bot 5..0
    const rightHalf = this.stageEl.querySelector('#bg-right-half');
    rightHalf.innerHTML = '';
    const rTop = document.createElement('div'); rTop.className = 'bg-six-row';
    [18, 19, 20, 21, 22, 23].forEach((i) => rTop.appendChild(this._makePointEl(i, true, legal)));
    const rMid = document.createElement('div'); rMid.className = 'bg-mid-lane';
    rMid.innerHTML = `<span class="bg-home-lbl">${I18n.t('İÇ SAHA', 'HOME')}</span>`;
    const rBot = document.createElement('div'); rBot.className = 'bg-six-row';
    [5, 4, 3, 2, 1, 0].forEach((i) => rBot.appendChild(this._makePointEl(i, false, legal)));
    rightHalf.append(rTop, rMid, rBot);

    // Center Wooden Bar (Hinges + Broken Checkers)
    const barEl = this.stageEl.querySelector('#bg-bar-zone');
    barEl.className = 'bg-center-bar' + (this.selected === 'bar' ? ' selected' : '');
    let barHtml = `<div class="bg-hinge"></div>`;
    if (this.state.bar.w > 0) barHtml += `<div class="bg-disc bg-w">${this.state.bar.w}</div>`;
    if (this.state.bar.b > 0) barHtml += `<div class="bg-disc bg-b">${this.state.bar.b}</div>`;
    barHtml += `<div class="bg-hinge"></div>`;
    barEl.innerHTML = barHtml;
  }
}
