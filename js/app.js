import { Storage, DIFFICULTIES, DIFFICULTY_LABELS } from './storage.js';
import { initThemes } from './themes.js';
import { Sound } from './audio.js';
import { Game1010 } from './games/game1010.js';
import { Game2048 } from './games/game2048.js';
import { MinesweeperGame } from './games/minesweeper.js';
import { SolitaireGame } from './games/solitaire.js';
import { SudokuGame } from './games/sudoku.js';

const GAMES = [
  {
    id: 'game1010',
    title: '1010!',
    desc: 'Blokları 10×10 ızgaraya yerleştir, satır ve sütunları temizle.',
    hasDifficulty: false,
    controller: Game1010,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <rect x="3" y="3" width="6.5" height="6.5" rx="1.8" fill="#f7c948"/>
      <rect x="10.8" y="3" width="6.5" height="6.5" rx="1.8" fill="#f09349"/>
      <rect x="18.5" y="3" width="6.5" height="6.5" rx="1.8" fill="currentColor" opacity="0.22"/>
      <rect x="3" y="10.8" width="6.5" height="6.5" rx="1.8" fill="#54b7e0"/>
      <rect x="10.8" y="10.8" width="6.5" height="6.5" rx="1.8" fill="#8fd14f"/>
      <rect x="18.5" y="10.8" width="6.5" height="6.5" rx="1.8" fill="#eb6c8b"/>
      <rect x="3" y="18.5" width="6.5" height="6.5" rx="1.8" fill="currentColor" opacity="0.22"/>
      <rect x="10.8" y="18.5" width="6.5" height="6.5" rx="1.8" fill="#4ecdc4"/>
      <rect x="18.5" y="18.5" width="6.5" height="6.5" rx="1.8" fill="#7986cb"/>
    </svg>`,
    rules: [
      'Aşağıdaki 3 bloktan istediğini 10×10 tahtaya sürükleyerek (veya seçip dokunarak) yerleştir.',
      'Bloklar döndürülemez. Her 3 blok yerleştirildiğinde yeni 3 blok gelir.',
      'Tamamen dolan satır ve sütunlar anında temizlenir ve ekstra kombo puanı kazandırır.',
      'Oyun 5 geri alma hakkı ile başlar; yaptığın her 10 hamlede +1 geri alma hakkı kazanırsın.',
      'Kalan bloklardan hiçbiri tahtaya sığmadığında oyun sona erer.',
    ],
  },
  {
    id: 'game2048',
    title: '2048',
    desc: 'Aynı sayıları kaydırarak birleştir ve 2048 karesine ulaş.',
    hasDifficulty: false,
    controller: Game2048,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <rect x="2.5" y="2.5" width="23" height="23" rx="6" fill="currentColor"/>
      <text x="14" y="16.8" text-anchor="middle" font-size="7.6" font-weight="900" fill="var(--bg)">2048</text>
    </svg>`,
    rules: [
      'Parmağınla kaydırarak (veya ok tuşları / WASD ile) tüm kareleri aynı yöne hareket ettir.',
      'Aynı değere sahip iki kare çarpıştığında birleşerek iki katı değerinde tek kare olur.',
      'Her geçerli hamleden sonra boş bir karede yeni 2 veya 4 sayısı belirir.',
      'Oyun 5 geri alma hakkı ile başlar; yaptığın her 10 hamlede +1 geri alma hakkı kazanırsın.',
      '2048 karesine ulaştığında kazanırsın (istersen daha yüksek skor için devam edebilirsin).',
    ],
  },
  {
    id: 'minesweeper',
    title: 'Mayın Tarlası',
    desc: 'Sayı ipuçlarını kullanarak mayınlara basmadan tüm kareleri aç.',
    hasDifficulty: true,
    controller: MinesweeperGame,
    diffMeta: {
      beginner: '8×10 • 10 Mayın',
      easy: '9×12 • 16 Mayın',
      medium: '10×14 • 26 Mayın',
      hard: '12×16 • 42 Mayın',
      extreme: '13×18 • 60 Mayın',
    },
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="3" y="3" width="10" height="10" rx="3" fill="currentColor"/>
      <rect x="15" y="15" width="10" height="10" rx="3" fill="currentColor" opacity="0.35"/>
      <path d="M16 5v10M16 5l7 2.8-7 2.8" stroke="var(--danger)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M16 5l7 2.8-7 2.8Z" fill="var(--danger)"/>
      <text x="8" y="23" text-anchor="middle" font-size="9.5" font-weight="900" fill="currentColor">1</text>
    </svg>`,
    rules: [
      'İlk tıkladığın kare her zaman güvenlidir ve çevresinde boş bir alan açar.',
      'Bir karedeki sayı, etrafındaki 8 komşu karede toplam kaç mayın olduğunu gösterir.',
      'Alttaki düğmeden Kazma veya Bayrak moduna geçebilir, ayrıca kapalı bir kareye uzun basarak veya sağ tıklayarak hızlıca bayrak koyabilirsin.',
      'Açılmış bir sayının etrafında o sayı kadar bayrak varsa, sayıya dokunarak kalan güvenli komşuları hızla açabilirsin.',
      'Mayın olmayan tüm kareleri açtığında oyunu kazanırsın.',
    ],
  },
  {
    id: 'solitaire',
    title: 'Solitaire',
    desc: 'Klasik Klondike: 4 desteyi As’tan Papaz’a sırayla tamamla.',
    hasDifficulty: true,
    controller: SolitaireGame,
    diffMeta: {
      beginner: '1 Kart Çek • Sınırsız Tur • Kolay Dağıtım',
      easy: '1 Kart Çek • Sınırsız Tur',
      medium: '3 Kart Çek • Sınırsız Tur',
      hard: '3 Kart Çek • 3 Deste Turu',
      extreme: '3 Kart Çek • Tek Tur (Vegas)',
    },
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="4" y="4" width="13" height="18" rx="3" fill="currentColor" opacity="0.35"/>
      <rect x="10" y="6" width="14" height="19" rx="3" fill="var(--bg)" stroke="currentColor" stroke-width="2"/>
      <path d="M17 11.5l3.2 4-3.2 4-3.2-4z" fill="var(--card-red)"/>
    </svg>`,
    rules: [
      'Üstteki 4 temel (Foundation) alanına her simgeden As’tan Papaz’a (A → K) artan sırada kartları diz.',
      'Alt sütunlarda (Tableau) kartlar azalan sırada ve zıt renklerde (Kırmızı/Siyah) üst üste konur.',
      'Boş kalan bir sütuna yalnızca Papaz (K) veya Papaz ile başlayan bir seri taşınabilir.',
      'Bir karta dokunarak seçip hedefe dokunabilir veya seçili karta tekrar dokunarak otomatik en uygun yere gönderebilirsin.',
      'Sağ üstteki desteye dokunarak yeni kart çekebilirsin. Tüm kartlar açıldığında Otomatik Tamamla aktif olur.',
    ],
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    desc: 'Her satır, sütun ve 3×3 kutuda 1-9 rakamlarını eksiksiz yerleştir.',
    hasDifficulty: true,
    controller: SudokuGame,
    diffMeta: {
      beginner: '48 İpucu',
      easy: '40 İpucu',
      medium: '34 İpucu',
      hard: '28 İpucu',
      extreme: '23 İpucu',
    },
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <circle cx="9" cy="9" r="5.2" fill="currentColor"/>
      <text x="9" y="11.8" text-anchor="middle" font-size="8" font-weight="900" fill="var(--bg)">9</text>
      <circle cx="19.5" cy="9" r="5.2" fill="currentColor" opacity="0.28"/>
      <circle cx="9" cy="19.5" r="5.2" fill="currentColor" opacity="0.28"/>
      <circle cx="19.5" cy="19.5" r="5.2" fill="currentColor"/>
      <text x="19.5" y="22.3" text-anchor="middle" font-size="8" font-weight="900" fill="var(--bg)">1</text>
    </svg>`,
    rules: [
      '9×9 ızgaradaki boş karelere 1’den 9’a kadar rakamlar yerleştir.',
      'Her satırda, her sütunda ve her 3×3 kutuda 1-9 arası her rakam tam bir kez bulunmalıdır.',
      'Kalem (Not) modunu açarak bir kareye olası rakam notları ekleyebilirsin; doğru rakamı yazdığında ilgili notlar otomatik temizlenir.',
      'Rakamların altındaki küçük sayılar o rakamdan tahtada kaç adet kaldığını gösterir.',
      'İpucu (Ampul) butonu seçili veya boş bir kareye doğru rakamı yerleştirir.',
    ],
  },
];

// DOM references
const homeScreen = document.getElementById('home-screen');
const gameScreen = document.getElementById('game-screen');
const gameGrid = document.getElementById('game-grid');
const heroStats = document.getElementById('hero-stats');
const gameHud = document.getElementById('game-hud');
const gameStage = document.getElementById('game-stage');
const gameToolbar = document.getElementById('game-toolbar');
const brandMini = document.getElementById('brand-mini');
const btnHome = document.getElementById('btn-home');
const btnSound = document.getElementById('btn-sound');
const btnRules = document.getElementById('btn-rules');
const modalOverlay = document.getElementById('modal-overlay');
const modalCard = document.getElementById('modal-card');
const toastEl = document.getElementById('toast');

let activeGameDef = null;
let activeInstance = null;
let toastTimer = null;

function updateSoundBtn() {
  const enabled = Storage.getSoundEnabled();
  btnSound.classList.toggle('muted', !enabled);
  btnSound.setAttribute('aria-pressed', enabled ? 'true' : 'false');
  btnSound.title = enabled ? 'Ses Açık' : 'Ses Kapalı';
  btnSound.innerHTML = enabled
    ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
      </svg>`
    : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
        <line x1="23" y1="9" x2="17" y2="15"/>
        <line x1="17" y1="9" x2="23" y2="15"/>
      </svg>`;
}

btnSound.addEventListener('click', () => {
  const next = !Storage.getSoundEnabled();
  Storage.setSoundEnabled(next);
  updateSoundBtn();
  if (next) Sound.tap();
  uiHelpers.showToast(next ? 'Ses ve Titreşim Açık' : 'Ses ve Titreşim Kapalı', 1300);
});

updateSoundBtn();

// Shared UI Helpers passed to games
const uiHelpers = {
  sound: Sound,

  showToast(msg, duration = 2000) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), duration);
  },

  showModal(html, onBind) {
    modalCard.innerHTML = html;
    modalOverlay.classList.remove('hidden');
    if (typeof onBind === 'function') onBind(modalCard, () => uiHelpers.closeModal());
  },

  closeModal() {
    modalOverlay.classList.add('hidden');
    modalCard.innerHTML = '';
  },

  promptDifficulty(gameDef, onSelect, canCancel = true) {
    const buttonsHtml = DIFFICULTIES.map((d) => {
      const meta = gameDef.diffMeta?.[d] || '';
      const bestTime = Storage.getBestTime(gameDef.id, d);
      const timeTag = bestTime !== null ? ` • En İyi: ${bestTime}s` : '';
      return `
        <button class="diff-btn" type="button" data-diff="${d}">
          <span>${DIFFICULTY_LABELS[d]}</span>
          <span class="diff-meta">${meta}${timeTag}</span>
        </button>
      `;
    }).join('');

    uiHelpers.showModal(
      `
        <h2 class="modal-title">${gameDef.title}</h2>
        <p class="modal-subtitle">Zorluk seviyesini seç</p>
        <div class="diff-list">${buttonsHtml}</div>
        ${canCancel ? `<div class="modal-actions"><button class="btn-secondary" type="button" data-close="1">İptal</button></div>` : ''}
      `,
      (card, close) => {
        card.querySelectorAll('.diff-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            Sound.tap();
            const diff = btn.dataset.diff;
            close();
            onSelect(diff);
          });
        });
        const cancelBtn = card.querySelector('[data-close]');
        if (cancelBtn) {
          cancelBtn.addEventListener('click', () => {
            Sound.tap();
            close();
          });
        }
      }
    );
  },

  showResultModal({ title, subtitle, isWin = false, gameId = null, primaryLabel = 'Yeni Oyun', onPrimary, secondaryLabel = 'Ana Menü', onSecondary }) {
    if (isWin) {
      Sound.win();
      if (gameId) Storage.recordWin(gameId);
    } else {
      Sound.lose();
    }

    uiHelpers.showModal(
      `
        <h2 class="modal-title">${title}</h2>
        <p class="modal-subtitle">${subtitle}</p>
        <div class="modal-actions">
          <button class="btn-secondary" type="button" id="res-sec">${secondaryLabel}</button>
          <button class="btn-primary" type="button" id="res-pri">${primaryLabel}</button>
        </div>
      `,
      (card, close) => {
        card.querySelector('#res-pri').addEventListener('click', () => {
          Sound.tap();
          close();
          if (onPrimary) onPrimary();
        });
        card.querySelector('#res-sec').addEventListener('click', () => {
          Sound.tap();
          close();
          if (onSecondary) onSecondary();
          else goHome();
        });
      }
    );
  },

  toolbarIcons: {
    restart: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>`,
    hint: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>`,
    pencil: `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>`,
    undo: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>`,
  },
};

