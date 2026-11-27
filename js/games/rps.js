import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Rock - Paper - Scissors (Taş Kağıt Makas) — vs AI & 2-Player Local Pass-and-Play!
const MOVES = {
  rock: { icon: '🪨', beats: 'scissors', tr: 'Taş', en: 'Rock' },
  paper: { icon: '📄', beats: 'rock', tr: 'Kağıt', en: 'Paper' },
  scissors: { icon: '✂️', beats: 'paper', tr: 'Makas', en: 'Scissors' },
};

export class RockPaperScissorsGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'rps';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.animTimer = null;
  }

  init() {
    this.twoPlayer = false;
    this.scoreA = 0;
    this.scoreB = 0;
    this.streak = 0;
    this.p1Pending = null;
    this.busy = false;
    this.buildDOM();
    this.render();
  }

  destroy() {
    clearTimeout(this.animTimer);
  }

  toggleMode() {
    if (this.busy) return;
    this.twoPlayer = !this.twoPlayer;
    this.resetScores();
    this.ui.sound?.tap();
  }

  resetScores() {
    if (this.busy) return;
    this.scoreA = 0;
    this.scoreB = 0;
    this.streak = 0;
    this.p1Pending = null;
    this.leftIcon = '✊';
    this.rightIcon = '✊';
    this.banner = this.twoPlayer
      ? I18n.t('1. Oyuncu hamlesini seçsin!', 'Player 1: Pick your move!')
      : I18n.t('Hamleni seç: Taş, Kağıt veya Makas!', 'Choose Rock, Paper, or Scissors!');
    this.render();
  }

  choose(moveKey) {
    if (this.busy) return;

    if (this.twoPlayer && !this.p1Pending) {
      this.p1Pending = moveKey;
      this.leftIcon = '🔒';
      this.rightIcon = '❓';
      this.banner = I18n.t('1. Oyuncu seçti! Şimdi 2. Oyuncu seçsin!', 'P1 locked in! Now Player 2 pick!');
      this.ui.sound?.tap();
      this.render();
      return;
    }

    const m1 = this.twoPlayer ? this.p1Pending : moveKey;
    const keys = ['rock', 'paper', 'scissors'];
    const m2 = this.twoPlayer ? moveKey : keys[Math.floor(Math.random() * 3)];
    this.p1Pending = null;
    this.busy = true;

    const handL = this.stageEl.querySelector('#rps-hl');
    const handR = this.stageEl.querySelector('#rps-hr');
    handL.textContent = '✊';
    handR.textContent = '✊';
    handL.classList.add('shake');
    handR.classList.add('shake');
    this.stageEl.querySelector('#rps-banner').textContent = I18n.t('Taş... Kağıt... Makas!', 'Rock... Paper... Scissors!');
    this.ui.sound?.tap();

    this.animTimer = setTimeout(() => {
      handL.classList.remove('shake');
      handR.classList.remove('shake');
      this.busy = false;
      this.leftIcon = MOVES[m1].icon;
      this.rightIcon = MOVES[m2].icon;

      if (m1 === m2) {
        this.banner = `🤝 ${I18n.t('Berabere!', 'Draw!')}`;
        this.ui.sound?.place();
      } else if (MOVES[m1].beats === m2) {
        this.scoreA++;
        this.streak++;
        if (!this.twoPlayer) Storage.setHighScore(this.id, this.streak);
        this.banner = this.twoPlayer
          ? `🎉 ${I18n.t('1. Oyuncu Kazandı!', 'Player 1 Wins!')}`
          : `🎉 ${I18n.t('Kazandın!', 'You Win!')} (${I18n.t(MOVES[m1].tr, MOVES[m1].en)} > ${I18n.t(MOVES[m2].tr, MOVES[m2].en)})`;
        this.ui.sound?.clear(1);
      } else {
        this.scoreB++;
        this.streak = 0;
        this.banner = this.twoPlayer
          ? `🏆 ${I18n.t('2. Oyuncu Kazandı!', 'Player 2 Wins!')}`
          : `💥 ${I18n.t('AI Kazandı!', 'AI Wins!')} (${I18n.t(MOVES[m2].tr, MOVES[m2].en)} > ${I18n.t(MOVES[m1].tr, MOVES[m1].en)})`;
        this.ui.sound?.error();
      }
      this.render();
    }, 520);
  }

  render() {
    this.hudEl.querySelector('#rps-lbl-a').textContent = this.twoPlayer ? I18n.t('1. OYUNCU', 'PLAYER 1') : I18n.t('SEN', 'YOU');
    this.hudEl.querySelector('#rps-lbl-b').textContent = this.twoPlayer ? I18n.t('2. OYUNCU', 'PLAYER 2') : 'AI';
    this.hudEl.querySelector('#rps-sa').textContent = this.scoreA;
    this.hudEl.querySelector('#rps-sb').textContent = this.scoreB;
    this.hudEl.querySelector('#rps-mode').textContent = this.twoPlayer
      ? `👥 ${I18n.t('2 Kişilik ⇄', '2 Players ⇄')}`
      : `🤖 vs AI ⇄`;

    this.stageEl.querySelector('#rps-hl').textContent = this.leftIcon || '✊';
    this.stageEl.querySelector('#rps-hr').textContent = this.rightIcon || '✊';
    this.stageEl.querySelector('#rps-name-l').textContent = this.twoPlayer ? 'P1' : I18n.t('Sen', 'You');
    this.stageEl.querySelector('#rps-name-r').textContent = this.twoPlayer ? 'P2' : 'AI';
    this.stageEl.querySelector('#rps-banner').textContent =
      this.banner || I18n.t('Hamleni seç: Taş, Kağıt veya Makas!', 'Choose Rock, Paper, or Scissors!');

    this.stageEl.querySelector('#rps-lbl-rock').textContent = I18n.t('Taş', 'Rock');
    this.stageEl.querySelector('#rps-lbl-paper').textContent = I18n.t('Kağıt', 'Paper');
    this.stageEl.querySelector('#rps-lbl-scissors').textContent = I18n.t('Makas', 'Scissors');
  }

  buildDOM() {
    this.leftIcon = '✊';
    this.rightIcon = '✊';
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label" id="rps-lbl-a">SEN</span><span class="hud-value" id="rps-sa">0</span></div>
      <button class="hud-tag" id="rps-mode" type="button">🤖 vs AI ⇄</button>
      <div class="hud-pill"><span class="hud-label" id="rps-lbl-b">AI</span><span class="hud-value" id="rps-sb">0</span></div>
    `;
    this.hudEl.querySelector('#rps-mode').addEventListener('click', () => this.toggleMode());

    this.stageEl.innerHTML = `
      <div class="rps-wrap">
        <div class="wg-prompt" id="rps-banner" style="font-size:0.92rem"></div>
        <div class="rps-arena">
          <div class="rps-fighter">
            <div class="rps-hand" id="rps-hl">✊</div>
            <span class="hud-label" id="rps-name-l">Sen</span>
          </div>
          <div style="font-weight:900;color:var(--text-muted);font-size:1.1rem">VS</div>
          <div class="rps-fighter">
            <div class="rps-hand" id="rps-hr">✊</div>
            <span class="hud-label" id="rps-name-r">AI</span>
          </div>
        </div>
        <div class="rps-choices">
          <button class="rps-btn" data-mv="rock" type="button"><span>🪨</span><span id="rps-lbl-rock">Taş</span></button>
          <button class="rps-btn" data-mv="paper" type="button"><span>📄</span><span id="rps-lbl-paper">Kağıt</span></button>
          <button class="rps-btn" data-mv="scissors" type="button"><span>✂️</span><span id="rps-lbl-scissors">Makas</span></button>
        </div>
      </div>
    `;
    this.stageEl.querySelectorAll('.rps-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.choose(btn.dataset.mv));
    });

    this.toolbarEl.innerHTML = `<button class="tool-btn" id="rps-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#rps-restart').addEventListener('click', () => this.resetScores());
  }
}
