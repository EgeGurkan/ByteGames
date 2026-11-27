import { Storage } from '../storage.js';

const SM_PADS = [
  { id: 0, color: '#f27474', freq: 261.63, label: 'DO' },
  { id: 1, color: '#54b7e0', freq: 329.63, label: 'Mİ' },
  { id: 2, color: '#f7c948', freq: 392.0, label: 'SOL' },
  { id: 3, color: '#56c271', freq: 523.25, label: 'DO+' },
];

export class SoundMemoryGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'soundmemory';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.timers = [];
  }

  init() {
    this.buildDOM();
    this.reset();
  }

  destroy() {
    this.timers.forEach((t) => clearTimeout(t));
  }

  reset() {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    this.sequence = [];
    this.userStep = 0;
    this.showing = false;
    this.started = false;
    this.score = 0;
    this.updateHUD();
    this.stageEl.querySelector('#sm-msg').textContent = 'Başla butonuna dokun, ses ve renk sırasını takip et!';
  }

  startRound() {
    this.started = true;
    this.sequence.push(Math.floor(Math.random() * 4));
    this.userStep = 0;
    this.showing = true;
    this.stageEl.querySelector('#sm-msg').textContent = 'İzle ve Dinle...';
    this.sequence.forEach((padId, i) => {
      const t = setTimeout(() => {
        this._flashPad(padId);
        if (i === this.sequence.length - 1) {
          const t2 = setTimeout(() => {
            this.showing = false;
            this.stageEl.querySelector('#sm-msg').textContent = 'Sıra Sende! Tekrarla';
          }, 420);
          this.timers.push(t2);
        }
      }, 520 * (i + 1));
      this.timers.push(t);
    });
  }

  _playFreq(freq) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !Storage.getSoundEnabled()) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.18, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.32);
    } catch {}
  }

  _flashPad(padId) {
    const pad = SM_PADS[padId];
    this._playFreq(pad.freq);
    const el = this.stageEl.querySelector(`[data-pad="${padId}"]`);
    if (el) {
      el.classList.add('lit');
      const t = setTimeout(() => el.classList.remove('lit'), 300);
      this.timers.push(t);
    }
  }

  tapPad(padId) {
    if (!this.started || this.showing) return;
    this._flashPad(padId);
    if (this.sequence[this.userStep] === padId) {
      this.userStep += 1;
      if (this.userStep === this.sequence.length) {
        this.score = this.sequence.length;
        Storage.setHighScore(this.id, this.score);
        this.updateHUD();
        this.showing = true;
        this.stageEl.querySelector('#sm-msg').textContent = 'Harika! Sonraki seviye...';
        const t = setTimeout(() => this.startRound(), 750);
        this.timers.push(t);
      }
    } else {
      this.started = false;
      this.ui.sound?.lose();
      this.ui.showResultModal({
        title: 'Yanlış Nota!',
        subtitle: `Ulaştığın Seri: ${this.score} • Rekor: ${Storage.getHighScore(this.id)}`,
        primaryLabel: 'Tekrar Dene',
        onPrimary: () => { this.reset(); this.startRound(); },
      });
    }
  }

  updateHUD() {
    this.hudEl.querySelector('#sm-score').textContent = this.score;
    this.hudEl.querySelector('#sm-best').textContent = Math.max(this.score, Storage.getHighScore(this.id));
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">SERİ</span><span class="hud-value" id="sm-score">0</span></div>
      <div class="hud-pill"><span class="hud-label">REKOR</span><span class="hud-value" id="sm-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="sm-wrap">
        <div class="bj-msg" id="sm-msg"></div>
        <div class="sm-grid">
          ${SM_PADS.map(
            (p) => `<button class="sm-pad" type="button" data-pad="${p.id}" style="background:${p.color}">${p.label}</button>`
          ).join('')}
        </div>
        <button class="btn-primary" id="sm-start" type="button" style="width:180px;">Başla</button>
      </div>
    `;
    this.stageEl.querySelectorAll('.sm-pad').forEach((b) =>
      b.addEventListener('click', () => this.tapPad(Number(b.dataset.pad)))
    );
    this.stageEl.querySelector('#sm-start').addEventListener('click', () => {
      if (!this.started) {
        this.reset();
        this.startRound();
      }
    });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="sm-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#sm-restart').addEventListener('click', () => this.reset());
  }
}
