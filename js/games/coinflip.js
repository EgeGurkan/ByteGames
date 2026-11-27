import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// 3D Metallic Coin Flip (Yazı Tura) — True 50/50 Randomness, Prediction Streak Mode & Instant Free Flip!

export class CoinFlipGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'coinflip';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.flipTimer = null;
  }

  init() {
    this.headsCount = 0;
    this.tailsCount = 0;
    this.streak = 0;
    this.pick = 'heads'; // 'heads' | 'tails' | null
    this.history = [];
    this.angle = 0;
    this.flipping = false;
    this.buildDOM();
    this.renderUI();
  }

  destroy() {
    clearTimeout(this.flipTimer);
  }

  _fairFlip() {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return (arr[0] & 1) === 0 ? 'heads' : 'tails';
    }
    return Math.random() < 0.5 ? 'heads' : 'tails';
  }

  toss(chosenPick = this.pick) {
    if (this.flipping) return;
    this.flipping = true;
    this.pick = chosenPick;
    this.renderPickButtons();
    this.ui.sound?.coinFlip?.();

    const outcome = this._fairFlip();
    const baseSpins = (Math.floor(this.angle / 360) + 5) * 360;
    this.angle = baseSpins + (outcome === 'tails' ? 180 : 0);

    const coinEl = this.stageEl.querySelector('#cf-coin');
    coinEl.style.transform = `rotateY(${this.angle}deg)`;
    this.stageEl.querySelector('#cf-status').textContent = I18n.t('Para Havada Dönüyor...', 'Coin Spinning...');

    this.flipTimer = setTimeout(() => {
      this.flipping = false;
      if (outcome === 'heads') this.headsCount++;
      else this.tailsCount++;

      const outLbl = outcome === 'heads' ? I18n.t('YAZI', 'HEADS') : I18n.t('TURA', 'TAILS');
      this.history.unshift(outcome);
      if (this.history.length > 10) this.history.pop();

      if (chosenPick) {
        if (chosenPick === outcome) {
          this.streak++;
          Storage.setHighScore(this.id, this.streak);
          this.ui.sound?.clear(1);
          this.stageEl.querySelector('#cf-status').textContent = `🎉 ${outLbl}! ${I18n.t('Doğru Tahmin!', 'Correct Call!')}`;
        } else {
          this.streak = 0;
          this.ui.sound?.tap();
          this.stageEl.querySelector('#cf-status').textContent = `${outLbl} ${I18n.t('Geldi!', 'Landed!')}`;
        }
      } else {
        this.ui.sound?.place();
        this.stageEl.querySelector('#cf-status').textContent = `✨ ${I18n.t('Sonuç', 'Result')}: ${outLbl}!`;
      }
      this.renderUI();
    }, 1050);
  }

  resetStats() {
    if (this.flipping) return;
    this.headsCount = 0;
    this.tailsCount = 0;
    this.streak = 0;
    this.history = [];
    this.stageEl.querySelector('#cf-status').textContent = I18n.t('Paraya dokun veya tahminini seçip fırlat!', 'Tap the coin or pick Heads/Tails to flip!');
    this.renderUI();
  }

  renderPickButtons() {
    this.stageEl.querySelector('#cf-btn-h').classList.toggle('active', this.pick === 'heads');
    this.stageEl.querySelector('#cf-btn-t').classList.toggle('active', this.pick === 'tails');
  }

  renderUI() {
    this.hudEl.querySelector('#cf-h').textContent = this.headsCount;
    this.hudEl.querySelector('#cf-t').textContent = this.tailsCount;
    this.hudEl.querySelector('#cf-best').textContent = `${this.streak} (${Storage.getHighScore(this.id)})`;

    this.stageEl.querySelector('#cf-lbl-h').textContent = I18n.t('YAZI', 'HEADS');
    this.stageEl.querySelector('#cf-lbl-t').textContent = I18n.t('TURA', 'TAILS');
    this.stageEl.querySelector('#cf-btn-h').textContent = `👑 ${I18n.t('Yazı At', 'Flip Heads')}`;
    this.stageEl.querySelector('#cf-btn-t').textContent = `🦅 ${I18n.t('Tura At', 'Flip Tails')}`;
    this.stageEl.querySelector('#cf-free').textContent = `🎲 ${I18n.t('Serbest Fırlat', 'Quick Flip')}`;
    this.renderPickButtons();

    const histEl = this.stageEl.querySelector('#cf-hist');
    histEl.innerHTML = this.history
      .map((h) => `<span class="cf-hist-dot">${h === 'heads' ? I18n.t('👑 Yazı', '👑 H') : I18n.t('🦅 Tura', '🦅 T')}</span>`)
      .join('');
  }

  render() {
    this.renderUI();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('YAZI', 'HEADS')}</span><span class="hud-value" id="cf-h">0</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('TURA', 'TAILS')}</span><span class="hud-value" id="cf-t">0</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('SERİ', 'STREAK')}</span><span class="hud-value" id="cf-best">0</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="cf-wrap">
        <div class="wg-prompt" id="cf-status">${I18n.t('Paraya dokun veya tahminini seçip fırlat!', 'Tap the coin or pick Heads/Tails to flip!')}</div>
        <div class="cf-scene" id="cf-scene">
          <div class="cf-coin" id="cf-coin">
            <div class="cf-face cf-heads">
              <div class="cf-face-icon">👑</div>
              <div class="cf-face-lbl" id="cf-lbl-h">YAZI</div>
            </div>
            <div class="cf-face cf-tails">
              <div class="cf-face-icon">🦅</div>
              <div class="cf-face-lbl" id="cf-lbl-t">TURA</div>
            </div>
          </div>
        </div>
        <div class="cf-history" id="cf-hist"></div>
        <div style="width:100%;display:flex;flex-direction:column;gap:8px">
          <div class="cf-picks">
            <button class="cf-pick-btn active" id="cf-btn-h" type="button">👑 Yazı At</button>
            <button class="cf-pick-btn" id="cf-btn-t" type="button">🦅 Tura At</button>
          </div>
          <button class="btn-secondary" id="cf-free" type="button" style="width:100%">🎲 Serbest Fırlat</button>
        </div>
      </div>
    `;

    this.stageEl.querySelector('#cf-scene').addEventListener('click', () => this.toss(null));
    this.stageEl.querySelector('#cf-btn-h').addEventListener('click', () => this.toss('heads'));
    this.stageEl.querySelector('#cf-btn-t').addEventListener('click', () => this.toss('tails'));
    this.stageEl.querySelector('#cf-free').addEventListener('click', () => this.toss(null));

    this.toolbarEl.innerHTML = `<button class="tool-btn" id="cf-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#cf-restart').addEventListener('click', () => this.resetStats());
  }
}