function renderHome() {
  gameGrid.innerHTML = '';
  let activeSavesCount = 0;

  GAMES.forEach((g) => {
    const saved = Storage.loadGameState(g.id);
    const hasActiveSave = Boolean(saved && !saved.gameOver && !saved.won);
    if (hasActiveSave) activeSavesCount++;
    const high = Storage.getHighScore(g.id);

    let metaText = '';
    if (hasActiveSave) {
      if (g.hasDifficulty && saved.difficulty) {
        metaText = `Kayıtlı: ${DIFFICULTY_LABELS[saved.difficulty] || saved.difficulty}`;
      } else if (typeof saved.score === 'number') {
        metaText = `Skor: ${saved.score}` + (high > 0 ? ` • Rekor: ${high}` : '');
      }
    } else if (high > 0) {
      metaText = `En Yüksek Skor: ${high}`;
    } else if (g.hasDifficulty) {
      metaText = 'Beginner • Easy • Medium • Hard • Extreme';
    } else {
      metaText = '5 Geri Alma Hakkı (+1 / 10 Hamle)';
    }

    const card = document.createElement('button');
    card.className = 'game-card';
    card.type = 'button';
    card.dataset.gameId = g.id;
    card.innerHTML = `
      <div class="game-card-icon">${g.icon}</div>
      <div class="game-card-body">
        <div class="game-card-title-row">
          <h2 class="game-card-title">${g.title}</h2>
          ${hasActiveSave ? '<span class="save-dot" title="Kayıtlı oyun mevcut"></span>' : ''}
        </div>
        <p class="game-card-desc">${g.desc}</p>
        <div class="game-card-meta">${metaText}</div>
      </div>
      <div class="game-card-arrow">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 18l6-6-6-6"/>
        </svg>
      </div>
    `;
    card.addEventListener('click', () => {
      Sound.tap();
      openGame(g.id);
    });
    gameGrid.appendChild(card);
  });

  // Update Hero Stats Bar
  if (heroStats) {
    const stats = Storage.getStats();
    const bestCombined =
      Storage.getHighScore('game1010') + Storage.getHighScore('game2048');
    heroStats.innerHTML = `
      <div class="stat-box">
        <span class="stat-val">${ activeSavesCount } / 5</span>
        <span class="stat-lbl">Aktif Oyun</span>
      </div>
      <div class="stat-box">
        <span class="stat-val">${ stats.totalWins || 0 }</span>
        <span class="stat-lbl">Galibiyet</span>
      </div>
      <div class="stat-box">
        <span class="stat-val">${ bestCombined }</span>
        <span class="stat-lbl">Toplam Rekor</span>
      </div>
    `;
  }
}

