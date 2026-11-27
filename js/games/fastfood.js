import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

// Byte FastFood: Cook Burgers, Pizzas, Fries & Drinks on Timed Kitchen Stations, Pack Combos & Sell Orders!
const FF_MENU = [
  { id: 'burger', icon: '🍔', tr: 'Hamburger', en: 'Burger', cookTime: 1.05, burnTime: 6.5, price: 12 },
  { id: 'cheese', icon: '🧀', tr: 'Cheeseburger', en: 'Cheeseburger', cookTime: 1.2, burnTime: 6.5, price: 14 },
  { id: 'pizza', icon: '🍕', tr: 'Pizza', en: 'Pizza', cookTime: 1.4, burnTime: 7.0, price: 16 },
  { id: 'hotdog', icon: '🌭', tr: 'Sosisli', en: 'Hotdog', cookTime: 1.0, burnTime: 6.5, price: 11 },
  { id: 'fries', icon: '🍟', tr: 'Patates', en: 'Fries', cookTime: 0.85, burnTime: 7.5, price: 8 },
  { id: 'drink', icon: '🥤', tr: 'İçecek', en: 'Soda', cookTime: 0.45, burnTime: 999, price: 6 },
];

const MENU_BY_ID = Object.fromEntries(FF_MENU.map((m) => [m.id, m]));

function sameMultiset(a, b) {
  if (a.length !== b.length) return false;
  const sa = [...a].sort().join(',');
  const sb = [...b].sort().join(',');
  return sa === sb;
}

