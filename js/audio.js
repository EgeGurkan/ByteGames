// Web Audio API Synthesizer & Android Haptics Engine for Byte Games
import { Storage } from './storage.js';

let ctx = null;

function getCtx() {
  if (!ctx && typeof window !== 'undefined') {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(freq, duration = 0.08, type = 'sine', gainVal = 0.12, delay = 0, slideTo = null) {
  if (!Storage.getSoundEnabled()) return;
  const audio = getCtx();
  if (!audio) return;

  try {
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // Ignore audio context restrictions
  }
}

export const Sound = {
  vibrate(ms = 12) {
    if (!Storage.getSoundEnabled()) return;
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch {
      // Ignore
    }
  },

  tap() {
    playTone(420, 0.045, 'triangle', 0.08, 0, 280);
  },

  place() {
    playTone(360, 0.065, 'sine', 0.11, 0, 520);
    this.vibrate(10);
  },

  merge(val = 4) {
    const step = Math.min(12, Math.max(1, Math.log2(val || 2)));
    const base = 320 + step * 45;
    playTone(base, 0.09, 'triangle', 0.12, 0, base * 1.25);
    this.vibrate(14);
  },

  clear(count = 1) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const limit = Math.min(4, Math.max(2, count + 1));
    for (let i = 0; i < limit; i++) {
      playTone(notes[i], 0.14, 'triangle', 0.13, i * 0.055);
    }
    this.vibrate([15, 30, 20]);
  },

  flag() {
    playTone(620, 0.055, 'sine', 0.1, 0, 780);
    this.vibrate(12);
  },

  error() {
    playTone(190, 0.14, 'sawtooth', 0.08, 0, 140);
    this.vibrate([25, 40, 25]);
  },

  win() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      playTone(f, 0.22, 'triangle', 0.14, i * 0.08);
    });
    this.vibrate([20, 40, 20, 40, 50]);
  },

  lose() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, i) => {
      playTone(f, 0.18, 'sine', 0.11, i * 0.09);
    });
    this.vibrate([40, 50, 60]);
  },

  countdownTick(secLeft = 10) {
    // Crisp, clean mechanical stopwatch "tik - tik - tik" once per second (no eerie music)
    const f = secLeft % 2 === 0 ? 1180 : 980;
    playTone(f, 0.028, 'triangle', 0.13, 0, f * 0.65);
    this.vibrate(10);
  },

  timeUp() {
    playTone(784.0, 0.09, 'triangle', 0.12, 0);
    playTone(587.33, 0.16, 'triangle', 0.12, 0.1);
    this.vibrate([25, 30, 35]);
  },

  coinFlip() {
    playTone(1318.5, 0.09, 'sine', 0.11, 0, 1760);
    playTone(2093.0, 0.18, 'triangle', 0.09, 0.05, 2637);
    this.vibrate(15);
  },

  powerup(isDebuff = false) {
    if (isDebuff) {
      playTone(340, 0.11, 'sawtooth', 0.09, 0, 210);
      playTone(230, 0.14, 'sawtooth', 0.09, 0.09, 155);
      this.vibrate([25, 30, 25]);
    } else {
      playTone(523.25, 0.08, 'triangle', 0.11, 0, 659.25);
      playTone(783.99, 0.12, 'triangle', 0.12, 0.07, 1046.5);
      this.vibrate(16);
    }
  },
};
