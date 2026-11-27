import { Storage } from '../storage.js';

const BJ_SUITS = [
  { sym: '♠', color: 'black' },
  { sym: '♥', color: 'red' },
  { sym: '♣', color: 'black' },
  { sym: '♦', color: 'red' },
];
const BJ_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function bjCreateShoe() {
  const shoe = [];
  for (let d = 0; d < 4; d++) {
    for (const s of BJ_SUITS) {
      for (const r of BJ_RANKS) {
        const val = r === 'A' ? 11 : ['J', 'Q', 'K'].includes(r) ? 10 : Number(r);
        shoe.push({ rank: r, sym: s.sym, color: s.color, val });
      }
    }
  }
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  return shoe;
}

function bjHandTotal(cards) {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += c.val;
    if (c.rank === 'A') aces++;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

export class BlackjackGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'blackjack';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
  }

  init() {
    const saved = Storage.loadGameState(this.id);
    if (saved && typeof saved.chips === 'number') {
      this.state = saved;
    } else {
      this.state = {
        chips: 1000,
        bet: 50,
        shoe: bjCreateShoe(),
        player: [],
        dealer: [],
        phase: 'bet', // bet | playing | settled
        message: 'Bahsini seç ve Dağıt’a dokun',
      };
    }
    this.buildDOM();
    this.render();
  }

  destroy() {}

  save() {
    Storage.setHighScore(this.id, this.state.chips);
    Storage.saveGameState(this.id, this.state);
  }

  _draw() {
    if (this.state.shoe.length < 24) this.state.shoe = bjCreateShoe();
    return this.state.shoe.pop();
  }

  setBet(amount) {
    if (this.state.phase === 'playing') return;
    this.state.bet = Math.min(this.state.chips || 50, amount);
    this.ui.sound?.tap();
    this.save();
    this.render();
  }

  deal() {
    if (this.state.chips < 10) {
      this.state.chips = 1000;
      this.ui.showToast('Kasa yenilendi: 1000 Fiş!');
    }
    const bet = Math.min(this.state.bet, this.state.chips);
    this.state.bet = Math.max(10, bet);
    this.state.chips -= this.state.bet;
    this.state.player = [this._draw(), this._draw()];
    this.state.dealer = [this._draw(), this._draw()];
    this.state.phase = 'playing';
    this.state.message = 'Kart Çek, Kal veya İkiye Katla';
    this.ui.sound?.place();

    const pTotal = bjHandTotal(this.state.player);
    if (pTotal === 21) {
      this._settle(true);
      return;
    }
    this.save();
    this.render();
  }

  hit() {
    if (this.state.phase !== 'playing') return;
    this.state.player.push(this._draw());
    this.ui.sound?.place();
    const pTotal = bjHandTotal(this.state.player);
    if (pTotal >= 21) {
      this._settle(false);
    } else {
      this.save();
      this.render();
    }
  }

  doubleDown() {
    if (this.state.phase !== 'playing' || this.state.player.length !== 2) return;
    if (this.state.chips < this.state.bet) {
      this.ui.showToast('İkiye katlamak için yeterli fiş yok');
      return;
    }
    this.state.chips -= this.state.bet;
    this.state.bet *= 2;
    this.state.player.push(this._draw());
    this.ui.sound?.place();
    this._settle(false);
  }

  stand() {
    if (this.state.phase !== 'playing') return;
    this._settle(false);
  }

  _settle(isNaturalBJ) {
    const pTotal = bjHandTotal(this.state.player);
    if (pTotal <= 21) {
      while (bjHandTotal(this.state.dealer) < 17) {
        this.state.dealer.push(this._draw());
      }
    }
    const dTotal = bjHandTotal(this.state.dealer);
    this.state.phase = 'settled';

    if (pTotal > 21) {
      this.state.message = `21'i Aştın (${pTotal})! Kasa Kazandı.`;
      this.ui.sound?.lose();
    } else if (isNaturalBJ && dTotal !== 21) {
      const winAmt = Math.floor(this.state.bet * 2.5);
      this.state.chips += winAmt;
      this.state.message = `BLACKJACK! +${winAmt - this.state.bet} Fiş!`;
      Storage.recordWin(this.id);
      this.ui.sound?.win();
    } else if (dTotal > 21 || pTotal > dTotal) {
      this.state.chips += this.state.bet * 2;
      this.state.message = `Kazandın! (${pTotal} vs ${dTotal}) +${this.state.bet} Fiş`;
      Storage.recordWin(this.id);
      this.ui.sound?.win();
    } else if (pTotal === dTotal) {
      this.state.chips += this.state.bet;
      this.state.message = `Berabere (${pTotal}) — Bahis İade`;
      this.ui.sound?.tap();
    } else {
      this.state.message = `Kasa Kazandı (${dTotal} vs ${pTotal})`;
      this.ui.sound?.lose();
    }
    this.save();
    this.render();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">FİŞ</span><span class="hud-value" id="bj-chips">1000</span></div>
      <div class="hud-pill"><span class="hud-label">BAHİS</span><span class="hud-value" id="bj-bet">50</span></div>
      <div class="hud-pill"><span class="hud-label">REKOR</span><span class="hud-value" id="bj-best">1000</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="bj-wrap">
        <div class="bj-zone">
          <div class="bj-zone-label">KASA <span id="bj-d-score"></span></div>
          <div class="bj-cards" id="bj-dealer"></div>
        </div>
        <div class="bj-msg" id="bj-msg"></div>
        <div class="bj-zone">
          <div class="bj-zone-label">SEN <span id="bj-p-score"></span></div>
          <div class="bj-cards" id="bj-player"></div>
        </div>
        <div class="bj-controls" id="bj-controls"></div>
      </div>
    `;
    this.toolbarEl.innerHTML = `
      <button class="tool-btn" id="bj-reset" type="button" title="Kasayı Sıfırla">${this.ui.toolbarIcons.restart}</button>
    `;
    this.toolbarEl.querySelector('#bj-reset').addEventListener('click', () => {
      this.state.chips = 1000;
      this.state.bet = 50;
      this.state.phase = 'bet';
      this.state.player = [];
      this.state.dealer = [];
      this.state.message = 'Kasa 1000 Fiş olarak sıfırlandı';
      this.save();
      this.render();
    });
  }

  _cardHTML(card, hidden = false) {
    if (hidden) return `<div class="bj-card back">?</div>`;
    return `<div class="bj-card suit-${card.color}"><span>${card.rank}</span><span>${card.sym}</span></div>`;
  }

  render() {
    this.hudEl.querySelector('#bj-chips').textContent = this.state.chips;
    this.hudEl.querySelector('#bj-bet').textContent = this.state.bet;
    this.hudEl.querySelector('#bj-best').textContent = Math.max(this.state.chips, Storage.getHighScore(this.id));
    this.stageEl.querySelector('#bj-msg').textContent = this.state.message;

    const hideDealerHole = this.state.phase === 'playing';
    this.stageEl.querySelector('#bj-dealer').innerHTML = this.state.dealer
      .map((c, i) => this._cardHTML(c, hideDealerHole && i === 1))
      .join('');
    this.stageEl.querySelector('#bj-player').innerHTML = this.state.player
      .map((c) => this._cardHTML(c, false))
      .join('');

    this.stageEl.querySelector('#bj-d-score').textContent =
      this.state.dealer.length === 0
        ? ''
        : hideDealerHole
        ? `(${this.state.dealer[0].val}+?)`
        : `(${bjHandTotal(this.state.dealer)})`;
    this.stageEl.querySelector('#bj-p-score').textContent =
      this.state.player.length === 0 ? '' : `(${bjHandTotal(this.state.player)})`;

    const ctrl = this.stageEl.querySelector('#bj-controls');
    if (this.state.phase === 'playing') {
      ctrl.innerHTML = `
        <button class="btn-primary" id="bj-hit" type="button">Kart Çek</button>
        <button class="btn-secondary" id="bj-stand" type="button">Kal</button>
        ${this.state.player.length === 2 ? `<button class="btn-secondary" id="bj-dbl" type="button">2× Katla</button>` : ''}
      `;
      ctrl.querySelector('#bj-hit').addEventListener('click', () => this.hit());
      ctrl.querySelector('#bj-stand').addEventListener('click', () => this.stand());
      const dbl = ctrl.querySelector('#bj-dbl');
      if (dbl) dbl.addEventListener('click', () => this.doubleDown());
    } else {
      ctrl.innerHTML = `
        <div class="bj-chips-row">
          ${[10, 25, 50, 100].map((v) => `<button class="hud-tag ${this.state.bet === v ? 'active-chip' : ''}" data-b="${v}" type="button">${v}</button>`).join('')}
        </div>
        <button class="btn-primary" id="bj-deal" type="button">${this.state.chips < 10 ? '1000 Fiş Al & Dağıt' : 'Kart Dağıt'}</button>
      `;
      ctrl.querySelectorAll('[data-b]').forEach((b) =>
        b.addEventListener('click', () => this.setBet(Number(b.dataset.b)))
      );
      ctrl.querySelector('#bj-deal').addEventListener('click', () => this.deal());
    }
  }
}