export class ByteFastFoodGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'fastfood';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.rafId = null;
    this.secAccum = 0;
  }

  init() {
    this.buildDOM();
    this.reset();
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
  }

  reset() {
    this.cash = 0;
    this.served = 0;
    this.streak = 0;
    this.timeLeft = 75;
    this.lastBeepSec = -1;
    this.over = false;
    this.bag = []; // up to 4 item ids
    this.stations = FF_MENU.map((m) => ({
      id: m.id,
      state: 'idle', // 'idle' | 'cooking' | 'cooked' | 'burned'
      elapsed: 0,
    }));
    this.orders = [];
    for (let i = 0; i < 3; i++) this.orders.push(this._makeOrder());
    this.renderAll();
  }

  _makeOrder() {
    const mains = ['burger', 'cheese', 'pizza', 'hotdog'];
    const sides = ['fries', 'drink'];
    const count = this.served < 3 ? 2 : Math.random() < 0.35 ? 4 : 3;
    const items = [mains[Math.floor(Math.random() * mains.length)]];
    while (items.length < count) {
      const pool = items.length === 1 ? [...mains, ...sides, ...sides] : sides;
      items.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    const basePrice = items.reduce((s, id) => s + MENU_BY_ID[id].price, 0);
    const maxTime = 18 + count * 4;
    return {
      uid: Math.random().toString(36).slice(2),
      items,
      price: basePrice,
      maxTime,
      timeLeft: maxTime,
    };
  }

  tapStation(idx) {
    if (this.over) return;
    const st = this.stations[idx];
    if (st.state === 'idle') {
      st.state = 'cooking';
      st.elapsed = 0;
      this.ui.sound?.tap();
    } else if (st.state === 'cooked') {
      if (this.bag.length >= 4) {
        this.ui.sound?.error();
        this.ui.showToast(I18n.t('Paket dolu! Önce sat veya temizle.', 'Bag full! Serve or clear first.'), 1000);
        return;
      }
      this.bag.push(st.id);
      st.state = 'idle';
      st.elapsed = 0;
      this.ui.sound?.place();
    } else if (st.state === 'burned') {
      st.state = 'idle';
      st.elapsed = 0;
      this.ui.sound?.tap();
    }
    this.renderAll();
  }

  clearBag() {
    if (this.over || !this.bag.length) return;
    this.bag = [];
    this.ui.sound?.tap();
    this.renderAll();
  }

  serveOrder(targetIndex = null) {
    if (this.over || !this.bag.length) return;
    let matchIdx = -1;
    if (targetIndex !== null && this.orders[targetIndex] && sameMultiset(this.bag, this.orders[targetIndex].items)) {
      matchIdx = targetIndex;
    } else {
      matchIdx = this.orders.findIndex((o) => sameMultiset(this.bag, o.items));
    }

    if (matchIdx === -1) {
      this.streak = 0;
      this.ui.sound?.error();
      this.ui.showToast(I18n.t('Bu paket hiçbir siparişle eşleşmiyor!', 'Package doesn’t match any order!'), 1100);
      this.renderAll();
      return;
    }

    const ord = this.orders[matchIdx];
    this.streak += 1;
    this.served += 1;
    const tip = Math.ceil((ord.timeLeft / ord.maxTime) * 6) + Math.min(10, (this.streak - 1) * 2);
    const earned = ord.price + tip;
    this.cash += earned;
    this.bag = [];
    if (this.streak % 4 === 0) {
      this.timeLeft = Math.min(99, this.timeLeft + 5);
      this.ui.showToast(`🔥 ${this.streak}x ${I18n.t('Seri! +5sn Süre!', 'Streak! +5s Bonus!')}`, 1100);
    } else {
      this.ui.showToast(`+$${earned} (${I18n.t('Bahşiş', 'Tip')} +$${tip})`, 850);
    }

    Storage.setHighScore(this.id, this.cash);
    this.ui.sound?.clear(Math.min(3, this.streak));
    this.orders[matchIdx] = this._makeOrder();
    this.renderAll();
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.over) this._update(dt);
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    this.timeLeft -= dt;
    const wholeSec = Math.ceil(this.timeLeft);
    if (wholeSec > 0 && wholeSec <= 10 && wholeSec !== this.lastBeepSec) {
      this.lastBeepSec = wholeSec;
      this.ui.sound?.countdownTick?.(wholeSec);
    }
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.over = true;
      Storage.setHighScore(this.id, this.cash);
      this.renderAll();
      this.ui.sound?.timeUp?.();
      this.ui.showResultModal({
        title: I18n.t('Vardiya Bitti!', 'Shift Complete!'),
        subtitle: `${I18n.t('Kazanç', 'Earnings')}: <b>$${this.cash}</b> • ${I18n.t('Satılan Paket', 'Orders Served')}: <b>${this.served}</b>`,
        isWin: this.served >= 4,
        gameId: this.id,
        primaryLabel: I18n.t('Yeni Vardiya', 'New Shift'),
        onPrimary: () => this.reset(),
      });
      return;
    }

    let stateChanged = false;
    // Update stations
    this.stations.forEach((st, i) => {
      if (st.state === 'cooking' || st.state === 'cooked') {
        st.elapsed += dt;
        const spec = FF_MENU[i];
        if (st.state === 'cooking' && st.elapsed >= spec.cookTime) {
          st.state = 'cooked';
          this.ui.sound?.tap();
          stateChanged = true;
        } else if (st.state === 'cooked' && st.elapsed >= spec.cookTime + spec.burnTime) {
          st.state = 'burned';
          this.ui.sound?.error();
          stateChanged = true;
        }
      }
    });

    // Update customer patience
    for (let i = 0; i < this.orders.length; i++) {
      this.orders[i].timeLeft -= dt;
      if (this.orders[i].timeLeft <= 0) {
        this.streak = 0;
        this.ui.sound?.error();
        this.orders[i] = this._makeOrder();
        stateChanged = true;
      }
    }

    this.secAccum += dt;
    if (stateChanged || this.secAccum >= 0.14) {
      this.secAccum = 0;
      this.renderDynamicBars();
      if (stateChanged) this.renderAll();
    }
  }

  renderDynamicBars() {
    const sec = Math.ceil(this.timeLeft);
    const timePill = this.hudEl.querySelector('#ff-time-pill');
    this.hudEl.querySelector('#ff-time').textContent = `${sec}s`;
    timePill.classList.toggle('timer-urgent', sec > 0 && sec <= 10);

    this.orders.forEach((o, i) => {
      const bar = this.stageEl.querySelector(`#ff-obar-${i}`);
      if (bar) {
        const pct = Math.max(0, Math.min(100, (o.timeLeft / o.maxTime) * 100));
        bar.style.width = `${pct}%`;
        bar.style.background = pct > 50 ? '#45a86b' : pct > 25 ? '#f7c948' : '#e05a5a';
      }
    });

    this.stations.forEach((st, i) => {
      const bar = this.stageEl.querySelector(`#ff-sbar-${i}`);
      if (!bar) return;
      const spec = FF_MENU[i];
      if (st.state === 'cooking') {
        bar.style.width = `${Math.min(100, (st.elapsed / spec.cookTime) * 100)}%`;
        bar.style.background = '#f7c948';
      } else if (st.state === 'cooked') {
        const rem = spec.burnTime > 100 ? 100 : Math.max(0, 100 - ((st.elapsed - spec.cookTime) / spec.burnTime) * 100);
        bar.style.width = `${rem}%`;
        bar.style.background = '#45a86b';
      } else {
        bar.style.width = st.state === 'burned' ? '100%' : '0%';
        bar.style.background = '#e05a5a';
      }
    });
  }

  renderAll() {
    this.hudEl.querySelector('#ff-cash').textContent = `$${this.cash}`;
    this.hudEl.querySelector('#ff-str').textContent = `×${Math.max(1, this.streak)}`;

    const ordersEl = this.stageEl.querySelector('#ff-orders');
    ordersEl.innerHTML = this.orders
      .map((o, i) => {
        const ready = sameMultiset(this.bag, o.items);
        const icons = o.items.map((id) => MENU_BY_ID[id].icon).join(' ');
        const pct = Math.max(0, Math.min(100, (o.timeLeft / o.maxTime) * 100));
        return `
          <div class="ff-ticket ${ready ? 'ready-match' : ''}" data-oidx="${i}">
            <div class="ff-ticket-top">
              <span>#${i + 1}</span>
              <span class="ff-price">$${o.price}</span>
            </div>
            <div class="ff-items">${icons}</div>
            <div class="ff-bar-bg"><div class="ff-bar-fill" id="ff-obar-${i}" style="width:${pct}%"></div></div>
          </div>
        `;
      })
      .join('');
    ordersEl.querySelectorAll('.ff-ticket').forEach((el) => {
      el.addEventListener('click', () => this.serveOrder(Number(el.dataset.oidx)));
    });

    const bagEl = this.stageEl.querySelector('#ff-bag');
    bagEl.innerHTML = this.bag.length
      ? `📦 ${this.bag.map((id) => MENU_BY_ID[id].icon).join(' ')}`
      : `<span class="ff-bag-empty">📦 ${I18n.t('Pişen ürünleri pakete ekle...', 'Tap cooked items to pack order...')}</span>`;

    const stEl = this.stageEl.querySelector('#ff-stations');
    stEl.innerHTML = this.stations
      .map((st, i) => {
        const spec = FF_MENU[i];
        let statusLbl = I18n.t('Pişir', 'Cook');
        if (st.state === 'cooking') statusLbl = I18n.t('Hazırlanıyor...', 'Cooking...');
        else if (st.state === 'cooked') statusLbl = I18n.t('HAZIR! Pakete Al', 'READY! Pack');
        else if (st.state === 'burned') statusLbl = I18n.t('YANDI! Temizle', 'BURNED! Clear');
        return `
          <button class="ff-station ${st.state}" type="button" data-sidx="${i}">
            <span class="ff-st-emo">${st.state === 'burned' ? '♨️' : spec.icon}</span>
            <span class="ff-st-name">${I18n.t(spec.tr, spec.en)}</span>
            <span class="ff-st-state">${statusLbl}</span>
            <div class="ff-bar-bg"><div class="ff-bar-fill" id="ff-sbar-${i}" style="width:0%"></div></div>
          </button>
        `;
      })
      .join('');
    stEl.querySelectorAll('.ff-station').forEach((btn) => {
      btn.addEventListener('click', () => this.tapStation(Number(btn.dataset.sidx)));
    });

    this.renderDynamicBars();
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill" id="ff-time-pill"><span class="hud-label">${I18n.t('SÜRE', 'TIME')}</span><span class="hud-value" id="ff-time">75s</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('KASA', 'CASH')}</span><span class="hud-value" id="ff-cash">$0</span></div>
      <div class="hud-pill"><span class="hud-label">${I18n.t('SERİ', 'STREAK')}</span><span class="hud-value" id="ff-str">×1</span></div>
    `;
    this.stageEl.innerHTML = `
      <div class="ff-wrap">
        <div class="ff-orders" id="ff-orders"></div>
        <div class="ff-counter">
          <div class="ff-bag" id="ff-bag"></div>
          <div class="ff-counter-btns">
            <button class="ff-btn-clear" id="ff-clear" type="button" title="${I18n.t('Paketi Boşalt', 'Clear Bag')}">🗑</button>
            <button class="ff-btn-serve" id="ff-serve" type="button">✅ ${I18n.t('SAT!', 'SERVE!')}</button>
          </div>
        </div>
        <div class="ff-stations" id="ff-stations"></div>
      </div>
    `;
    this.stageEl.querySelector('#ff-clear').addEventListener('click', () => this.clearBag());
    this.stageEl.querySelector('#ff-serve').addEventListener('click', () => this.serveOrder(null));

    this.toolbarEl.innerHTML = `<button class="tool-btn" id="ff-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#ff-restart').addEventListener('click', () => this.reset());
  }
}
