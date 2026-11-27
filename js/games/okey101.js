import { Storage } from '../storage.js';

const OK101_COLORS = [
  { id: 'red', hex: '#e05a5a' },
  { id: 'black', hex: '#2b303a' },
  { id: 'blue', hex: '#3b82c4' },
  { id: 'gold', hex: '#d98a1c' },
];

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

function ok101Analyze(tiles, okeyDef) {
  const isOkey = (t) => !t.fake && t.color === okeyDef.color && t.num === okeyDef.num;
  const effNum = (t) => (t.fake ? okeyDef.num : t.num);
  const effCol = (t) => (t.fake ? okeyDef.color : t.color);

  const used = new Set();
  const melds = [];
  let totalPoints = 0;

  for (const col of OK101_COLORS) {
    const byNum = new Map();
    for (const t of tiles) {
      if (!isOkey(t) && effCol(t) === col.id && !used.has(t.id) && !byNum.has(effNum(t))) {
        byNum.set(effNum(t), t);
      }
    }
    const nums = [...byNum.keys()].sort((a, b) => a - b);
    let run = [];
    for (let i = 0; i < nums.length; i++) {
      if (run.length === 0 || nums[i] === run[run.length - 1] + 1) run.push(nums[i]);
      else {
        if (run.length >= 3) {
          const grp = run.map((n) => byNum.get(n));
          grp.forEach((g) => used.add(g.id));
          melds.push(grp);
          totalPoints += run.reduce((s, n) => s + n, 0);
        }
        run = [nums[i]];
      }
    }
    if (run.length >= 3) {
      const grp = run.map((n) => byNum.get(n));
      grp.forEach((g) => used.add(g.id));
      melds.push(grp);
      totalPoints += run.reduce((s, n) => s + n, 0);
    }
  }

  for (let n = 1; n <= 13; n++) {
    const cands = [];
    const seen = new Set();
    for (const t of tiles) {
      if (!isOkey(t) && effNum(t) === n && !used.has(t.id) && !seen.has(effCol(t))) {
        seen.add(effCol(t));
        cands.push(t);
      }
    }
    if (cands.length >= 3) {
      cands.forEach((g) => used.add(g.id));
      melds.push(cands);
      totalPoints += n * cands.length;
    }
  }

  const deadwood = tiles.filter((t) => !used.has(t.id));
  return { melds, deadwood, totalPoints };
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
      phase: 'discard',
      roundOver: false,
      message: `${players[0].name} başlıyor! 101+ puanla El Aç veya 1 taş at.`,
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

  sortRack(renderNow = true) {
    const order = { red: 0, black: 1, blue: 2, gold: 3, fake: 4 };
    this.activePlayer.rack.sort((a, b) => (order[a.color] - order[b.color]) || (a.num - b.num));
    this.selectedIdx = null;
    if (renderNow) {
      this.ui.sound?.tap();
      this.save();
      this.render();
    }
  }

  drawFromDeck() {
    if (this.state.phase !== 'draw' || this.state.roundOver || this.handoffWaiting) return;
    if (!this.state.deck.length) {
      this._finishRoundByDeck();
      return;
    }
    this.activePlayer.rack.push(this.state.deck.pop());
    this.state.phase = 'discard';
    this.state.message = `${this.activePlayer.name}: Taş çektin, 101+ varsa El Aç veya 1 taş at.`;
    this.ui.sound?.place();
    this.save();
    this.render();
  }

  openHand() {
    if (this.state.phase !== 'discard' || this.state.roundOver || this.handoffWaiting) return;
    const p = this.activePlayer;
    const analysis = ok101Analyze(p.rack, this.state.okeyDef);
    if (!p.opened && analysis.totalPoints < 101) {
      this.ui.sound?.error();
      this.ui.showToast(`El açmak için en az 101 puan gerekir (Mevcut: ${analysis.totalPoints})`);
      return;
    }
    if (analysis.melds.length === 0) {
      this.ui.showToast('Açılacak geçerli per/seri bulunamadı');
      return;
    }
    const openedIds = new Set(analysis.melds.flat().map((t) => t.id));
    this.state.tableMelds.push(...analysis.melds);
    p.rack = p.rack.filter((t) => !openedIds.has(t.id));
    p.opened = true;
    this.selectedIdx = null;
    this.ui.sound?.clear(2);
    this.ui.showToast(`${p.name} yere ${analysis.totalPoints} puanlık el açtı!`);

    if (p.rack.length <= 1) {
      this.state.roundOver = true;
      p.penalty -= 101;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: `${p.name} Kazandı! (-101 Ceza)`,
        subtitle: `Toplam Ceza Puanı: ${p.penalty}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: 'Yeni El',
        onPrimary: () => this.newRound(this.state.humanCount, true),
      });
      return;
    }
    this.save();
    this.render();
  }

  discardSelected() {
    if (this.state.phase !== 'discard' || this.selectedIdx === null || this.state.roundOver || this.handoffWaiting) {
      this.ui.showToast('Önce ıstakadan atacağın taşı seç');
      return;
    }
    const p = this.activePlayer;
    p.rack.splice(this.selectedIdx, 1);
    this.selectedIdx = null;
    this.ui.sound?.tap();

    if (p.rack.length === 0) {
      this.state.roundOver = true;
      p.penalty -= 101;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: `${p.name} 101 Okey Bittin!`,
        subtitle: `Toplam Ceza: ${p.penalty}`,
        isWin: true,
        gameId: this.id,
        primaryLabel: 'Yeni El',
        onPrimary: () => this.newRound(this.state.humanCount, true),
      });
      return;
    }

    let next = (this.state.currentPlayer + 1) % 4;
    while (!this.state.players[next].isHuman) {
      if (!this.state.deck.length) {
        this._finishRoundByDeck();
        return;
      }
      const bot = this.state.players[next];
      bot.rack.push(this.state.deck.pop());
      bot.rack.pop();
      next = (next + 1) % 4;
    }
    this.state.currentPlayer = next;
    this.state.phase = 'draw';
    this.state.message = `Sıra ${this.activePlayer.name}’de! Ortadan taş çek.`;
    this.handoffWaiting = this.state.humanCount > 1;
    this.save();
    this.render();
  }

  _finishRoundByDeck() {
    for (const p of this.state.players) {
      const remPts = p.rack.reduce((s, t) => s + (t.fake ? this.state.okeyDef.num : t.num), 0);
      p.penalty += p.opened ? remPts : 202;
    }
    this.state.roundOver = true;
    this.save();
    this.render();
    this.ui.showResultModal({
      title: 'Deste Bitti!',
      subtitle: this.state.players.map((p) => `${p.name}: ${p.penalty}`).join(' • '),
      primaryLabel: 'Yeni El',
      onPrimary: () => this.newRound(this.state.humanCount, true),
    });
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
          <button class="btn-secondary" id="o101-sort" type="button">Sırala</button>
          <button class="btn-primary ok-win-btn" id="o101-open" type="button">El Aç (101+)</button>
          <button class="btn-primary" id="o101-drop" type="button">Yere At</button>
        </div>
      </div>
    `;
    this.stageEl.querySelector('#o101-draw').addEventListener('click', () => this.drawFromDeck());
    this.stageEl.querySelector('#o101-sort').addEventListener('click', () => this.sortRack(true));
    this.stageEl.querySelector('#o101-open').addEventListener('click', () => this.openHand());
    this.stageEl.querySelector('#o101-drop').addEventListener('click', () => this.discardSelected());

    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="o101-restart" type="button" title="Yeni El">${this.ui.toolbarIcons.restart}</button>
    `;
    this.toolbarEl.querySelector('#o101-restart').addEventListener('click', () => this.promptPlayerCount());
  }

  render() {
    const p = this.activePlayer;
    const analysis = ok101Analyze(p.rack, this.state.okeyDef);
    this.hudEl.querySelector('#o101-pts').textContent = p.opened
      ? `Açık (+${analysis.totalPoints})`
      : `${analysis.totalPoints}/101`;
    this.hudEl.querySelector('#o101-mode').textContent = `${this.state.humanCount}P+${4 - this.state.humanCount}AI ▾`;
    this.hudEl.querySelector('#o101-pen').textContent = p.penalty;
    this.stageEl.querySelector('#o101-msg').textContent = this.state.message;
    this.stageEl.querySelector('#o101-draw').textContent = `Taş Çek (${this.state.deck.length})`;

    this.stageEl.querySelector('#o101-seats').innerHTML = this.state.players
      .map((pl, i) => `<div class="ok-seat ${i === this.state.currentPlayer ? 'active' : ''}">${pl.name} (${pl.rack.length})</div>`)
      .join('');

    const tbl = this.stageEl.querySelector('#o101-table');
    if (this.state.tableMelds.length === 0) {
      tbl.innerHTML = `<span class="o101-empty-lbl">Yerde açık el yok • Okey: <b style="color:${this.state.okeyDef.hex}">${this.state.okeyDef.num}</b></span>`;
    } else {
      tbl.innerHTML = this.state.tableMelds
        .map((grp) => `<div class="o101-meld">${grp.map((t) => `<span style="color:${t.hex}">${t.fake ? '★' : t.num}</span>`).join('')}</div>`)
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
    p.rack.forEach((tile, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ok-rack-btn' + (this.selectedIdx === idx ? ' selected' : '');
      btn.innerHTML = `<div class="ok-tile compact" style="color:${tile.hex}"><span>${tile.fake ? '★' : tile.num}</span></div>`;
      btn.addEventListener('click', () => {
        if (this.selectedIdx === null) this.selectedIdx = idx;
        else if (this.selectedIdx === idx) this.selectedIdx = null;
        else {
          const tmp = p.rack[this.selectedIdx];
          p.rack[this.selectedIdx] = p.rack[idx];
          p.rack[idx] = tmp;
          this.selectedIdx = null;
          this.save();
        }
        this.ui.sound?.tap();
        this.render();
      });
      rackEl.appendChild(btn);
    });
  }
}
