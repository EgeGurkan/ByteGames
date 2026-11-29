import { Storage } from '../storage.js';
import { enableDrag, lastOf } from '../drag.js';
import { okSolve, okPairs, okCheckMeld, okTileValue, okFaceValue, okSortMeld, okSyncSlots, okPackSlots, okTapSlot } from './okey-rules.js';

const OK101_COLORS = [
  { id: 'red', hex: '#e05a5a' },
  { id: 'black', hex: '#2b303a' },
  { id: 'blue', hex: '#3b82c4' },
  { id: 'gold', hex: '#d98a1c' },
];
const OK101_OPEN_POINTS = 101;
const OK101_OPEN_PAIRS = 5;
const OK101_SLOTS = 30;

function ok101Deck() {
  const deck = [];
  let uid = 1;
  for (let copy = 0; copy < 2; copy++) {
    for (const col of OK101_COLORS) {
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

export class Okey101Game {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'okey101';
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
      // Migrate old saves: melds were plain arrays
      this.state.tableMelds = (this.state.tableMelds || []).map((m) => (Array.isArray(m) ? { tiles: m, pair: false } : m));
      for (const p of this.state.players) if (p.discard === undefined) p.discard = null;
      if (this.state.mustUse === undefined) this.state.mustUse = null;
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
        <h2 class="modal-title">101 Okey — 4 Kişilik Masa</h2>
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
    const deck = ok101Deck();
    const indIdx = deck.findIndex((t) => !t.fake);
    const indicator = deck.splice(indIdx, 1)[0];
    const okeyDef = { color: indicator.color, hex: indicator.hex, num: (indicator.num % 13) + 1 };

    const players = [0, 1, 2, 3].map((i) => ({
      name: i < humanCount ? `Oyuncu ${i + 1}` : `Bot ${i + 1}`,
      isHuman: i < humanCount,
      rack: deck.splice(0, i === 0 ? 22 : 21),
      opened: false,
      openedPairs: false,
      discard: null,
      penalty: this.state?.players?.[i]?.penalty || 0,
    }));

    this.state = {
      humanCount,
      deck,
      indicator,
      okeyDef,
      players,
      currentPlayer: 0,
      tableMelds: [],
      mustUse: null, // id of a tile taken from the left that must be played this turn
      phase: 'discard',
      roundOver: false,
      message: `${players[0].name} başlıyor! 101+ puan veya 5 çiftle El Aç, ya da 1 taş at.`,
    };
    this.selectedIdx = null;
    this.handoffWaiting = false;
    this.sortRack(false);
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.saveGameState(this.id, this.state);
  }

  get activePlayer() {
    return this.state.players[this.state.currentPlayer];
  }

  get leftPlayer() {
    return this.state.players[(this.state.currentPlayer + 3) % 4];
  }

  sortRack(renderNow = true) {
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

  _busy() {
    return this.state.roundOver || this.handoffWaiting;
  }

  drawFromDeck() {
    if (this.state.phase !== 'draw' || this._busy()) return;
    if (!this.state.deck.length) {
      this._finishRound(null);
      return;
    }
    this.activePlayer.rack.push(this.state.deck.pop());
    this.state.phase = 'discard';
    this.state.message = `${this.activePlayer.name}: Taş çektin. El Aç / İşle veya 1 taş at.`;
    this.ui.sound?.place();
    this.save();
    this.render();
  }

  // The left neighbour's discard may only be taken if it is played the same turn
  drawFromLeft() {
    if (this.state.phase !== 'draw' || this._busy()) return;
    const tile = this.leftPlayer.discard;
    if (!tile) return;
    const p = this.activePlayer;
    if (!p.opened) {
      const pts = okSolve([...p.rack, tile], this.state.okeyDef, 'points').points;
      if (pts < OK101_OPEN_POINTS) {
        this.ui.showToast('Yandan taş almak için o taşla 101+ açabilmelisin');
        return;
      }
    }
    p.rack.push(tile);
    this.leftPlayer.discard = null;
    this.state.mustUse = tile.id;
    this.state.phase = 'discard';
    this.state.message = `${p.name}: Yandan aldığın taşı bu elde kullanmalısın (El Aç / İşle).`;
    this.ui.sound?.place();
    this.save();
    this.render();
  }

  // Lay melds from the rack onto the table. Returns the number of tiles laid.
  _layMelds(p, { keepOne = true } = {}) {
    const def = this.state.okeyDef;
    let laid = 0;
    if (p.openedPairs) {
      const { pairs } = okPairs(p.rack, def);
      for (const pair of pairs) {
        if (keepOne && p.rack.length - 2 < 1) break;
        this._moveToTable(p, pair, true);
        laid += 2;
      }
      return laid;
    }
    const res = okSolve(p.rack, def, 'count');
    for (const grp of res.melds) {
      if (keepOne && p.rack.length - grp.length < 1) continue;
      this._moveToTable(p, grp, false);
      laid += grp.length;
    }
    return laid;
  }

  _moveToTable(p, tiles, pair) {
    const ids = new Set(tiles.map((t) => t.id));
    p.rack = p.rack.filter((t) => !ids.has(t.id));
    this.state.tableMelds.push({ tiles: [...tiles], pair });
    if (this.state.mustUse && ids.has(this.state.mustUse)) this.state.mustUse = null;
  }

  openHand() {
    if (this.state.phase !== 'discard' || this._busy()) return;
    const p = this.activePlayer;
    const def = this.state.okeyDef;

    if (!p.opened) {
      const best = okSolve(p.rack, def, 'points');
      const { pairs } = okPairs(p.rack, def);
      if (best.points >= OK101_OPEN_POINTS) {
        p.opened = true;
        // Lay the point-maximising melds, but always keep one tile to discard
        let laid = 0;
        for (const grp of best.melds) {
          if (p.rack.length - grp.length < 1) continue;
          this._moveToTable(p, grp, false);
          laid += grp.length;
        }
        this.ui.showToast(`${p.name} ${best.points} puanla el açtı!`);
      } else if (pairs.length >= OK101_OPEN_PAIRS) {
        p.opened = true;
        p.openedPairs = true;
        this._layMelds(p);
        this.ui.showToast(`${p.name} ${pairs.length} çiftle el açtı!`);
      } else {
        this.ui.sound?.error();
        this.ui.showToast(`Açmak için 101 puan (şu an ${best.points}) veya 5 çift (şu an ${pairs.length}) gerekir`);
        return;
      }
    } else {
      const laid = this._layMelds(p);
      if (!laid) {
        this.ui.showToast(p.openedPairs ? 'İndirilecek yeni çift yok' : 'İndirilecek yeni per/seri yok — taşı seçip İşle');
        return;
      }
    }
    this.selectedIdx = null;
    this.ui.sound?.clear(2);
    this.save();
    this.render();
  }

  // Add one tile to a meld on the table (işleme). Returns true on success.
  _tryAttach(p, tile) {
    for (const meld of this.state.tableMelds) {
      if (meld.pair) continue;
      if (okCheckMeld([...meld.tiles, tile], this.state.okeyDef).ok) {
        meld.tiles.push(tile);
        okSortMeld(meld.tiles, this.state.okeyDef);
        p.rack = p.rack.filter((t) => t.id !== tile.id);
        if (this.state.mustUse === tile.id) this.state.mustUse = null;
        return true;
      }
    }
    return false;
  }

  attachSelected() {
    if (this.state.phase !== 'discard' || this._busy()) return;
    const p = this.activePlayer;
    if (!p.opened) {
      this.ui.showToast('İşlemek için önce elini açmalısın');
      return;
    }
    if (this.selectedIdx === null) {
      this.ui.showToast('İşlemek için ıstakadan bir taş seç');
      return;
    }
    if (p.rack.length <= 1) {
      this.ui.showToast('Son taşını yere atarak bitirmelisin');
      return;
    }
    const tile = p.rack[this.selectedIdx];
    if (!this._tryAttach(p, tile)) {
      this.ui.sound?.error();
      this.ui.showToast('Bu taş yerdeki hiçbir per/seriye uymuyor');
      return;
    }
    this.selectedIdx = null;
    this.ui.sound?.place();
    this.save();
    this.render();
  }

  discardSelected() {
    if (this.state.phase !== 'discard' || this.selectedIdx === null || this._busy()) {
      this.ui.showToast('Önce ıstakadan atacağın taşı seç');
      return;
    }
    const p = this.activePlayer;
    if (this.state.mustUse && p.rack.some((t) => t.id === this.state.mustUse)) {
      this.ui.showToast('Yandan aldığın taşı kullanmadan taş atamazsın');
      return;
    }
    const [tile] = p.rack.splice(this.selectedIdx, 1);
    p.discard = tile;
    this.selectedIdx = null;
    this.ui.sound?.tap();

    if (p.rack.length === 0) {
      this._finishRound(p);
      return;
    }
    this._advance();
  }

  _advance() {
    let next = (this.state.currentPlayer + 1) % 4;
    while (!this.state.players[next].isHuman) {
      this.state.currentPlayer = next;
      if (this._botTurn(this.state.players[next])) return;
      next = (next + 1) % 4;
    }
    this.state.currentPlayer = next;
    this.state.phase = 'draw';
    this.state.mustUse = null;
    this.state.message = `Sıra ${this.activePlayer.name}’de! Ortadan veya yandan taş çek.`;
    this.handoffWaiting = this.state.humanCount > 1;
    this.save();
    this.render();
  }

  // Plays a whole bot turn. Returns true when the round ended.
  _botTurn(bot) {
    const def = this.state.okeyDef;
    const left = this.state.players[(this.state.currentPlayer + 3) % 4];

    // Draw: take the left tile if it can be played right away
    let took = false;
    if (left.discard) {
      const t = left.discard;
      const canAttach = bot.opened && !bot.openedPairs &&
        this.state.tableMelds.some((m) => !m.pair && okCheckMeld([...m.tiles, t], def).ok);
      const canOpen = !bot.opened && okSolve([...bot.rack, t], def, 'points').points >= OK101_OPEN_POINTS;
      if (canAttach || canOpen) {
        bot.rack.push(t);
        left.discard = null;
        took = true;
      }
    }
    if (!took) {
      if (!this.state.deck.length) {
        this._finishRound(null);
        return true;
      }
      bot.rack.push(this.state.deck.pop());
    }

    // Open
    if (!bot.opened) {
      const best = okSolve(bot.rack, def, 'points');
      if (best.points >= OK101_OPEN_POINTS) {
        bot.opened = true;
        for (const grp of best.melds) {
          if (bot.rack.length - grp.length >= 1) this._moveToTable(bot, grp, false);
        }
      } else if (okPairs(bot.rack, def).pairs.length >= OK101_OPEN_PAIRS) {
        bot.opened = true;
        bot.openedPairs = true;
        this._layMelds(bot);
      }
    } else {
      this._layMelds(bot);
    }

    // Attach (işle) whatever fits, keeping one tile to discard
    if (bot.opened && !bot.openedPairs) {
      let progress = true;
      while (progress && bot.rack.length > 1) {
        progress = false;
        for (const t of [...bot.rack]) {
          if (bot.rack.length <= 1) break;
          if (this._tryAttach(bot, t)) progress = true;
        }
      }
    }
    this.state.mustUse = null;

    // Discard: highest-value tile that is not part of a meld; never a joker if avoidable
    const res = okSolve(bot.rack, def, 'count');
    const pool = res.deadwood.length ? res.deadwood : bot.rack;
    const ranked = [...pool].sort((a, b) => {
      const wa = okTileValue(a, def).wild ? -1 : okFaceValue(a, def);
      const wb = okTileValue(b, def).wild ? -1 : okFaceValue(b, def);
      return wb - wa;
    });
    const drop = ranked[0];
    bot.rack = bot.rack.filter((t) => t.id !== drop.id);
    bot.discard = drop;
    if (bot.rack.length === 0) {
      this._finishRound(bot);
      return true;
    }
    return false;
  }

  _rackPenalty(p) {
    if (!p.opened) return 202;
    const pts = p.rack.reduce((s, t) => s + okFaceValue(t, this.state.okeyDef), 0);
    return p.openedPairs ? pts * 2 : pts;
  }

  _finishRound(winner) {
    const lines = [];
    for (const p of this.state.players) {
      const pen = p === winner ? -101 : this._rackPenalty(p);
      p.penalty += pen;
      lines.push(`${p.name}: ${pen > 0 ? '+' : ''}${pen} (Toplam ${p.penalty})`);
    }
    this.state.roundOver = true;
    this.save();
    this.render();
    this.ui.showResultModal({
      title: winner ? `${winner.name} Bitti!` : 'Deste Bitti!',
      subtitle: lines.join(' • '),
      isWin: !!winner && winner.isHuman,
      gameId: winner?.isHuman ? this.id : null,
      primaryLabel: 'Yeni El',
      onPrimary: () => this.newRound(this.state.humanCount, true),
    });
  }

  _tileSpan(t) {
    const wild = okTileValue(t, this.state.okeyDef).wild;
    return `<span style="color:${t.hex}${wild ? ';text-decoration:underline;font-weight:900' : ''}">${t.fake ? '★' : t.num}</span>`;
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">EL PUANI</span><span class="hud-value" id="o101-pts">0/101</span></div>
      <button class="hud-tag" id="o101-mode" type="button">1P+3AI ▾</button>
      <div class="hud-pill"><span class="hud-label">CEZA</span><span class="hud-value" id="o101-pen">0</span></div>
    `;
    this.hudEl.querySelector('#o101-mode').addEventListener('click', () => this.promptPlayerCount());

    this.stageEl.innerHTML = `
      <div class="ok-wrap">
        <div class="ok-seats" id="o101-seats"></div>
        <div class="o101-table" id="o101-table"></div>
        <div class="ok-msg" id="o101-msg"></div>
        <div class="ok-rack o101-rack" id="o101-rack"></div>
        <div class="ok-actions">
          <button class="btn-secondary" id="o101-draw" type="button">Taş Çek</button>
          <button class="btn-secondary" id="o101-left" type="button">Yandan Al</button>
          <button class="btn-secondary" id="o101-sort" type="button">Sırala</button>
          <button class="btn-primary ok-win-btn" id="o101-open" type="button">El Aç</button>
          <button class="btn-secondary" id="o101-attach" type="button">İşle</button>
          <button class="btn-primary" id="o101-drop" type="button">Yere At</button>
        </div>
      </div>
    `;
    this.stageEl.querySelector('#o101-draw').addEventListener('click', () => this.drawFromDeck());
    this.stageEl.querySelector('#o101-left').addEventListener('click', () => this.drawFromLeft());
    this.stageEl.querySelector('#o101-sort').addEventListener('click', () => this.sortRack(true));
    this.stageEl.querySelector('#o101-open').addEventListener('click', () => this.openHand());
    this.stageEl.querySelector('#o101-attach').addEventListener('click', () => this.attachSelected());
    this.stageEl.querySelector('#o101-drop').addEventListener('click', () => this.discardSelected());

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="o101-restart" type="button" title="Yeni El">${this.ui.toolbarIcons.restart}</button>
    `;
    this.toolbarEl.querySelector('#o101-restart').addEventListener('click', () => this.promptPlayerCount());
    enableDrag(this.stageEl, {
      source: '.ok-rack-btn:not(.empty)',
      hasSel: () => this.selectedIdx !== null,
      cancel: () => { this.selectedIdx = null; this.render(); },
      drop: (el) =>
        el.closest('.ok-rack-btn') ||
        el.closest('#o101-drop') ||
        (el.closest('.o101-table') && this.stageEl.querySelector('#o101-attach')),
    });
  }

  render() {
    const p = this.activePlayer;
    const def = this.state.okeyDef;
    const best = okSolve(p.rack, def, 'points');
    const pairCount = okPairs(p.rack, def).pairs.length;
    this.hudEl.querySelector('#o101-pts').textContent = p.opened
      ? p.openedPairs ? 'Çift Açık' : 'Açık'
      : `${best.points}/101 • ${pairCount}Ç`;
    this.hudEl.querySelector('#o101-mode').textContent = `${this.state.humanCount}P+${4 - this.state.humanCount}AI ▾`;
    this.hudEl.querySelector('#o101-pen').textContent = p.penalty;
    this.stageEl.querySelector('#o101-msg').textContent = this.state.message;
    this.stageEl.querySelector('#o101-draw').textContent = `Taş Çek (${this.state.deck.length})`;
    const leftTile = this.leftPlayer.discard;
    const leftBtn = this.stageEl.querySelector('#o101-left');
    leftBtn.innerHTML = leftTile ? `Yandan Al: ${this._tileSpan(leftTile)}` : 'Yandan Al';
    leftBtn.disabled = !leftTile || this.state.phase !== 'draw';
    this.stageEl.querySelector('#o101-draw').disabled = this.state.phase !== 'draw';
    this.stageEl.querySelector('#o101-attach').disabled = !p.opened || p.openedPairs || this.state.phase !== 'discard';
    this.stageEl.querySelector('#o101-open').textContent = p.opened ? 'Per İndir' : 'El Aç (101+ / 5 Çift)';

    this.stageEl.querySelector('#o101-seats').innerHTML = this.state.players
      .map(
        (pl, i) =>
          `<div class="ok-seat ${i === this.state.currentPlayer ? 'active' : ''}">${pl.name} (${pl.rack.length})${pl.opened ? ' ✓' : ''} • ${pl.penalty}</div>`
      )
      .join('');

    const tbl = this.stageEl.querySelector('#o101-table');
    if (this.state.tableMelds.length === 0) {
      tbl.innerHTML = `<span class="o101-empty-lbl">Yerde açık el yok • Gösterge: <b style="color:${this.state.indicator.hex}">${this.state.indicator.num}</b> • Okey: <b style="color:${def.hex}">${def.num}</b></span>`;
    } else {
      tbl.innerHTML = this.state.tableMelds
        .map((m) => `<div class="o101-meld">${m.tiles.map((t) => this._tileSpan(t)).join('')}</div>`)
        .join('');
    }

    const rackEl = this.stageEl.querySelector('#o101-rack');
    if (this.handoffWaiting) {
      rackEl.innerHTML = `<button class="btn-primary" id="o101-reveal" type="button" style="grid-column:1/-1;padding:18px;">Sıra: ${p.name} — Istakayı Görmek İçin Dokun</button>`;
      rackEl.querySelector('#o101-reveal').addEventListener('click', () => {
        this.handoffWaiting = false;
        this.ui.sound?.tap();
        this.render();
      });
      return;
    }

    rackEl.innerHTML = '';
    okSyncSlots(p, OK101_SLOTS).forEach((id, si) => {
      const idx = id != null ? p.rack.findIndex((t) => t.id === id) : -1;
      const btn = document.createElement('button');
      btn.type = 'button';
      if (idx < 0) {
        btn.className = 'ok-rack-btn empty';
        btn.innerHTML = '<div class="ok-slot-empty compact"></div>';
      } else {
        const tile = p.rack[idx];
        const wild = okTileValue(tile, def).wild;
        btn.className = 'ok-rack-btn' + (this.selectedIdx === idx ? ' selected' : '');
        btn.innerHTML = `<div class="ok-tile compact${wild ? ' is-okey' : ''}" style="color:${tile.hex}"><span>${tile.fake ? '★' : tile.num}</span></div>`;
      }
      btn.addEventListener('click', () => {
        this.selectedIdx = okTapSlot(p, si, this.selectedIdx, OK101_SLOTS);
        this.ui.sound?.tap();
        this.save();
        this.render();
      });
      rackEl.appendChild(btn);
    });
  }
}