function collapseThemeBar() {
  const bar = document.getElementById('theme-bar');
  if (bar) bar.classList.add('collapsed');
}

function mountGame(gameDef, initialDifficulty = null) {
  if (activeInstance && typeof activeInstance.destroy === 'function') {
    activeInstance.destroy();
  }
  activeGameDef = gameDef;
  homeScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  brandMini.classList.add('hidden');
  btnHome.classList.remove('hidden');
  btnRules.classList.remove('hidden');
  collapseThemeBar();

  gameHud.innerHTML = '';
  gameStage.innerHTML = '';
  gameToolbar.innerHTML = '';

  Storage.recordGameStart();

  if (location.hash !== `#${gameDef.id}`) {
    history.pushState({ gameId: gameDef.id }, '', `#${gameDef.id}`);
  }

  activeInstance = new gameDef.controller({
    hudEl: gameHud,
    stageEl: gameStage,
    toolbarEl: gameToolbar,
    ui: uiHelpers,
    gameDef,
    initialDifficulty,
    goHome,
  });
  activeInstance.init();
}

function openGame(gameId) {
  const gameDef = GAMES.find((g) => g.id === gameId);
  if (!gameDef) return;

  const saved = Storage.loadGameState(gameDef.id);
  const hasActiveSave = saved && !saved.gameOver && !saved.won;

  if (hasActiveSave) {
    let detail = 'Önceden başlattığın bir oyun bulundu.';
    if (gameDef.hasDifficulty && saved.difficulty) {
      detail = `Kayıtlı oyun (${DIFFICULTY_LABELS[saved.difficulty] || saved.difficulty}) bulundu.`;
    } else if (typeof saved.score === 'number') {
      detail = `Kayıtlı oyun bulundu (Skor: ${saved.score}).`;
    }

    uiHelpers.showModal(
      `
        <h2 class="modal-title">${gameDef.title}</h2>
        <p class="modal-subtitle">${detail}</p>
        <div class="modal-actions">
          <button class="btn-secondary" type="button" id="resume-new">Yeni Oyun</button>
          <button class="btn-primary" type="button" id="resume-cont">Devam Et</button>
        </div>
        <button class="btn-secondary" type="button" data-close="1" style="margin-top:-4px;opacity:0.75;">İptal</button>
      `,
      (card, close) => {
        card.querySelector('#resume-cont').addEventListener('click', () => {
          Sound.tap();
          close();
          mountGame(gameDef, null);
        });
        card.querySelector('#resume-new').addEventListener('click', () => {
          Sound.tap();
          close();
          if (gameDef.hasDifficulty) {
            uiHelpers.promptDifficulty(gameDef, (diff) => {
              Storage.clearGameState(gameDef.id);
              mountGame(gameDef, diff);
            });
          } else {
            Storage.clearGameState(gameDef.id);
            mountGame(gameDef, null);
          }
        });
        card.querySelector('[data-close]').addEventListener('click', () => {
          Sound.tap();
          close();
        });
      }
    );
    return;
  }

  if (gameDef.hasDifficulty) {
    uiHelpers.promptDifficulty(gameDef, (diff) => {
      mountGame(gameDef, diff);
    });
  } else {
    mountGame(gameDef, null);
  }
}

