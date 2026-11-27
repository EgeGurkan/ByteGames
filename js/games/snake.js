import { Storage } from '../storage.js';
import { I18n } from '../i18n.js';

export class SnakeGame {
  constructor({ hudEl, stageEl, toolbarEl, ui }) {
    this.id = 'snake';
    this.hudEl = hudEl;
    this.stageEl = stageEl;
    this.toolbarEl = toolbarEl;
    this.ui = ui;
    this.timer = null;
    this.pointerStart = null;
    this.wrapWalls = Storage.get('snake_wrap', false);
    this._onKey = this._onKey.bind(this);
  }

  init() {
    this.buildDOM();
    this.reset();
    window.addEventListener('keydown', this._onKey);
  }

  destroy() {
    clearInterval(this.timer);
    window.removeEventListener('keydown', this._onKey);
  }

  reset() {
    this.N = 18;
    this.snake = [{ x: 9, y: 9 }, { x: 8, y: 9 }, { x: 7, y: 9 }];
    this.dir = { x: 1, y: 0 };
    this.nextDir = { x: 1, y: 0 };
    this.score = 0;
    this.over = false;
    this._spawnFood();
    this.updateHUD();
    this._draw();
    this._startLoop();
  }

  toggleWallMode() {
    this.wrapWalls = !this.wrapWalls;
    Storage.set('snake_wrap', this.wrapWalls);
    this.ui.sound?.tap();
    this.ui.showToast(
      this.wrapWalls
        ? I18n.t('Duvar Geçişi Açık (Diğer Tarafa Geçer)', 'Wrap Walls ON (Pass Through Borders)')
        : I18n.t('Duvara Çarpma Açık (Klasik Mod)', 'Solid Walls ON (Classic Mode)'),
      1400
    );
    this.updateHUD();
    this._draw();
  }

  _startLoop() {
    clearInterval(this.timer);
    const ms = Math.max(72, 145 - Math.floor(this.score / 30) * 8);
    this.timer = setInterval(() => this._tick(), ms);
  }

  _spawnFood() {
    const empty = [];
    for (let y = 0; y < this.N; y++) {
      for (let x = 0; x < this.N; x++) {
        if (!this.snake.some((s) => s.x === x && s.y === y)) empty.push({ x, y });
      }
    }
    this.food = empty[Math.floor(Math.random() * empty.length)] || { x: 0, y: 0 };
    this.food.golden = Math.random() < 0.16;
  }

  setDir(dx, dy) {
    if (this.over) return;
    if (this.dir.x === -dx && this.dir.y === -dy) return;
    this.nextDir = { x: dx, y: dy };
  }

