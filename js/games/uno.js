import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

const UNO_COLORS = [
  { id: 'red', hex: '#e05a5a', name: 'Kırmızı' },
  { id: 'blue', hex: '#3b82c4', name: 'Mavi' },
  { id: 'green', hex: '#3ea35e', name: 'Yeşil' },
  { id: 'yellow', hex: '#e5a910', name: 'Sarı' },
];

function unoBuildDeck() {
  const deck = [];
  for (const col of UNO_COLORS) {
    for (let n = 0; n <= 9; n++) {
      deck.push({ color: col.id, hex: col.hex, val: String(n) });
      if (n > 0) deck.push({ color: col.id, hex: col.hex, val: String(n) });
    }
    for (const sp of ['⊘', '⇄', '+2']) {
      deck.push({ color: col.id, hex: col.hex, val: sp });
      deck.push({ color: col.id, hex: col.hex, val: sp });
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ color: 'wild', hex: '#2b303a', val: '🌈' });
    deck.push({ color: 'wild', hex: '#2b303a', val: '+4' });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export class UnoGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'uno';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
  }

  init() {
    this.destroyed = false;
    const saved = Storage.loadGameState(this.id);
    if (saved && Array.isArray(saved.players) && !saved.won) {
      this.state = saved;
      if (this.state.drawnIdx === undefined) this.state.drawnIdx = null;
    } else {
      this.newGame(false);
    }
    this.buildDOM();
    this.render();
    if (!this.state.won && this.state.turn !== 0) setTimeout(() => this._botStep(), 420);
  }

  destroy() {
    this.destroyed = true;
  }

  newGame(renderNow = true) {
    const deck = unoBuildDeck();
    const players = [
      { name: 'Sen', isHuman: true, hand: deck.splice(0, 7) },
      { name: 'Bot 1', isHuman: false, hand: deck.splice(0, 7) },
      { name: 'Bot 2', isHuman: false, hand: deck.splice(0, 7) },
      { name: 'Bot 3', isHuman: false, hand: deck.splice(0, 7) },
    ];
    // Starting card must be a plain number card
    let firstIdx = deck.findIndex((c) => c.color !== 'wild' && /^\d$/.test(c.val));
    const topCard = deck.splice(firstIdx >= 0 ? firstIdx : 0, 1)[0];

    this.state = {
      deck,
      discard: [topCard],
      activeColor: topCard.color,
      players,
      turn: 0,
      dir: 1,
      drawnIdx: null, // index of a just-drawn playable card the human may play (or pass)
      won: false,
      message: 'Sıra sende! Uyan bir kart oyna veya kart çek.',
    };
    this.save();
    if (renderNow) this.render();
  }

  save() {
    Storage.saveGameState(this.id, this.state);
  }

  _drawCard(pIdx, count = 1) {
    for (let k = 0; k < count; k++) {
      if (this.state.deck.length === 0) {
        // Reshuffle the discard pile (except the top card) into a new deck
        const top = this.state.discard.pop();
        const pile = this.state.discard;
        for (let i = pile.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pile[i], pile[j]] = [pile[j], pile[i]];
        }
        this.state.deck = pile;
        this.state.discard = [top];
      }
      if (this.state.deck.length) this.state.players[pIdx].hand.push(this.state.deck.pop());
    }
  }

  canPlay(card, hand = null) {
    const top = this.state.discard[this.state.discard.length - 1];
    if (card.val === '+4') {
      // Wild Draw Four is only legal when you hold no card of the active colour
      const h = hand || this.state.players[0].hand;
      return !h.some((c) => c !== card && c.color === this.state.activeColor);
    }
    return card.color === 'wild' || card.color === this.state.activeColor || card.val === top.val;
  }

  _bestColor(hand) {
    const counts = {};
    for (const c of hand) if (c.color !== 'wild') counts[c.color] = (counts[c.color] || 0) + 1;
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return best ? best[0] : UNO_COLORS[Math.floor(Math.random() * 4)].id;
  }

  playHumanCard(idx) {
    if (this.state.won || this.state.turn !== 0) return;
    if (this.state.drawnIdx !== null && this.state.drawnIdx !== idx) {
      this.ui.showToast('Sadece çektiğin kartı oynayabilir veya Pas diyebilirsin');
      return;
    }
    const card = this.state.players[0].hand[idx];
    if (!this.canPlay(card)) {
      this.ui.sound?.error();
      this.ui.showToast(card.val === '+4' ? '+4 sadece elinde aktif renk yokken oynanabilir!' : 'Bu kart oynanamaz!');
      return;
    }

    if (card.color === 'wild') {
      this.ui.showModal(
        `
          <h2 class="modal-title">Renk Seç</h2>
          <div class="diff-list">
            ${UNO_COLORS.map((c) => `<button class="diff-btn" data-col="${c.id}" style="border-color:${c.hex};color:${c.hex}" type="button"><span>${c.name}</span></button>`).join('')}
          </div>
        `,
        (modal, close) => {
          modal.querySelectorAll('[data-col]').forEach((b) =>
            b.addEventListener('click', () => {
              close();
              this._executePlay(0, idx, b.dataset.col);
            })
          );
        }
      );
      return;
    }
    this._executePlay(0, idx, card.color);
  }

  _executePlay(pIdx, cardIdx, chosenColor) {
    const p = this.state.players[pIdx];
    if (pIdx === 0) this.state.drawnIdx = null;
    const [card] = p.hand.splice(cardIdx, 1);
    this.state.discard.push(card);
    this.state.activeColor = chosenColor;
    this.ui.sound?.place();

    if (p.hand.length === 1) {
      this.ui.showToast(`${p.name}: ${I18n.t('Son kart!', 'Last card!')}`, 1200);
    }
    if (p.hand.length === 0) {
      this.state.won = true;
      this.save();
      this.render();
      this.ui.showResultModal({
        title: pIdx === 0 ? 'Kazandın!' : `${p.name} Kazandı!`,
        subtitle: pIdx === 0 ? 'Tüm kartlarını ilk bitiren sensin!' : 'Bir sonraki elde şansını dene.',
        isWin: pIdx === 0,
        gameId: this.id,
        primaryLabel: 'Yeni Oyun',
        onPrimary: () => this.newGame(true),
      });
      return;
    }

    let step = 1;
    if (card.val === '⇄') this.state.dir *= -1;
    else if (card.val === '⊘') step = 2;
    else if (card.val === '+2') {
      const victim = (pIdx + this.state.dir + 4) % 4;
      this._drawCard(victim, 2);
      step = 2;
    } else if (card.val === '+4') {
      const victim = (pIdx + this.state.dir + 4) % 4;
      this._drawCard(victim, 4);
      step = 2;
    }

    this.state.turn = (pIdx + this.state.dir * step + 8) % 4;
    this.save();
    this.render();

    if (this.state.turn !== 0) {
      setTimeout(() => this._botStep(), 420);
    }
  }

  drawForHuman() {
    if (this.state.won || this.state.turn !== 0) return;
    if (this.state.drawnIdx !== null) {
      // Second tap = pass after drawing a playable card
      this.state.drawnIdx = null;
      this._passHuman();
      return;
    }
    const hand = this.state.players[0].hand;
    const before = hand.length;
    this._drawCard(0, 1);
    this.ui.sound?.tap();
    if (hand.length > before && this.canPlay(hand[hand.length - 1])) {
      this.state.drawnIdx = hand.length - 1;
      this.state.message = 'Çektiğin kart oynanabilir: oyna veya PAS de.';
      this.save();
      this.render();
      return;
    }
    this._passHuman();
  }

  _passHuman() {
    this.state.turn = (0 + this.state.dir + 4) % 4;
    this.state.message = 'Kart çektin, sıra rakiplerde...';
    this.save();
    this.render();
    setTimeout(() => this._botStep(), 420);
  }

  _botStep() {
    if (this.destroyed || this.state.won || this.state.turn === 0) return;
    const idx = this.state.turn;
    const bot = this.state.players[idx];
    // Prefer coloured cards, keep wilds for later
    let playIdx = bot.hand.findIndex((c) => c.color !== 'wild' && this.canPlay(c, bot.hand));
    if (playIdx < 0) playIdx = bot.hand.findIndex((c) => this.canPlay(c, bot.hand));
    if (playIdx < 0) {
      // Draw one; play it straight away if it fits
      const before = bot.hand.length;
      this._drawCard(idx, 1);
      if (bot.hand.length > before && this.canPlay(bot.hand[bot.hand.length - 1], bot.hand)) {
        playIdx = bot.hand.length - 1;
      }
    }
    if (playIdx >= 0) {
      const card = bot.hand[playIdx];
      const col = card.color === 'wild' ? this._bestColor(bot.hand.filter((_, i) => i !== playIdx)) : card.color;
      this.state.message = `${bot.name} ${card.val} oynadı.`;
      this._executePlay(idx, playIdx, col);
    } else {
      this.state.message = `${bot.name} kart çekti.`;
      this.state.turn = (idx + this.state.dir + 4) % 4;
      this.save();
      this.render();
      if (this.state.turn !== 0) setTimeout(() => this._botStep(), 420);
      else {
        this.state.message = 'Sıra sende!';
        this.render();
      }
    }
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">RENK</span><span class="hud-value" id="uno-col">-</span></div>
      <div class="hud-pill"><span class="hud-label">DESTE</span><span class="hud-value" id="uno-deck">0</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="ok-wrap">
        <div class="ok-seats" id="uno-bots"></div>
        <div class="uno-center">
          <button class="uno-card back" id="uno-draw" type="button">ÇEK</button>
          <div id="uno-top"></div>
        </div>
        <div class="ok-msg" id="uno-msg"></div>
        <div class="uno-hand" id="uno-hand"></div>
      </div>
    `;
    this.stageEl.querySelector('#uno-draw').addEventListener('click', () => this.drawForHuman());
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="uno-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#uno-restart').addEventListener('click', () => this.newGame(true));
  }

  render() {
    if (this.destroyed) return;
    const colObj = UNO_COLORS.find((c) => c.id === this.state.activeColor) || UNO_COLORS[0];
    const colEl = this.hudEl.querySelector('#uno-col');
    colEl.textContent = colObj.name;
    colEl.style.color = colObj.hex;
    this.hudEl.querySelector('#uno-deck').textContent = this.state.deck.length;
    this.stageEl.querySelector('#uno-draw').textContent = this.state.drawnIdx != null ? 'PAS' : 'ÇEK';

    this.stageEl.querySelector('#uno-bots').innerHTML = this.state.players
      .map((p, i) => `<div class="ok-seat ${i === this.state.turn ? 'active' : ''}">${p.name}: ${p.hand.length}</div>`)
      .join('');

    const top = this.state.discard[this.state.discard.length - 1];
    this.stageEl.querySelector('#uno-top').innerHTML = `<div class="uno-card" style="background:${colObj.hex}">${top.val}</div>`;
    this.stageEl.querySelector('#uno-msg').textContent = this.state.message;

    const handEl = this.stageEl.querySelector('#uno-hand');
    handEl.innerHTML = '';
    this.state.players[0].hand.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const playable =
        this.state.turn === 0 && this.canPlay(c) && (this.state.drawnIdx === null || this.state.drawnIdx === idx);
      btn.className = 'uno-card hand-card' + (playable ? ' playable' : '');
      btn.style.background = c.hex;
      btn.textContent = c.val;
      btn.addEventListener('click', () => this.playHumanCard(idx));
      handEl.appendChild(btn);
    });
  }
}