export function goHome(fromPopState = false) {
  if (activeInstance && typeof activeInstance.destroy === 'function') {
    activeInstance.destroy();
    activeInstance = null;
  }
  activeGameDef = null;
  gameScreen.classList.add('hidden');
  homeScreen.classList.remove('hidden');
  brandMini.classList.remove('hidden');
  btnHome.classList.add('hidden');
  btnRules.classList.add('hidden');
  collapseThemeBar();
  clearTimeout(toastTimer);
  toastEl.classList.add('hidden');
  uiHelpers.closeModal();
  renderHome();

  if (!fromPopState && location.hash) {
    history.replaceState(null, '', location.pathname + location.search);
  }
}

btnHome.addEventListener('click', () => {
  Sound.tap();
  goHome();
});

// Support Android hardware Back button / browser history back
window.addEventListener('popstate', () => {
  if (!modalOverlay.classList.contains('hidden')) {
    uiHelpers.closeModal();
    return;
  }
  if (activeGameDef) {
    goHome(true);
  }
});

btnRules.addEventListener('click', () => {
  if (!activeGameDef) return;
  Sound.tap();
  const items = activeGameDef.rules.map((r) => `<li>${r}</li>`).join('');
  uiHelpers.showModal(
    `
      <h2 class="modal-title">${activeGameDef.title} Kuralları</h2>
      <ul class="rules-list">${items}</ul>
      <div class="modal-actions">
        <button class="btn-primary" type="button" data-close="1">Anladım</button>
      </div>
    `,
    (card, close) => {
      card.querySelector('[data-close]').addEventListener('click', () => {
        Sound.tap();
        close();
      });
    }
  );
});

modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) {
    if (modalCard.querySelector('[data-close]')) {
      uiHelpers.closeModal();
    }
  }
});

// Initialize themes and home
initThemes(() => {
  Sound.tap();
  if (activeInstance && typeof activeInstance.onThemeChange === 'function') {
    activeInstance.onThemeChange();
  }
});

renderHome();

// Register Service Worker for offline / PWA / Android WebView support
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