  _onKey(e) {
    if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); this.setDir(0, -1); }
    else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); this.setDir(0, 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); this.setDir(-1, 0); }
    else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); this.setDir(1, 0); }
  }

  _tick() {
    if (this.over) return;
    this.dir = { ...this.nextDir };
    let nx = this.snake[0].x + this.dir.x;
    let ny = this.snake[0].y + this.dir.y;

    if (this.wrapWalls) {
      nx = (nx + this.N) % this.N;
      ny = (ny + this.N) % this.N;
    } else if (nx < 0 || nx >= this.N || ny < 0 || ny >= this.N) {
      this._triggerGameOver();
      return;
    }

    if (this.snake.some((s) => s.x === nx && s.y === ny)) {
      this._triggerGameOver();
      return;
    }

    const head = { x: nx, y: ny };
    this.snake.unshift(head);
    if (head.x === this.food.x && head.y === this.food.y) {
      this.score += this.food.golden ? 30 : 10;
      Storage.setHighScore(this.id, this.score);
      this.ui.sound?.place();
      this._spawnFood();
      this._startLoop();
      this.updateHUD();
    } else {
      this.snake.pop();
    }
    this._draw();
  }

  _triggerGameOver() {
    this.over = true;
    clearInterval(this.timer);
    Storage.setHighScore(this.id, this.score);
    this.updateHUD();
    this.ui.showResultModal({
      title: I18n.t('Oyun Bitti!', 'Game Over!'),
      subtitle: `${I18n.t('Skorun', 'Score')}: ${this.score} • ${I18n.t('Rekor', 'Best')}: ${Storage.getHighScore(this.id)}`,
      primaryLabel: I18n.t('Tekrar Oyna', 'Play Again'),
      onPrimary: () => this.reset(),
    });
  }

  _draw() {
    const ctx = this.ctx;
    const cs = getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue('--bg').trim() || '#ffffff';
    const surface = cs.getPropertyValue('--surface').trim() || '#e8eaed';
    const accent = cs.getPropertyValue('--accent').trim() || '#6f8ec4';
    const danger = cs.getPropertyValue('--danger').trim() || '#e05a5a';
    const cell = 20;
    const S = this.N * cell;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    ctx.fillStyle = surface;
    for (let y = 0; y < this.N; y++) {
      for (let x = 0; x < this.N; x++) {
        if ((x + y) % 2 === 0) ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }

    // Visual Border Indicator (Solid Red/Danger when Walls Kill, Dashed Accent when Wrap-Around)
    ctx.save();
    if (this.wrapWalls) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 7]);
      ctx.strokeRect(1.5, 1.5, S - 3, S - 3);
    } else {
      ctx.strokeStyle = danger;
      ctx.lineWidth = 5;
      ctx.strokeRect(2.5, 2.5, S - 5, S - 5);
    }
    ctx.restore();

    // Food
    ctx.fillStyle = this.food.golden ? '#f7c948' : '#e05a5a';
    ctx.beginPath();
    ctx.arc(this.food.x * cell + cell / 2, this.food.y * cell + cell / 2, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Snake
    this.snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? accent : '#45a86b';
      ctx.beginPath();
      ctx.roundRect(s.x * cell + 1.5, s.y * cell + 1.5, cell - 3, cell - 3, i === 0 ? 6 : 4);
      ctx.fill();
    });
  }

  updateHUD() {
    this.hudEl.querySelector('#snk-score').textContent = this.score;
    this.hudEl.querySelector('#snk-best').textContent = Math.max(this.score, Storage.getHighScore(this.id));
    const wallBtn = this.hudEl.querySelector('#snk-wall');
    if (wallBtn) {
      wallBtn.textContent = this.wrapWalls
        ? I18n.t('Duvar: Geçiş ⇄', 'Wall: Wrap ⇄')
        : I18n.t('Duvar: Çarp ⇄', 'Wall: Solid ⇄');
    }
  }

  buildDOM() {
    this.hudEl.innerHTML = `
      <div class="hud-pill"><span class="hud-label">${I18n.t('SKOR', 'SCORE')}</span><span class="hud-value" id="snk-score">0</span></div>
      <button class="hud-tag" id="snk-wall" type="button"></button>
      <div class="hud-pill"><span class="hud-label">${I18n.t('REKOR', 'BEST')}</span><span class="hud-value" id="snk-best">${Storage.getHighScore(this.id)}</span></div>
    `;
    this.hudEl.querySelector('#snk-wall').addEventListener('click', () => this.toggleWallMode());

    this.stageEl.innerHTML = `
      <div class="pac-wrap">
        <canvas id="snk-canvas" width="360" height="360" class="arcade-canvas"></canvas>
        <div class="dpad-cross">
          <button class="dpad-btn" id="snk-u" type="button">▲</button>
          <div class="dpad-mid">
            <button class="dpad-btn" id="snk-l" type="button">◀</button>
            <button class="dpad-btn" id="snk-d" type="button">▼</button>
            <button class="dpad-btn" id="snk-r" type="button">▶</button>
          </div>
        </div>
      </div>
    `;
    this.canvas = this.stageEl.querySelector('#snk-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.stageEl.querySelector('#snk-u').addEventListener('click', () => this.setDir(0, -1));
    this.stageEl.querySelector('#snk-d').addEventListener('click', () => this.setDir(0, 1));
    this.stageEl.querySelector('#snk-l').addEventListener('click', () => this.setDir(-1, 0));
    this.stageEl.querySelector('#snk-r').addEventListener('click', () => this.setDir(1, 0));
    this.canvas.addEventListener('pointerdown', (e) => { this.pointerStart = { x: e.clientX, y: e.clientY }; });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.pointerStart) return;
      const dx = e.clientX - this.pointerStart.x, dy = e.clientY - this.pointerStart.y;
      this.pointerStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) this.setDir(dx > 0 ? 1 : -1, 0);
      else this.setDir(0, dy > 0 ? 1 : -1);
    });
    this.toolbarEl.innerHTML = `<button class="tool-btn" id="snk-restart" type="button">${this.ui.toolbarIcons.restart}</button>`;
    this.toolbarEl.querySelector('#snk-restart').addEventListener('click', () => this.reset());
  }
}
