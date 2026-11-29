import { Storage } from '../storage.js';
import { enableDrag, lastOf } from '../drag.js';
import { okSolve, okPairs, okSyncSlots, okPackSlots, okTapSlot } from './okey-rules.js';

const OK_COLORS = [
  { id: 'red', hex: '#e05a5a' },
  { id: 'black', hex: '#2b303a' },
  { id: 'blue', hex: '#3b82c4' },
  { id: 'gold', hex: '#d98a1c' },
];

const OK_SLOTS = 26;

function okBuildDeck() {
  const deck = [];
  let uid = 1;
  for (let copy = 0; copy < 2; copy++) {
    for (const col of OK_COLORS) {
      for (let n = 1; n <= 13; n++) {
        deck.push({ id: uid++, color: col.id, hex: col.hex, num: n, fake: false });
      }
    }
  }
  deck.push({ id: uid++, color: 'fake', hex: '#7c5cbf', num: 0, fake: true });
  deck.push({ id: uid++, color: 'fake', hex: '#7c5cbf', num: 0, fake: true });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function okIsOkey(tile, okeyDef) {
  return !tile.fake && tile.color === okeyDef.color && tile.num === okeyDef.num;
}

// Okey finish: 14 tiles fully arranged into pers/series, or 7 pairs (çift).
function okFindMelds(tiles, okeyDef) {
  const r = okSolve(tiles, okeyDef, 'count');
  const pairWin = tiles.length === 14 && okPairs(tiles, okeyDef).pairs.length === 7;
  return { melds: r.melds, deadwood: r.deadwood, used: r.used, pairWin, canWin: r.deadwood.length === 0 || pairWin };
}

// Best tile to throw from a 15-tile rack: keeps the most tiles in melds afterwards.
function okBestDiscard(rack, okeyDef) {
  let best = null;
  const seen = new Set();
  for (const t of rack) {
    if (okIsOkey(t, okeyDef)) continue; // never throw a joker
    const k = t.color + t.num;
    if (seen.has(k)) continue;
    seen.add(k);
    const rest = rack.filter((x) => x !== t);
    const res = okFindMelds(rest, okeyDef);
    const pairs = okPairs(rest, okeyDef).pairs.length;
    const score = res.canWin ? 1000 : res.used * 10 + pairs;
    if (!best || score > best.score) best = { tile: t, score, win: res.canWin };
  }
  return best || { tile: rack[0], score: 0, win: false };
}

export class OkeyGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'okey';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.selectedIdx = null;
    this.handoffWaiting = false;
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.players) && saved.players.length === 4 && !saved.roundOver) {
      this.state = saved;
    } else {
      this.newRound(1, false);
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  promptPlayerCount() {
    this.ui.showModal(
      `
        <h2 class="modal-title">Okey — 4 Kişilik Masa</h2>
        <p class="modal-subtitle">Kaç gerçek oyuncu oynayacak? (Kalan koltuklar AI)</p>
        <div class="diff-list">
          <button class="diff-btn" data-hc="1" type="button"><span>1 Oyuncu</span><span class="diff-meta">+ 3 Yapay Zeka</span></button>
          <button class="diff-btn" data-hc="2" type="button"><span>2 Oyuncu (Sıralı)</span><span class="diff-meta">+ 2 Yapay Zeka</span></button>
          <button class="diff-btn" data-hc="3" type="button"><span>3 Oyuncu (Sıralı)</span><span class="diff-meta">+ 1 Yapay Zeka</span></button>
          <button class="diff-btn" data-hc="4" type="button"><span>4 Oyuncu (Sıralı)</span><span class="diff-meta">Tam Masa Pass & Play</span></button>
        </div>
        <div class="modal-actions"><button class="btn-secondary" data-close="1" type="button">İptal</button></div>
      `,
      (card, close) => {
        card.querySelectorAll('[data-hc]').forEach((b) =>
          b.addEventListener('click', () => {
            close();
            this.newRound(Number(b.dataset.hc), true);
          })
        );
        card.querySelector('[data-close]').addEventListener('click', close);
      }
    );
  }

  newRound(humanCount = this.state?.humanCount || 1, renderNow = true) {
    const deck = okBuildDeck();
    const indIdx = deck.findIndex((t) => !t.fake);
    const indicator = deck.splice(indIdx, 1)[0];
    const okeyDef = { color: indicator.color, hex: indicator.hex, num: (indicator.num % 13) + 1 };

    const players = [0, 1, 2, 3].map((i) => ({
      name: i < humanCount ? `Oyuncu ${i + 1}` : `Bot ${i + 1}`,
      isHuman: i < humanCount,
      rack: deck.splice(0, i === 0 ? 15 : 14),
      discard: null,
      score: this.state?.players?.[i]?.score || 0,
    }));

    this.state = {
      humanCount,
      deck,
      indicator,
      okeyDef,
      players,
      currentPlayer: 0,
      phase: 'discard', // Player 0 starts with 15 tiles
      roundOver: false,
      message: `${players[0].name} başlıyor! 1 taş seçip Yere At.`,
    };
    this.selectedIdx = null;
    this.handoffWaiting = false;
    this.sortRuns(false);
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.setHighScore(this.id, this.state.players[0].score);
    Storage.saveGameState(this.id, this.state);
  }

  get activePlayer() {
    return this.state.players[this.state.currentPlayer];
  }

  get leftPlayer() {
    return this.state.players[(this.state.currentPlayer + 3) % 4];
  }

  sortRuns(renderNow = true) {
    const order = { red: 0, black: 1, blue: 2, gold: 3, fake: 4 };
    this.activePlayer.rack.sort((a, b) => (order[a.color] - order[b.color]) || (a.num - b.num));
    okPackSlots(this.activePlayer);
    this.selectedIdx = null;
    if (renderNow) {
      this.ui.sound?.tap();
      this.save();
      this.render();
    }
  }

  sortSets() {
    const order = { red: 0, black: 1, blue: 2, gold: 3, fake: 4 };
    this.activePlayer.rack.sort((a, b) => (a.num - b.num) || (order[a.color] - order[b.color]));
    okPackSlots(this.activePlayer);
    this.selectedIdx = null;
    this.ui.sound?.tap();
    this.save();
    this.render();
  }

  drawFromDeck() {
    if (this.state.phase !== 'draw' || this.state.roundOver || this.handoffWaiting) return;
    if (!this.state.deck.length) {
      this.state.roundOver = true;
      this.ui.showResultModal({
        title: 'Deste Bitti — Berabere!',
        subtitle: 'Ortada çekilecek taş kalmadı.',
        primaryLabel: 'Yeni El',
        onPrimary: () => this.newRound(this.state.humanCount, true),
      });
      return;
    }
    this.activePlayer.rack.push(this.state.deck.pop());
    this.state.phase = 'discard';
    this.state.message = `${this.activePlayer.name}: Taş çektin, 1 taş at (veya Bitir!).`;
    this.ui.sound?.place();
    this.save();
    this.render();
  }

  drawFromLeft() {
    if (this.state.phase !== 'draw' || !this.leftPlayer.discard || this.state.roundOver || this.handoffWaiting) return;
    this.activePlayer.rack.push(this.leftPlayer.discard);
    this.leftPlayer.discard = null;
    this.state.phase = 'discard';
    this.state.message = `${this.activePlayer.name}: Soldaki taşı aldın, 1 taş at.`;
    this.ui.sound?.place();
    this.save();
    this.render();
  }

  discardSelected() {
    if (this.state.phase !== 'discard' || this.selectedIdx === null || this.state.roundOver || this.handoffWaiting) {
      this.ui.showToast('Önce ıstakadan atacağın taşı seç');
      return;
    }
    const [tile] = this.activePlayer.rack.splice(this.selectedIdx, 1);
    this.activePlayer.discard = tile;
    this.selectedIdx = null;
    this.ui.sound?.tap();
    this._advanceTurn();
  }

  tryFinish() {
    if (this.state.phase !== 'discard' || this.activePlayer.rack.length !== 15) {
      this.ui.showToast('Bitirmek için elinde 15 taş olmalı ve 1 taş seçmelisin');
      return;
    }
    const dropIdx = this.selectedIdx !== null ? this.selectedIdx : 14;
    const remaining = this.activePlayer.rack.filter((_, i) => i !== dropIdx);
    const check = okFindMelds(remaining, this.state.okeyDef);
    if (check.canWin) {
      this.state.roundOver = true;
      this.activePlayer.score += 100;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: `Tebrikler! ${this.activePlayer.name} Bitti!`,
        subtitle: check.pairWin && check.deadwood.length
          ? '7 çift ile bitirdin! +100 Puan'
          : 'Tüm 14 taş geçerli per/serilerden oluştu! +100 Puan',
        isWin: true,
        gameId: this.id,
        primaryLabel: 'Yeni El',
        onPrimary: () => this.newRound(this.state.humanCount, true),
      });
    } else {
      this.ui.sound?.error();
      this.ui.showToast(`Henüz bitmiyor: ${check.deadwood.length} taş boşta`);
    }
  }

  _advanceTurn() {
    let next = (this.state.currentPlayer + 1) % 4;
    while (!this.state.players[next].isHuman) {
      if (!this.state.deck.length) {
        this.state.roundOver = true;
        this.save();
        this.render();
        this.ui.showResultModal({
          title: 'Deste Bitti!',
          subtitle: 'Kazanan çıkmadı.',
          primaryLabel: 'Yeni El',
          onPrimary: () => this.newRound(this.state.humanCount, true),
        });
        return;
      }
      const bot = this.state.players[next];
      const left = this.state.players[(next + 3) % 4];
      // Take the neighbour's discard only if it improves the hand
      let tookLeft = false;
      if (left.discard) {
        const now = okFindMelds(bot.rack, this.state.okeyDef).used;
        const withLeft = okFindMelds([...bot.rack, left.discard], this.state.okeyDef).used;
        if (withLeft > now + 1 || okIsOkey(left.discard, this.state.okeyDef)) {
          bot.rack.push(left.discard);
          left.discard = null;
          tookLeft = true;
        }
      }
      if (!tookLeft) bot.rack.push(this.state.deck.pop());
      const choice = okBestDiscard(bot.rack, this.state.okeyDef);
      const idx = bot.rack.indexOf(choice.tile);
      const thrown = bot.rack.splice(idx >= 0 ? idx : 0, 1)[0];
      if (choice.win) {
        this.state.roundOver = true;
        bot.score += 100;
        this.save();
        this.render();
        this.ui.showResultModal({
          title: `${bot.name} Bitti!`,
          subtitle: 'Bu eli bot kazandı. Yeni elde şansını dene!',
          primaryLabel: 'Yeni El',
          onPrimary: () => this.newRound(this.state.humanCount, true),
        });
        return;
      }
      bot.discard = thrown;
      next = (next + 1) % 4;
    }

    this.state.currentPlayer = next;
    this.state.phase = 'draw';
    this.state.message = `Sıra ${this.activePlayer.name}’de! Ortadan veya soldan taş çek.`;
    this.handoffWaiting = this.state.humanCount > 1;
    this.save();
    this.render();
  }

  tapRackTile(idx) {
    if (this.handoffWaiting) return;
    this.selectedIdx = okTapSlot(this.activePlayer, idx, this.selectedIdx, OK_SLOTS);
    this.ui.sound?.tap();
    this.save();
    this.render();
  }

  _tileHTML(t) {
    if (!t) return `<div class="ok-tile empty">–</div>`;
    const isWild = okIsOkey(t, this.state.okeyDef);
    return `<div class="ok-tile ${isWild ? 'is-okey' : ''}" style="color:${t.hex}">
      <span>${t.fake ? '★' : t.num}</span>
      <span class="ok-dot" style="background:${t.hex}"></span>
    </div>`;
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SIRA</span><span class="hud-value" id="ok-turn">Oyuncu 1</span></div>
      <button class="hud-tag" id="ok-mode" type="button">1P+3AI ▾</button>
      <div class="hud-pill"><span class="hud-label">OKEY</span><span class="hud-value" id="ok-wild">-</span></div>
    `;
    this.hudEl.querySelector('#ok-mode').addEventListener('click', () => this.promptPlayerCount());

    this.stageEl.innerHTML = `
      <div class="ok-wrap">
        <div class="ok-seats" id="ok-seats"></div>
        <div class="ok-table">
          <div class="ok-pile-box">
            <span class="ok-lbl">SOL TAŞ</span>
            <button class="ok-pile-btn" id="ok-left" type="button"></button>
          </div>
          <div class="ok-pile-box">
            <span class="ok-lbl">ORTA DESTE</span>
            <button class="ok-pile-btn ok-deck-btn" id="ok-draw" type="button">ÇEK</button>
          </div>
          <div class="ok-pile-box">
            <span class="ok-lbl">GÖSTERGE</span>
            <div id="ok-ind"></div>
          </div>
        </div>
        <div class="ok-msg" id="ok-msg"></div>
        <div class="ok-rack" id="ok-rack"></div>
        <div class="ok-actions">
          <button class="btn-secondary" id="ok-sort-run" type="button">Seri Diz</button>
          <button class="btn-secondary" id="ok-sort-set" type="button">Per Diz</button>
          <button class="btn-primary" id="ok-discard" type="button">Yere At</button>
          <button class="btn-primary ok-win-btn" id="ok-finish" type="button">Bitir!</button>
        </div>
      </div>
    `;
    this.stageEl.querySelector('#ok-draw').addEventListener('click', () => this.drawFromDeck());
    this.stageEl.querySelector('#ok-left').addEventListener('click', () => this.drawFromLeft());
    this.stageEl.querySelector('#ok-sort-run').addEventListener('click', () => this.sortRuns(true));
    this.stageEl.querySelector('#ok-sort-set').addEventListener('click', () => this.sortSets());
    this.stageEl.querySelector('#ok-discard').addEventListener('click', () => this.discardSelected());
    this.stageEl.querySelector('#ok-finish').addEventListener('click', () => this.tryFinish());

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="ok-restart" type="button" title="Yeni El">${this.ui.toolbarIcons.restart}</button>
    `;
    this.toolbarEl.querySelector('#ok-restart').addEventListener('click', () => this.promptPlayerCount());
    enableDrag(this.stageEl, {
      source: '.ok-rack-btn:not(.empty)',
      hasSel: () => this.selectedIdx !== null,
      cancel: () => { this.selectedIdx = null; this.render(); },
      drop: (el) => el.closest('.ok-rack-btn') || el.closest('#ok-discard'),
    });
  }

  render() {
    this.hudEl.querySelector('#ok-turn').textContent = this.activePlayer.name;
    this.hudEl.querySelector('#ok-mode').textContent = `${this.state.humanCount}P+${4 - this.state.humanCount}AI ▾`;
    const wildEl = this.hudEl.querySelector('#ok-wild');
    wildEl.textContent = this.state.okeyDef.num;
    wildEl.style.color = this.state.okeyDef.hex;

    const seatsEl = this.stageEl.querySelector('#ok-seats');
    seatsEl.innerHTML = this.state.players
      .map(
        (p, i) =>
          `<div class="ok-seat ${i === this.state.currentPlayer ? 'active' : ''}">${p.name} (${p.rack.length})</div>`
      )
      .join('');

    this.stageEl.querySelector('#ok-msg').textContent = this.state.message;
    this.stageEl.querySelector('#ok-ind').innerHTML = this._tileHTML(this.state.indicator);
    this.stageEl.querySelector('#ok-left').innerHTML = this._tileHTML(this.leftPlayer.discard);
    this.stageEl.querySelector('#ok-draw').textContent = `ÇEK (${this.state.deck.length})`;

    const rackEl = this.stageEl.querySelector('#ok-rack');
    if (this.handoffWaiting) {
      rackEl.innerHTML = `<button class="btn-primary" id="ok-reveal-rack" type="button" style="grid-column:1/-1;padding:18px;">Sıra: ${this.activePlayer.name} — Istakayı Görmek İçin Dokun</button>`;
      rackEl.querySelector('#ok-reveal-rack').addEventListener('click', () => {
        this.handoffWaiting = false;
        this.ui.sound?.tap();
        this.render();
      });
      return;
    }

    rackEl.innerHTML = '';
    const p = this.activePlayer;
    okSyncSlots(p, OK_SLOTS).forEach((id, si) => {
      const rackIdx = id != null ? p.rack.findIndex((t) => t.id === id) : -1;
      const wrap = document.createElement('button');
      wrap.type = 'button';
      wrap.className = 'ok-rack-btn' + (rackIdx < 0 ? ' empty' : '') + (rackIdx >= 0 && this.selectedIdx === rackIdx ? ' selected' : '');
      wrap.innerHTML = rackIdx >= 0 ? this._tileHTML(p.rack[rackIdx]) : '<div class="ok-slot-empty"></div>';
      wrap.addEventListener('click', () => this.tapRackTile(si));
      rackEl.appendChild(wrap);
    });
  }
}
