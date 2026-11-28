import { Storage } from '../storage.js';

const BJ_SUITS = [
  { sym: '♠', color: 'black' },
  { sym: '♥', color: 'red' },
  { sym: '♣', color: 'black' },
  { sym: '♦', color: 'red' },
];
const BJ_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const BJ_MAX_HANDS = 4;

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

function bjIsNatural(cards) {
  return cards.length === 2 && bjHandTotal(cards) === 21;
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
      // Migrate saves from the single-hand version
      if (!Array.isArray(this.state.hands)) {
        const cards = Array.isArray(this.state.player) ? this.state.player : [];
        this.state.hands = cards.length ? [{ cards, bet: this.state.bet, done: false, fromSplit: false }] : [];
        this.state.active = 0;
        delete this.state.player;
      }
    } else {
      this.state = {
        chips: 1000,
        bet: 50,
        shoe: bjCreateShoe(),
        hands: [],
        active: 0,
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

  get hand() {
    return this.state.hands[this.state.active];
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
    const bet = Math.max(10, Math.min(this.state.bet, this.state.chips));
    this.state.bet = bet;
    this.state.chips -= bet;
    // Real dealing order: player, dealer, player, dealer
    const p1 = this._draw(), d1 = this._draw(), p2 = this._draw(), d2 = this._draw();
    this.state.hands = [{ cards: [p1, p2], bet, done: false, fromSplit: false }];
    this.state.active = 0;
    this.state.dealer = [d1, d2];
    this.state.phase = 'playing';
    this.state.message = 'Kart Çek, Kal, İkiye Katla veya Böl';
    this.ui.sound?.place();

    const playerBJ = bjIsNatural(this.state.hands[0].cards);
    const dealerBJ = bjIsNatural(this.state.dealer);
    if (playerBJ || dealerBJ) {
      // Dealer peeks for blackjack; naturals end the round immediately
      this._settleNaturals(playerBJ, dealerBJ);
      return;
    }
    this.save();
    this.render();
  }

  _settleNaturals(playerBJ, dealerBJ) {
    const h = this.state.hands[0];
    this.state.phase = 'settled';
    if (playerBJ && dealerBJ) {
      this.state.chips += h.bet;
      this.state.message = 'İkinizde de Blackjack — Berabere, bahis iade';
      this.ui.sound?.tap();
    } else if (playerBJ) {
      const winAmt = Math.floor(h.bet * 2.5);
      this.state.chips += winAmt;
      this.state.message = `BLACKJACK! +${winAmt - h.bet} Fiş (3:2)`;
      Storage.recordWin(this.id);
      this.ui.sound?.win();
    } else {
      this.state.message = 'Kasa Blackjack yaptı! Kaybettin.';
      this.ui.sound?.lose();
    }
    this.save();
    this.render();
  }

  canSplit() {
    const h = this.hand;
    return (
      this.state.phase === 'playing' && h && h.cards.length === 2 &&
      h.cards[0].val === h.cards[1].val &&
      this.state.hands.length < BJ_MAX_HANDS &&
      this.state.chips >= h.bet
    );
  }

  canDouble() {
    const h = this.hand;
    return this.state.phase === 'playing' && h && h.cards.length === 2 && this.state.chips >= h.bet;
  }

  hit() {
    if (this.state.phase !== 'playing') return;
    const h = this.hand;
    h.cards.push(this._draw());
    this.ui.sound?.place();
    const total = bjHandTotal(h.cards);
    if (total > 21) {
      this.ui.showToast(`21'i aştın (${total})`, 900);
      this._nextHand();
    } else if (total === 21) {
      this._nextHand();
    } else {
      this.save();
      this.render();
    }
  }

  doubleDown() {
    if (!this.canDouble()) {
      if (this.state.phase === 'playing') this.ui.showToast('İkiye katlamak için yeterli fiş yok');
      return;
    }
    const h = this.hand;
    this.state.chips -= h.bet;
    h.bet *= 2;
    h.cards.push(this._draw());
    this.ui.sound?.place();
    this._nextHand();
  }

  split() {
    if (!this.canSplit()) return;
    const h = this.hand;
    this.state.chips -= h.bet;
    const second = { cards: [h.cards.pop()], bet: h.bet, done: false, fromSplit: true };
    h.fromSplit = true;
    h.cards.push(this._draw());
    second.cards.push(this._draw());
    this.state.hands.splice(this.state.active + 1, 0, second);
    this.ui.sound?.place();
    if (h.cards[0].rank === 'A') {
      // Split aces receive exactly one card each
      h.done = true;
      second.done = true;
      this.state.active = this.state.hands.length; // skip to dealer
      this._dealerPlay();
      return;
    }
    if (bjHandTotal(h.cards) === 21) {
      this._nextHand();
      return;
    }
    this.save();
    this.render();
  }

  stand() {
    if (this.state.phase !== 'playing') return;
    this._nextHand();
  }

  _nextHand() {
    this.hand.done = true;
    while (this.state.active < this.state.hands.length && this.state.hands[this.state.active].done) {
      this.state.active += 1;
    }
    if (this.state.active < this.state.hands.length) {
      const h = this.hand;
      if (bjHandTotal(h.cards) === 21) {
        this._nextHand();
        return;
      }
      this.state.message = `El ${this.state.active + 1}: Kart Çek veya Kal`;
      this.save();
      this.render();
      return;
    }
    this._dealerPlay();
  }

  _dealerPlay() {
    const live = this.state.hands.some((h) => bjHandTotal(h.cards) <= 21);
    if (live) {
      // Dealer stands on all 17s
      while (bjHandTotal(this.state.dealer) < 17) this.state.dealer.push(this._draw());
    }
    const dTotal = bjHandTotal(this.state.dealer);
    this.state.phase = 'settled';
    this.state.active = 0;

    let net = 0;
    const parts = [];
    this.state.hands.forEach((h, i) => {
      const p = bjHandTotal(h.cards);
      const tag = this.state.hands.length > 1 ? `El ${i + 1}: ` : '';
      if (p > 21) {
        net -= h.bet;
        h.result = 'lose';
        parts.push(`${tag}Battın (${p})`);
      } else if (dTotal > 21 || p > dTotal) {
        this.state.chips += h.bet * 2;
        net += h.bet;
        h.result = 'win';
        parts.push(`${tag}Kazandın (${p} vs ${dTotal})`);
      } else if (p === dTotal) {
        this.state.chips += h.bet;
        h.result = 'push';
        parts.push(`${tag}Berabere (${p})`);
      } else {
        net -= h.bet;
        h.result = 'lose';
        parts.push(`${tag}Kasa (${dTotal} vs ${p})`);
      }
    });
    const netStr = net > 0 ? ` • +${net} Fiş` : net < 0 ? ` • ${net} Fiş` : '';
    this.state.message = parts.join(' • ') + netStr;
    if (net > 0) {
      Storage.recordWin(this.id);
      this.ui.sound?.win();
    } else if (net < 0) this.ui.sound?.lose();
    else this.ui.sound?.tap();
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
          <div class="bj-hands" id="bj-player"></div>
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
      this.state.hands = [];
      this.state.active = 0;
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
    const hands = this.state.hands || [];
    const totalBet = hands.length ? hands.reduce((s, h) => s + h.bet, 0) : this.state.bet;
    this.hudEl.querySelector('#bj-chips').textContent = this.state.chips;
    this.hudEl.querySelector('#bj-bet').textContent = this.state.phase === 'playing' ? totalBet : this.state.bet;
    this.hudEl.querySelector('#bj-best').textContent = Math.max(this.state.chips, Storage.getHighScore(this.id));
    this.stageEl.querySelector('#bj-msg').textContent = this.state.message;

    const hideDealerHole = this.state.phase === 'playing';
    this.stageEl.querySelector('#bj-dealer').innerHTML = this.state.dealer
      .map((c, i) => this._cardHTML(c, hideDealerHole && i === 1))
      .join('');

    const multi = hands.length > 1;
    this.stageEl.querySelector('#bj-player').innerHTML = hands
      .map((h, i) => {
        const active = this.state.phase === 'playing' && i === this.state.active;
        const label = multi ? `<div class="bj-hand-label">El ${i + 1} • ${bjHandTotal(h.cards)} • ${h.bet} Fiş</div>` : '';
        return `<div class="bj-hand${active && multi ? ' active' : ''}${h.result ? ' ' + h.result : ''}">${label}<div class="bj-cards">${h.cards
          .map((c) => this._cardHTML(c, false))
          .join('')}</div></div>`;
      })
      .join('');

    this.stageEl.querySelector('#bj-d-score').textContent =
      this.state.dealer.length === 0
        ? ''
        : hideDealerHole
        ? `(${this.state.dealer[0].val}+?)`
        : `(${bjHandTotal(this.state.dealer)})`;
    this.stageEl.querySelector('#bj-p-score').textContent =
      hands.length === 1 ? `(${bjHandTotal(hands[0].cards)})` : '';

    const ctrl = this.stageEl.querySelector('#bj-controls');
    if (this.state.phase === 'playing') {
      ctrl.innerHTML = `
        <button class="btn-primary" id="bj-hit" type="button">Kart Çek</button>
        <button class="btn-secondary" id="bj-stand" type="button">Kal</button>
        ${this.hand?.cards.length === 2 ? `<button class="btn-secondary" id="bj-dbl" type="button" ${this.canDouble() ? '' : 'disabled'}>2× Katla</button>` : ''}
        ${this.canSplit() ? `<button class="btn-secondary" id="bj-split" type="button">Böl (Split)</button>` : ''}
      `;
      ctrl.querySelector('#bj-hit').addEventListener('click', () => this.hit());
      ctrl.querySelector('#bj-stand').addEventListener('click', () => this.stand());
      const dbl = ctrl.querySelector('#bj-dbl');
      if (dbl) dbl.addEventListener('click', () => this.doubleDown());
      const spl = ctrl.querySelector('#bj-split');
      if (spl) spl.addEventListener('click', () => this.split());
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
