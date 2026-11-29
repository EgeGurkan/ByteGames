import { Storage, DIFFICULTIES, DIFFICULTY_LABELS } from './storage.js';
import { initThemes } from './themes.js';
import { Sound } from './audio.js';
import { I18n } from './i18n.js';
import { Game1010 } from './games/game1010.js';
import { Game2048 } from './games/game2048.js';
import { MinesweeperGame } from './games/minesweeper.js';
import { SolitaireGame } from './games/solitaire.js';
import { SudokuGame } from './games/sudoku.js';
import { FlappyGame } from './games/flappy.js';
import { BounceUpGame } from './games/bounce.js';
import { FlickerDriftGame } from './games/flicker.js';
import { TetrisGame } from './games/tetris.js';
import { PacmanGame } from './games/pacman.js';
import { InkPinballGame } from './games/pinball.js';
import { BlackjackGame } from './games/blackjack.js';
import { SpiderGame } from './games/spider.js';
import { FreeCellGame } from './games/freecell.js';
import { MahjongGame } from './games/mahjong.js';
import { OkeyGame } from './games/okey.js';
import { Okey101Game } from './games/okey101.js';
import { ChessGame } from './games/chess.js';
import { SnakeGame } from './games/snake.js';
import { HelixDropGame } from './games/helixdrop.js';
import { FruitSlicerGame } from './games/fruitslicer.js';
import { StackTowerGame } from './games/tower.js';
import { SandFallGame } from './games/sandfall.js';
import { PingPongGame } from './games/pingpong.js';
import { WaterSortGame } from './games/watersort.js';
import { SoundMemoryGame } from './games/soundmemory.js';
import { HangmanHostGame } from './games/hangman.js';
import { TicTacToeGame } from './games/tictactoe.js';
import { UnoGame } from './games/uno.js';
import { CheckersGame } from './games/checkers.js';
import { BackgammonGame } from './games/backgammon.js';
import { SoccerPoolGame } from './games/soccerpool.js';
import { PoolGame } from './games/pool.js';
import { Pool3BallGame } from './games/pool3ball.js';
import { WordFinderGame } from './games/wordfinder.js';
import { WordGuessGame } from './games/wordguess.js';
import { BlockFillGame } from './games/blockfill.js';
import { ColorLinkGame } from './games/colorlink.js';
import { ShikakuGame } from './games/shikaku.js';
import { BrickBreakerGame } from './games/brickbreaker.js';
import { PaddleBreakerGame } from './games/paddlebreaker.js';
import { CarRacingGame } from './games/carracing.js';
import { TrafficJamGame } from './games/trafficjam.js';
import { WordHunt60Game } from './games/wordhunt60.js';
import { SubwaySurferGame } from './games/subwaysurfer.js';
import { ByteFastFoodGame } from './games/fastfood.js';
import { CandyMatchGame } from './games/candymatch.js';
import { CoinFlipGame } from './games/coinflip.js';
import { RockPaperScissorsGame } from './games/rps.js';
import { PrismTDGame } from './games/prismtd.js';

const CATEGORIES = [
  { id: 'all', tr: 'Tümü', en: 'All' },
  { id: 'puzzle', tr: 'Bulmaca', en: 'Puzzle' },
  { id: 'card', tr: 'Kart & Masa', en: 'Card & Board' },
  { id: 'arcade', tr: 'Arcade', en: 'Arcade' },
];

const GAMES = [
  {
    id: 'game1010',
    category: 'puzzle',
    title: 'Blok Yerleştir',
    titleEn: 'Block Grid',
    desc: 'Blokları 10×10 ızgaraya yerleştir, satır ve sütunları temizle.',
    descEn: 'Place polyomino blocks onto the 10×10 grid to clear rows and columns.',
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
      'Aşağıdaki 3 bloktan istediğini 10×10 tahtaya sürükleyerek yerleştir.',
      'Tamamen dolan satır ve sütunlar temizlenir ve ekstra puan verir.',
      'Oyun 5 geri alma hakkı ile başlar; her 10 hamlede +1 hak kazanırsın.',
    ],
    rulesEn: [
      'Drag any of the 3 blocks onto the 10×10 grid.',
      'Completed rows and columns clear immediately for combo bonus points.',
      'Starts with 5 Undo charges; every 10 valid moves grants +1 Undo.',
    ],
  },
  {
    id: 'game2048',
    category: 'puzzle',
    title: 'Numara Kaydır',
    titleEn: 'Number Slide',
    desc: 'Aynı sayıları kaydırarak birleştir ve en yüksek kareye ulaş.',
    descEn: 'Slide and merge matching number tiles to reach higher powers of two.',
    hasDifficulty: false,
    controller: Game2048,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <rect x="2.5" y="2.5" width="23" height="23" rx="6" fill="currentColor"/>
      <text x="14" y="17.2" text-anchor="middle" font-size="8.2" font-weight="900" fill="var(--bg)">2→4</text>
    </svg>`,
    rules: [
      'Parmağınla kaydırarak (veya ok tuşlarıyla) tüm kareleri aynı yöne hareket ettir.',
      'Aynı sayıdaki iki kare çarpıştığında birleşerek iki katına çıkar.',
      'Oyun 5 geri alma hakkı ile başlar; her 10 hamlede +1 hak kazanırsın.',
    ],
    rulesEn: [
      'Swipe (or use Arrow/WASD keys) to slide all tiles in one direction.',
      'Two tiles with the same value merge into double their value.',
      'Starts with 5 Undo charges; every 10 valid moves grants +1 Undo.',
    ],
  },
  {
    id: 'minesweeper',
    category: 'puzzle',
    title: 'Mayın Tarlası',
    titleEn: 'Minesweeper',
    desc: 'Sayı ipuçlarını kullanarak mayınlara basmadan tüm kareleri aç.',
    descEn: 'Use number clues to reveal all safe tiles without triggering a mine.',
    hasDifficulty: true,
    controller: MinesweeperGame,
    diffMeta: { beginner: '8×10 • 10', easy: '9×12 • 16', medium: '10×14 • 26', hard: '12×16 • 42', extreme: '13×18 • 60' },
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="3" y="3" width="10" height="10" rx="3" fill="currentColor"/>
      <rect x="15" y="15" width="10" height="10" rx="3" fill="currentColor" opacity="0.35"/>
      <path d="M16 5v10M16 5l7 2.8-7 2.8" stroke="var(--danger)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M16 5l7 2.8-7 2.8Z" fill="var(--danger)"/>
      <text x="8" y="23" text-anchor="middle" font-size="9.5" font-weight="900" fill="currentColor">1</text>
    </svg>`,
    rules: ['İlk tıklama her zaman güvenlidir.', 'Alttan Kazma/Bayrak seçebilir veya kapalı kareye uzun basarak bayrak koyabilirsin.'],
    rulesEn: ['Your first tap is always safe.', 'Switch between Dig/Flag at the bottom, or long-press any hidden cell to flag it.'],
  },
  {
    id: 'sudoku',
    category: 'puzzle',
    title: 'Sudoku',
    titleEn: 'Sudoku',
    desc: 'Her satır, sütun ve 3×3 kutuda 1-9 rakamlarını eksiksiz yerleştir.',
    descEn: 'Fill every row, column, and 3×3 box with digits 1 through 9.',
    hasDifficulty: true,
    controller: SudokuGame,
    diffMeta: { beginner: '48', easy: '40', medium: '34', hard: '28', extreme: '23' },
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <circle cx="9" cy="9" r="5.2" fill="currentColor"/>
      <text x="9" y="11.8" text-anchor="middle" font-size="8" font-weight="900" fill="var(--bg)">9</text>
      <circle cx="19.5" cy="9" r="5.2" fill="currentColor" opacity="0.28"/>
      <circle cx="9" cy="19.5" r="5.2" fill="currentColor" opacity="0.28"/>
      <circle cx="19.5" cy="19.5" r="5.2" fill="currentColor"/>
      <text x="19.5" y="22.3" text-anchor="middle" font-size="8" font-weight="900" fill="var(--bg)">1</text>
    </svg>`,
    rules: ['Her satır, sütun ve 3×3 kutuda 1-9 rakamları birer kez yer almalıdır.', 'Kalem modu ile hücrelere olası notları yazabilirsin.'],
    rulesEn: ['Each row, column, and 3×3 box must contain digits 1–9 without repeats.', 'Toggle Pencil mode to take candidate notes.'],
  },
  {
    id: 'shikaku',
    category: 'puzzle',
    title: 'Shikaku',
    titleEn: 'Shikaku',
    desc: 'Izgarayı, her biri içindeki sayı kadar alana sahip dikdörtgenlere böl.',
    descEn: 'Divide the grid into rectangles so each contains one number equal to its area.',
    hasDifficulty: true,
    controller: ShikakuGame,
    diffMeta: { beginner: '5×5', easy: '6×6', medium: '7×7', hard: '8×8', extreme: '9×9' },
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="3" y="3" width="10" height="22" rx="2.5" fill="#54b7e0" fill-opacity="0.35" stroke="currentColor" stroke-width="1.8"/>
      <rect x="15" y="3" width="10" height="10" rx="2.5" fill="#f27474" fill-opacity="0.35" stroke="currentColor" stroke-width="1.8"/>
      <rect x="15" y="15" width="10" height="10" rx="2.5" fill="#56c271" fill-opacity="0.35" stroke="currentColor" stroke-width="1.8"/>
      <text x="8" y="16" text-anchor="middle" font-size="8.5" font-weight="900" fill="currentColor">6</text>
    </svg>`,
    rules: ['Parmağınla sürükleyerek dikdörtgen kutular çiz.', 'Her dikdörtgenin içinde tam 1 sayı bulunmalı ve kutunun alanı (en × boy) bu sayıya eşit olmalıdır.'],
    rulesEn: ['Drag across cells to draw non-overlapping rectangles.', 'Each rectangle must contain exactly one clue equal to its width × height area.'],
  },
  {
    id: 'blockfill',
    category: 'puzzle',
    title: 'Blok Doldur',
    titleEn: 'Block Fill',
    desc: 'Başlangıç noktasından tek bir kesintisiz çizgiyle tüm boş kareleri doldur.',
    descEn: 'Draw a single continuous path from start to fill every open cell on the board.',
    hasDifficulty: false,
    controller: BlockFillGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <path d="M6 6h16v8H6v8h16" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="6" cy="6" r="3" fill="#f7c948"/>
    </svg>`,
    rules: ['Başlangıç noktasından sürükleyerek tüm açık kareleri tek bir çizgiyle gez.', 'Geri dönmek için çizginin önceki karelerine dokunabilirsin.'],
    rulesEn: ['Drag from the starting dot to visit every non-wall square in one unbroken line.', 'Drag backward onto earlier squares to retract your path.'],
  },
  {
    id: 'colorlink',
    category: 'puzzle',
    title: 'Renk Bağla',
    titleEn: 'Multi Color Fill',
    desc: 'Diğer renk çizgilerini ezmeden tüm aynı renkli noktaları uçtan uca bağla.',
    descEn: 'Connect matching colored dots end-to-end without crossing other color pipes.',
    hasDifficulty: false,
    controller: ColorLinkGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <path d="M6 7h10v14h6" stroke="#e05a5a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M6 21h6V13" stroke="#54b7e0" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="6" cy="7" r="3.2" fill="#e05a5a"/><circle cx="22" cy="21" r="3.2" fill="#e05a5a"/>
      <circle cx="6" cy="21" r="3.2" fill="#54b7e0"/><circle cx="12" cy="13" r="3.2" fill="#54b7e0"/>
    </svg>`,
    rules: ['Aynı renkteki iki noktayı sürükleyerek birbirine bağla.', 'Çizgiler birbirini kesemez; tüm renk çiftleri bağlandığında kazanırsın!'],
    rulesEn: ['Drag between matching color dots to link every pair.', 'Pipes cannot cross each other—connect all color pairs to clear the stage!'],
  },
  {
    id: 'wordfinder',
    category: 'puzzle',
    title: 'Kelime Bulucu',
    titleEn: 'Word Finder',
    desc: 'Harf tablosunda gizlenen kelimeleri yatay, dikey veya çapraz sürükleyerek bul.',
    descEn: 'Swipe across horizontal, vertical, or diagonal letters to find all hidden words.',
    hasDifficulty: false,
    controller: WordFinderGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="3" y="6" width="22" height="8" rx="4" fill="#56c271" fill-opacity="0.35"/>
      <text x="14" y="13" text-anchor="middle" font-size="8" font-weight="900" fill="currentColor">A B C</text>
      <circle cx="19" cy="19" r="4.5" stroke="currentColor" stroke-width="2.2"/>
      <line x1="22.2" y1="22.2" x2="25" y2="25" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`,
    rules: ['Üstte listelenen 6 kelimeyi harf ızgarasında düz veya çapraz sürükleyerek işaretle.', 'Dil moduna (TR/EN) göre Türkçe veya İngilizce kelimeler üretilir.'],
    rulesEn: ['Drag in a straight 8-way line to highlight all 6 listed words.', 'Automatically uses English or Turkish word banks based on the EN/TR toggle.'],
  },
  {
    id: 'wordguess',
    category: 'puzzle',
    title: 'Kelime Tahmin',
    titleEn: 'Word Guess',
    desc: 'Gizli 5 harfli kelimeyi renk ipuçlarıyla 6 denemede bul!',
    descEn: 'Guess the hidden 5-letter word within 6 tries using color clues!',
    hasDifficulty: false,
    controller: WordGuessGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <rect x="2.5" y="8" width="7" height="12" rx="2" fill="#45a86b"/>
      <rect x="10.5" y="8" width="7" height="12" rx="2" fill="#e5a910"/>
      <rect x="18.5" y="8" width="7" height="12" rx="2" fill="currentColor" opacity="0.35"/>
      <text x="6" y="16.8" text-anchor="middle" font-size="7.5" font-weight="900" fill="#fff">W</text>
    </svg>`,
    rules: ['5 harfli bir kelime yazıp ✓ tuşuna bas.', 'Yeşil: doğru harf ve doğru yer. Sarı: harf kelimede var ama yeri farklı. Gri: harf yok.'],
    rulesEn: ['Type a 5-letter word and press ✓.', 'Green: right letter & spot. Yellow: in word, wrong spot. Gray: not in word.'],
  },
  {
    id: 'mahjong',
    category: 'puzzle',
    title: 'Mahjong',
    titleEn: 'Mahjong',
    desc: 'Üstü ve yanı açık eşleşen taşları bularak tüm katmanları temizle.',
    descEn: 'Match free identical tiles to clear all stacked layers.',
    hasDifficulty: true,
    controller: MahjongGame,
    diffMeta: { beginner: '24', easy: '36', medium: '48', hard: '60', extreme: '72' },
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="4" y="4" width="16" height="20" rx="3.5" fill="var(--bg)" stroke="currentColor" stroke-width="2"/>
      <text x="12" y="17.5" text-anchor="middle" font-size="11" font-weight="900" fill="var(--danger)">中</text>
      <rect x="8" y="2" width="16" height="20" rx="3.5" fill="currentColor" opacity="0.18"/>
    </svg>`,
    rules: ['Üzeri kapalı olmayan ve sol veya sağ yanı açık olan aynı iki taşı eşleştir.'],
    rulesEn: ['Pair identical tiles that have no tile on top and at least one free left/right side.'],
  },
  {
    id: 'watersort',
    category: 'puzzle',
    title: 'Water Sort',
    titleEn: 'Water Sort',
    desc: 'Renkli sıvıları tüplere dökerek her tüpte tek bir renk topla.',
    descEn: 'Pour colored liquids between tubes until each tube holds a single color.',
    hasDifficulty: false,
    controller: WaterSortGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="6" y="4" width="6" height="20" rx="3" stroke="currentColor" stroke-width="1.8"/>
      <rect x="7" y="13" width="4" height="10" rx="2" fill="#54b7e0"/>
      <rect x="16" y="4" width="6" height="20" rx="3" stroke="currentColor" stroke-width="1.8"/>
      <rect x="17" y="10" width="4" height="13" rx="2" fill="#f27474"/>
    </svg>`,
    rules: ['Sıvıyı yalnızca aynı rengin üzerine veya boş bir tüpe dökebilirsin.'],
    rulesEn: ['You can only pour liquid onto the same top color or into an empty tube.'],
  },
  {
    id: 'sandfall',
    category: 'puzzle',
    title: 'Sand Fall',
    titleEn: 'Sand Fall',
    desc: 'Düşen kum bloklarını yerleştir; aynı renk uçtan uca bağlanınca silinir!',
    descEn: 'Drop crumbling sand blocks; connect one color from left wall to right wall to clear!',
    hasDifficulty: false,
    controller: SandFallGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <path d="M4 22 Q14 14 24 22 L24 24 L4 24 Z" fill="#f7c948"/>
      <path d="M4 18 Q14 10 24 18 L24 22 Q14 14 4 22 Z" fill="#f27474"/>
      <rect x="11" y="4" width="6" height="6" rx="1.5" fill="#54b7e0"/>
    </svg>`,
    rules: ['Bloklar yere değdiğinde kum taneciklerine dönüşür.', 'Aynı renk kum sol duvardan sağ duvara bağlandığında patlayarak temizlenir!'],
    rulesEn: ['Blocks crumble into flowing sand grains upon landing.', 'Connect a single color continuously from the left wall to the right wall to clear it!'],
  },
  {
    id: 'soundmemory',
    category: 'puzzle',
    title: 'Sound Memory',
    titleEn: 'Sound Memory',
    desc: 'Yanan renkleri ve çalan notaları hafızanda tut, sırayı tekrarla.',
    descEn: 'Watch and listen to the musical color sequence, then repeat it.',
    hasDifficulty: false,
    controller: SoundMemoryGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <rect x="4" y="4" width="9" height="9" rx="3" fill="#f27474"/>
      <rect x="15" y="4" width="9" height="9" rx="3" fill="#54b7e0"/>
      <rect x="4" y="15" width="9" height="9" rx="3" fill="#f7c948"/>
      <rect x="15" y="15" width="9" height="9" rx="3" fill="#56c271"/>
    </svg>`,
    rules: ['Çalan renk ve nota dizisini her tur bir adım uzatarak tekrarla.'],
    rulesEn: ['Repeat the growing sequence of tones and lit pads without a mistake.'],
  },
  {
    id: 'hangman',
    category: 'puzzle',
    title: 'Adam Asmaca',
    titleEn: 'Hangman',
    desc: 'AI gizli bir kelime seçsin, sen bul; ya da arkadaşlarınla oyna!',
    descEn: 'Let the AI pick a secret word and guess it, or play with friends!',
    hasDifficulty: false,
    controller: HangmanHostGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <line x1="5" y1="24" x2="17" y2="24"/><line x1="9" y1="24" x2="9" y2="4"/><line x1="9" y1="4" x2="19" y2="4"/><line x1="19" y1="4" x2="19" y2="8"/>
      <circle cx="19" cy="11" r="2.8" stroke="var(--danger)"/><line x1="19" y1="14" x2="19" y2="20" stroke="var(--danger)"/>
    </svg>`,
    rules: ['AI modunda uygulama kategoriden gizli bir kelime seçer; harflere dokunarak (veya klavyeyle) tahmin et, 6 hatada adam asılır.', 'Arkadaşla modunda gizli kelimeyi yazıp tahtayı başlat; söylenen harflere dokunarak ekranı yönet.'],
    rulesEn: ['In AI mode the app picks a secret word from a category; tap letters (or type) to guess, 6 misses and you are hanged.', 'In Friends mode enter your secret word, then tap letters as players guess them aloud.'],
  },
  {
    id: 'trafficjam',
    category: 'puzzle',
    title: 'Trafik Çıkışı',
    titleEn: 'Traffic Jam',
    desc: 'Otoparktaki araçları ileri-geri kaydırarak kırmızı arabayı çıkışa ulaştır!',
    descEn: 'Slide blocking cars and trucks out of the way so the red car reaches the EXIT!',
    hasDifficulty: false,
    controller: TrafficJamGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="3" y="10" width="13" height="8" rx="3" fill="#e04f4f"/>
      <rect x="18" y="4" width="7" height="18" rx="3" fill="#f7c948"/>
      <path d="M8 14h5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
    rules: ['Yatay araçlar yalnızca sağa-sola, dikey araçlar yalnızca yukarı-aşağı kayar.', 'Kırmızı yıldızlı arabayı sağdaki EXIT kapısına ulaştırdığında kazanırsın!'],
    rulesEn: ['Horizontal vehicles slide left-right; vertical vehicles slide up-down.', 'Clear the path so the red star car can drive out the right-side EXIT!'],
  },
  {
    id: 'solitaire',
    category: 'card',
    title: 'Solitaire',
    titleEn: 'Solitaire',
    desc: 'Klasik Klondike: 4 desteyi As’tan Papaz’a sırayla tamamla.',
    descEn: 'Classic Klondike: build all 4 suit foundations from Ace to King.',
    hasDifficulty: true,
    controller: SolitaireGame,
    diffMeta: { beginner: 'Draw 1+', easy: 'Draw 1', medium: 'Draw 3', hard: '3 Pass', extreme: '1 Pass' },
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="4" y="4" width="13" height="18" rx="3" fill="currentColor" opacity="0.35"/>
      <rect x="10" y="6" width="14" height="19" rx="3" fill="var(--bg)" stroke="currentColor" stroke-width="2"/>
      <path d="M17 11.5l3.2 4-3.2 4-3.2-4z" fill="var(--card-red)"/>
    </svg>`,
    rules: ['Üstteki 4 temel alanına her simgeden A → K diz; alt sütunlarda zıt renk azalan sıra kur.'],
    rulesEn: ['Build foundations A → K by suit; stack tableau columns down in alternating colors.'],
  },
  {
    id: 'spider',
    category: 'card',
    title: 'Spider',
    titleEn: 'Spider Solitaire',
    desc: '10 sütunda aynı türden Papaz’dan As’a 8 tam seri oluştur.',
    descEn: 'Build 8 same-suit runs from King down to Ace across 10 columns.',
    hasDifficulty: true,
    controller: SpiderGame,
    diffMeta: { beginner: '1 Suit', easy: '1 Suit', medium: '2 Suits', hard: '4 Suits', extreme: '4 Suits+' },
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <circle cx="14" cy="14" r="5" fill="currentColor"/>
      <path d="M9 12L4 8M9 14H3M9 16L4 20M19 12l5-4M19 14h6M19 16l5 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
    rules: ['Bir kartı, değeri bir büyük olan herhangi bir kartın üzerine koyabilirsin (tür/renk fark etmez).', 'Grup halinde yalnızca AYNI TÜRDEN sıralı kartlar taşınabilir (ör. 9♥ 8♥ 7♥). Karışık türdeki diziler tek tek taşınır.', 'Boş sütuna her kart konabilir. Aynı türden K → A tam seri otomatik toplanır; 8 seri tamamla.', 'Desteden dağıtmak için hiçbir sütun boş olmamalı.'],
    rulesEn: ['Any card can go on a card one rank higher, regardless of suit.', 'Only runs of the SAME suit (e.g. 9♥ 8♥ 7♥) move as a group; mixed-suit runs move card by card.', 'Any card may go into an empty column. Complete same-suit K → A runs are cleared; clear all 8 to win.', 'You cannot deal from the stock while a column is empty.'],
  },
  {
    id: 'freecell',
    category: 'card',
    title: 'FreeCell',
    titleEn: 'FreeCell',
    desc: '4 serbest hücreyi akıllıca kullanıp tüm 52 kartı temele taşı.',
    descEn: 'Use 4 free cells strategically to move all 52 cards to the foundations.',
    hasDifficulty: false,
    controller: FreeCellGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="3" y="4" width="6" height="8" rx="1.8" stroke="currentColor" stroke-width="1.8"/>
      <rect x="11" y="4" width="6" height="8" rx="1.8" stroke="currentColor" stroke-width="1.8"/>
      <rect x="19" y="4" width="6" height="8" rx="1.8" fill="currentColor"/>
      <rect x="5" y="15" width="18" height="9" rx="2.5" fill="currentColor" opacity="0.25"/>
    </svg>`,
    rules: ['Sol üstteki 4 serbest hücreye geçici kart park ederek sağ üstteki 4 temeli A → K diz.'],
    rulesEn: ['Park single cards in the 4 free cells while building all 4 foundations A → K.'],
  },
  {
    id: 'blackjack',
    category: 'card',
    title: 'Blackjack 21',
    titleEn: 'Blackjack 21',
    desc: '21’i aşmadan kasadan daha yüksek ele ulaş ve fişlerini katla.',
    descEn: 'Beat the dealer without busting over 21 to grow your chip stack.',
    hasDifficulty: false,
    controller: BlackjackGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <rect x="3" y="3" width="22" height="22" rx="6" fill="currentColor"/>
      <text x="14" y="18.2" text-anchor="middle" font-size="11.5" font-weight="900" fill="var(--bg)">21</text>
    </svg>`,
    rules: ['21’i geçmeden kasadan yüksek ele ulaş. Kasa 17’de durur; Blackjack 3:2 öder.', 'Kasa Blackjack yaparsa el hemen biter. İlk iki kartla 2× Katla; aynı değerdeki iki kartı Böl (As bölününce her ele 1 kart).'],
    rulesEn: ['Beat the dealer without going over 21. Dealer stands on 17; Blackjack pays 3:2.', 'A dealer Blackjack ends the hand at once. Double on your first two cards; Split equal-value pairs (split Aces get one card each).'],
  },
  {
    id: 'uno',
    category: 'card',
    title: 'Renk Kartları',
    titleEn: 'Color Cards',
    desc: 'Renk veya sayı eşleştir, +2/+4 ve yön kartlarıyla ilk sen bitir.',
    descEn: 'Match colors or numbers and use action & wild cards to empty your hand first.',
    hasDifficulty: false,
    controller: UnoGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <rect x="4" y="4" width="14" height="20" rx="3.5" fill="#e05a5a" transform="rotate(-10 11 14)"/>
      <rect x="10" y="4" width="14" height="20" rx="3.5" fill="#3b82c4" transform="rotate(8 17 14)"/>
      <text x="17" y="17.5" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fff">+4</text>
    </svg>`,
    rules: ['Ortadaki kartın rengine veya sembolüne uyan kartı at; ilk bitiren kazanır.', 'Uyan kartın yoksa 1 kart çek; çektiğin kart uyuyorsa hemen oynayabilir ya da PAS diyebilirsin.', '+4 yalnızca elinde aktif renkte kart yokken oynanabilir.'],
    rulesEn: ['Play a card matching the active color or symbol; first player with 0 cards wins.', 'If you cannot play, draw 1; if it fits you may play it at once or PASS.', 'Wild +4 may only be played when you hold no card of the active color.'],
  },
  {
    id: 'okey',
    category: 'card',
    title: 'Okey',
    titleEn: 'Turkish Okey',
    desc: '1-4 kişilik sıralı veya yapay zekalı 106 taşlı klasik Okey.',
    descEn: '106-tile classic Turkish Rummy for 1–4 players (Pass & Play or AI).',
    hasDifficulty: false,
    controller: OkeyGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="4" y="3" width="20" height="22" rx="4" fill="var(--bg)" stroke="currentColor" stroke-width="2"/>
      <text x="14" y="15.5" text-anchor="middle" font-size="10.5" font-weight="900" fill="var(--danger)">13</text>
      <circle cx="14" cy="20.5" r="2.2" fill="var(--danger)"/>
    </svg>`,
    rules: ['Üstten 1-4 oyuncu seçebilirsin. 14 taşı per (aynı sayı, farklı renk) ve serilerle (aynı renk ardışık; 12-13-1 geçerli, 13-1-2 geçersiz) dizip 15. taşı seçerek Bitir!', 'Okey taşı (göstergenin bir fazlası) joker olarak her taşın yerine geçer; sahte okey okey taşının değerini alır. 7 çift ile de bitirebilirsin.'],
    rulesEn: ['Supports 1–4 human players + AI. Arrange 14 tiles into sets and runs (12-13-1 is valid, 13-1-2 is not) and pick a 15th tile to finish.', 'The okey tile (indicator + 1) is a joker; false jokers play as the okey tile. Seven pairs also wins.'],
  },
  {
    id: 'okey101',
    category: 'card',
    title: '101 Okey',
    titleEn: '101 Okey',
    desc: '1-4 kişilik 21 taşlı 101 Okey: 101+ puanla elini yere aç!',
    descEn: '21-tile 101 Okey for 1–4 players: meld 101+ points onto the table!',
    hasDifficulty: false,
    controller: Okey101Game,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="3" y="4" width="22" height="20" rx="4" fill="currentColor"/>
      <text x="14" y="17.5" text-anchor="middle" font-size="9.5" font-weight="900" fill="var(--bg)">101</text>
    </svg>`,
    rules: ['Elini açmak için per/serilerin toplamı en az 101 olmalı veya 5 çiftin olmalı. Okey taşı joker sayılır.', 'Açtıktan sonra yeni per indirebilir veya seçtiğin taşı yerdeki perlere İşle’yebilirsin. Yandan taş, ancak aynı elde kullanılacaksa alınır.', 'Son taşını yere atan biter (-101). Açmayanlar +202, açanlar elde kalan taş toplamı kadar ceza alır.'],
    rulesEn: ['Open with melds worth 101+ points or with 5 pairs. The okey tile is a joker.', 'After opening, lay new melds or attach tiles to melds on the table. A side tile may only be taken if you use it that turn.', 'Discarding your last tile wins (-101). Unopened players get +202, opened players the sum of their remaining tiles.'],
  },
  {
    id: 'chess',
    category: 'card',
    title: 'Satranç',
    titleEn: 'Chess',
    desc: 'Yapay zekaya karşı (5 zorluk) veya 2 kişilik klasik 8×8 satranç.',
    descEn: 'Classic 8×8 Chess against 5 AI levels or 2-player local pass-and-play.',
    hasDifficulty: true,
    controller: ChessGame,
    diffMeta: { beginner: 'Lv.1', easy: 'Lv.2', medium: 'Lv.3', hard: 'Lv.4', extreme: 'Lv.5' },
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <text x="14" y="21" text-anchor="middle" font-size="21" fill="currentColor">♞</text>
    </svg>`,
    rules: ['Üstten vs AI veya 2 Kişilik seç. Karşı şahı mat ettiğinde kazanırsın.', 'Rok (kısa/uzun), geçerken alma ve piyon terfisi (Vezir/Kale/Fil/At seçimi) desteklenir.', 'Pat, yetersiz materyal, 50 hamle kuralı ve 3 kez tekrar beraberliktir.'],
    rulesEn: ['Toggle vs AI or 2 Players in the top bar. Checkmate the opposing King to win.', 'Castling, en passant and pawn promotion (choose Q/R/B/N) are supported.', 'Stalemate, insufficient material, the 50-move rule and threefold repetition are draws.'],
  },
  {
    id: 'checkers',
    category: 'card',
    title: 'Dama',
    titleEn: 'Checkers',
    desc: 'Yapay zekaya karşı veya 2 kişilik klasik 8×8 dama.',
    descEn: 'Classic 8×8 Checkers with mandatory captures — vs AI or 2 Players.',
    hasDifficulty: false,
    controller: CheckersGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <circle cx="11" cy="15" r="7" fill="currentColor" opacity="0.35"/>
      <circle cx="16" cy="12" r="7" fill="currentColor"/>
      <text x="16" y="15" text-anchor="middle" font-size="9" fill="var(--bg)">♛</text>
    </svg>`,
    rules: ['Taşlar çapraz ileri gider; dama olan taş geri de gidebilir. Yeme zorunludur.', 'Yedikten sonra aynı taş tekrar yiyebiliyorsa yemeye devam etmek zorundadır. Son sıraya ulaşan taş dama olur.'],
    rulesEn: ['Pieces move diagonally forward; kings move both ways. Captures are mandatory.', 'After a capture the same piece must keep jumping while it can. Reaching the last row crowns a king.'],
  },
  {
    id: 'tictactoe',
    category: 'card',
    title: 'Tic-Tac-Toe',
    titleEn: 'Tic-Tac-Toe',
    desc: 'Yenilmez yapay zekaya karşı veya 2 kişilik hızlı XOX.',
    descEn: 'Fast XOX against an unbeatable Minimax AI or 2-Player local mode.',
    hasDifficulty: false,
    controller: TicTacToeGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
      <line x1="6" y1="6" x2="12" y2="12"/><line x1="12" y1="6" x2="6" y2="12"/>
      <circle cx="19" cy="19" r="3.8" stroke="var(--danger)"/>
    </svg>`,
    rules: ['3 işareti yatay, dikey veya çapraz ilk sıralayan kazanır.'],
    rulesEn: ['Align 3 marks horizontally, vertically, or diagonally to win.'],
  },
  {
    id: 'backgammon',
    category: 'card',
    title: 'Tavla',
    titleEn: 'Backgammon',
    desc: 'Ahşap kasalı, üçgen haneli gerçek 24 haneli tavla (vs AI / 2 Kişilik).',
    descEn: 'Authentic wooden 24-point Backgammon with dice, bar, and bearing off.',
    hasDifficulty: false,
    controller: BackgammonGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <rect x="4" y="4" width="20" height="20" rx="5" fill="currentColor"/>
      <circle cx="10" cy="10" r="2" fill="var(--bg)"/><circle cx="18" cy="10" r="2" fill="var(--bg)"/>
      <circle cx="14" cy="14" r="2" fill="var(--bg)"/>
      <circle cx="10" cy="18" r="2" fill="var(--bg)"/><circle cx="18" cy="18" r="2" fill="var(--bg)"/>
    </svg>`,
    rules: ['Başta iki taraf birer zar atar, büyük atan iki zarla başlar. Çift gelirse 4 hamle yapılır.', 'Mümkünse iki zarın ikisi de oynanmalı; yalnızca biri oynanabiliyorsa büyük zar oynanır. Kırık taş önce girmelidir.', 'Tüm pullar iç sahadayken toplanır: tam zarla, ya da daha geride pul yoksa büyük zarla. Rakip hiç toplayamadıysa mars olur.'],
    rulesEn: ['Each side rolls one die to start; the higher roll moves first using both dice. Doubles give 4 moves.', 'You must use both dice when possible; if only one can be used, play the larger. Checkers on the bar must enter first.', 'Bear off once all checkers are home: with an exact roll, or a higher roll if no checker is farther back. Winning before the opponent bears off any is a gammon.'],
  },
  {
    id: 'soccerpool',
    category: 'card',
    title: 'Soccer Pool',
    titleEn: 'Soccer Pool',
    desc: 'Parmak futbolu! Taşını geriye çekip şut at, 3 gol atan kazanır.',
    descEn: 'Turn-based disc soccer! Pull back to shoot—first to 3 goals wins.',
    hasDifficulty: false,
    controller: SoccerPoolGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <circle cx="14" cy="14" r="10" fill="#2d7a47"/>
      <circle cx="14" cy="14" r="5" fill="#ffffff"/>
    </svg>`,
    rules: ['Kendi taşından geriye doğru çekip bırakarak topa vur. 3 gol atan kazanır.'],
    rulesEn: ['Drag back from any of your team discs to aim and shoot. First to 3 goals wins.'],
  },
  {
    id: 'flappy',
    category: 'arcade',
    title: 'Kanat Byte',
    titleEn: 'Wing Byte',
    desc: 'Ekrana dokunarak kanat çırp, sütunların arasından süzül.',
    descEn: 'Tap to flap and glide cleanly between incoming pipe gaps.',
    hasDifficulty: false,
    controller: FlappyGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <circle cx="13" cy="14" r="8" fill="#f7b731"/>
      <circle cx="16" cy="11.5" r="2.2" fill="#fff"/>
      <circle cx="16.8" cy="11.5" r="1" fill="#1e2436"/>
      <path d="M20 13l5 1.8-5 1.8z" fill="#eb5e28"/>
    </svg>`,
    rules: ['Dokunarak veya Boşluk tuşuyla zıpla, engellere çarpma.'],
    rulesEn: ['Tap or press Space to flap through the gaps without hitting pipes.'],
  },
  {
    id: 'bounce',
    category: 'arcade',
    title: 'Sky Bounce',
    titleEn: 'Sky Bounce',
    desc: 'Topu platformlardan zıplatarak gökyüzüne doğru tırman.',
    descEn: 'Steer the bouncing ball higher and higher across normal, moving, and boost pads.',
    hasDifficulty: false,
    controller: BounceUpGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <circle cx="14" cy="10" r="5" fill="#f27474"/>
      <rect x="6" y="19" width="16" height="4.5" rx="2.2" fill="currentColor"/>
    </svg>`,
    rules: ['Parmağını sağa/sola kaydırarak topu platformlara yönlendir.'],
    rulesEn: ['Drag left/right or use Arrow keys to land on platforms and climb higher.'],
  },
  {
    id: 'helixdrop',
    category: 'arcade',
    title: 'Helix Drop',
    titleEn: 'Helix Drop',
    desc: 'Kuleden aşağı in! Üst üste boşluktan geçince hızlanıp platformları kır!',
    descEn: 'Drop down the tower! Pass 2+ gaps in a row to ignite Smash Mode and shatter platforms!',
    hasDifficulty: false,
    controller: HelixDropGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="4" y="17" width="8" height="4" rx="2" fill="currentColor"/>
      <rect x="16" y="17" width="8" height="4" rx="2" fill="var(--danger)"/>
      <circle cx="14" cy="10" r="4.5" fill="#ff6b35"/>
    </svg>`,
    rules: ['Platformları döndürerek boşluklardan in; 2+ boşlukta top alev alır ve alt platformu kırar!'],
    rulesEn: ['Rotate the tower to drop through gaps; 2+ consecutive gaps trigger platform-shattering Smash Mode!'],
  },
  {
    id: 'flicker',
    category: 'arcade',
    title: 'Neon Drift',
    titleEn: 'Neon Drift',
    desc: 'Çift yörüngede hızlanırken tek dokunuşla şerit değiştirip engellerden kaç.',
    descEn: 'Switch between inner and outer neon orbits to dodge hazards and grab orbs.',
    hasDifficulty: false,
    controller: FlickerDriftGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <circle cx="14" cy="14" r="10" stroke="currentColor" stroke-width="2" opacity="0.35"/>
      <circle cx="14" cy="14" r="6" stroke="currentColor" stroke-width="2" opacity="0.6"/>
      <circle cx="20" cy="14" r="3" fill="currentColor"/>
      <rect x="12" y="2.5" width="4" height="4" rx="1" fill="var(--danger)"/>
    </svg>`,
    rules: ['Dokunarak iç ve dış yörünge arasında anında geçiş yap.'],
    rulesEn: ['Tap anywhere or press Space to switch orbits and avoid red blocks.'],
  },
  {
    id: 'tetris',
    category: 'arcade',
    title: 'Düşen Bloklar',
    titleEn: 'Block Drop',
    desc: 'Düşen blokları döndürüp yerleştir, tam satırları temizle.',
    descEn: 'Rotate and stack falling tetrominoes to clear horizontal lines.',
    hasDifficulty: false,
    controller: TetrisGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <rect x="10.5" y="5" width="7" height="7" rx="1.6" fill="#a579d6"/>
      <rect x="3.5" y="12.5" width="7" height="7" rx="1.6" fill="#a579d6"/>
      <rect x="10.5" y="12.5" width="7" height="7" rx="1.6" fill="#a579d6"/>
      <rect x="17.5" y="12.5" width="7" height="7" rx="1.6" fill="#a579d6"/>
    </svg>`,
    rules: ['Blokları döndür ve boşluk bırakmadan yatay satırları tamamla.'],
    rulesEn: ['Move, rotate, and drop tetrominoes to complete full 10-cell rows.'],
  },
  {
    id: 'pacman',
    category: 'arcade',
    title: 'Labirent Yemi',
    titleEn: 'Maze Muncher',
    desc: 'Labirentteki tüm noktaları topla, güç küresiyle hayaletleri avla.',
    descEn: 'Chomp every pellet in the maze and grab power orbs to turn the tables on ghosts.',
    hasDifficulty: false,
    controller: PacmanGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <path d="M14 14 L23 8 A10.5 10.5 0 1 0 23 20 Z" fill="#f7c948"/>
    </svg>`,
    rules: ['Labirentteki tüm yemleri topla; büyük sarı küreler hayaletleri maviye çevirir.'],
    rulesEn: ['Clear all pellets; eating golden power orbs turns ghosts blue so you can catch them.'],
  },
  {
    id: 'pinball',
    category: 'arcade',
    title: 'Ink Pinball',
    titleEn: 'Ink Pinball',
    desc: 'INKS tarzı sanatsal langırt: renkli hedefleri vurup harita atla!',
    descEn: 'INKS-style artistic pinball: splatter colorful targets to unlock 5 rotating maps!',
    hasDifficulty: false,
    controller: InkPinballGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <circle cx="10" cy="9" r="3.5" fill="#f27474"/>
      <circle cx="18.5" cy="11" r="3" fill="#54b7e0"/>
      <path d="M5 20l7 3M23 20l-7 3" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
      <circle cx="14" cy="16" r="2.5" fill="currentColor"/>
    </svg>`,
    rules: ['Sol/Sağ paletlerle topu yukarı fırlat; tüm bloklar kırılınca yeni haritaya geçilir!'],
    rulesEn: ['Use Left/Right flippers to shatter every ink block and advance across 5 table maps!'],
  },
  {
    id: 'snake',
    category: 'arcade',
    title: 'Snakes',
    titleEn: 'Snakes',
    desc: 'Klasik yılan oyunu — Duvara Çarpma veya Duvar Geçişi modlu!',
    descEn: 'Classic Snake with live Solid Wall vs Wrap-Around border mode toggle!',
    hasDifficulty: false,
    controller: SnakeGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <path d="M5 19h8v-5h6V9" stroke="#45a86b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="22" cy="9" r="3" fill="#e05a5a"/>
    </svg>`,
    rules: ['Üstteki Duvar: Çarp / Geçiş butonuyla kenarlardan karşıya geçme modunu istediğin an değiştirebilirsin!'],
    rulesEn: ['Use the top Wall: Solid / Wrap button anytime to switch between deadly borders and wrap-around edges!'],
  },
  {
    id: 'fruitslicer',
    category: 'arcade',
    title: 'Fruit Slicer',
    titleEn: 'Fruit Slicer',
    desc: 'Fırlayan meyveleri parmağınla dilimle, bombalardan kaç!',
    descEn: 'Swipe across flying fruits to slice them while avoiding bombs!',
    hasDifficulty: false,
    controller: FruitSlicerGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <path d="M6 16 A9 9 0 0 0 22 16 Z" fill="#e05a5a" stroke="#56c271" stroke-width="2.5"/>
    </svg>`,
    rules: ['Parmağını sürükleyerek meyveleri kes; bombalara dokunma!'],
    rulesEn: ['Swipe across arcing fruits to score; slicing a bomb ends the game!'],
  },
  {
    id: 'tower',
    category: 'arcade',
    title: 'Stack Tower',
    titleEn: 'Stack Tower',
    desc: 'Blokları tam üst üste bırak; taşan kısım kesilir ve kule daralır!',
    descEn: 'Drop sliding slabs right on target—overhanging edges get sliced off!',
    hasDifficulty: false,
    controller: StackTowerGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <rect x="4" y="19" width="20" height="4.5" rx="2" fill="#54b7e0"/>
      <rect x="7" y="13.5" width="14" height="4.5" rx="2" fill="#8fd14f"/>
      <rect x="10" y="8" width="8" height="4.5" rx="2" fill="#f7c948"/>
    </svg>`,
    rules: ['Hareketli bloğu tam hizada bırakarak kuleyi olabildiğince yükselt.'],
    rulesEn: ['Tap at the right moment to stack blocks cleanly; misalignments shrink your platform.'],
  },
  {
    id: 'pool',
    category: 'arcade',
    title: 'Bilardo (8-Ball)',
    titleEn: '8-Ball Pool',
    desc: '6 delikli bilardo masasında nişan al ve tüm topları ceplere sok.',
    descEn: 'Aim and shoot on a 6-pocket billiards table to pot every ball.',
    hasDifficulty: false,
    controller: PoolGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <circle cx="14" cy="14" r="10" fill="#1e2436"/>
      <circle cx="14" cy="14" r="5" fill="#ffffff"/>
      <text x="14" y="16.8" text-anchor="middle" font-size="8" font-weight="900" fill="#1e2436">8</text>
    </svg>`,
    rules: ['Beyaz toptan geriye doğru çekerek nişan al ve tüm topları deliklere sok.'],
    rulesEn: ['Drag back from the cue ball to aim and pot all 10 object balls.'],
  },
  {
    id: 'pool3ball',
    category: 'arcade',
    title: '3 Top Bilardo',
    titleEn: '3-Ball Carom',
    desc: 'Deliksiz karambol! Tek vuruşta hem sarı hem kırmızı topa değdir.',
    descEn: 'Pocketless carom billiards! Hit both the yellow and red balls in one shot.',
    hasDifficulty: false,
    controller: Pool3BallGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <circle cx="9" cy="18" r="5" fill="#ffffff" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="19" cy="18" r="5" fill="#f7c948"/>
      <circle cx="14" cy="9" r="5" fill="#e05a5a"/>
    </svg>`,
    rules: ['Tek atışta hem sarı hem kırmızı topa çarparsan +1, 3 bantla çarparsan +3 sayı alırsın!'],
    rulesEn: ['Hit both object balls in one shot for +1 Carom, or hit 3+ cushions for a +3 Three-Cushion bonus!'],
  },
  {
    id: 'pingpong',
    category: 'arcade',
    title: 'Ping Pong',
    titleEn: 'Ping Pong',
    desc: 'Hızlı masa tenisi — yapay zekaya karşı veya 2 kişilik bölünmüş ekran!',
    descEn: 'Fast table tennis — play vs AI or 2-Player split-screen on one device!',
    hasDifficulty: false,
    controller: PingPongGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="6" y="20" width="16" height="4" rx="2" fill="currentColor"/>
      <rect x="6" y="4" width="16" height="4" rx="2" fill="var(--danger)"/>
      <circle cx="14" cy="14" r="3" fill="currentColor"/>
    </svg>`,
    rules: ['7 sayıya ilk ulaşan kazanır. Üstten vs AI / 2 Kişilik seçebilirsin.'],
    rulesEn: ['First to 7 points wins. Toggle vs AI or 2-Player touch mode in the top bar.'],
  },
  {
    id: 'brickbreaker',
    category: 'arcade',
    title: 'Tuğla Kırıcı',
    titleEn: 'Bricks Breaker',
    desc: 'Nişan al ve çoklu top yağmuru göndererek sayılı tuğlaları yere inmeden kır!',
    descEn: 'Aim your laser sight and fire volleys of balls to smash numbered bricks before they reach the floor!',
    hasDifficulty: false,
    controller: BrickBreakerGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="3" y="4" width="10" height="7" rx="2" fill="#54b7e0"/>
      <rect x="15" y="4" width="10" height="7" rx="2" fill="#f27474"/>
      <circle cx="11" cy="18" r="2.8" fill="currentColor"/>
      <circle cx="16" cy="22" r="2.8" fill="currentColor"/>
    </svg>`,
    rules: ['Parmağını sürükleyerek kesikli nişan çizgisini ayarla ve bırakarak tüm toplarını fırlat.', 'Yeşil halkaları vurarak her tur attığın top sayısını artır!'],
    rulesEn: ['Drag to aim the dotted trajectory and release to fire your ball stream.', 'Hit green orbs to permanently add +1 ball to every volley!'],
  },
  {
    id: 'paddlebreaker',
    category: 'arcade',
    title: 'Raket Tuğla Kırıcı',
    titleEn: 'Paddle Breaker',
    desc: 'Tek topu fırlat, geri dönen topu raketinle yakalayıp sektirerek tüm tuğlaları temizle!',
    descEn: 'Launch a single ball and catch & bounce it off your sliding paddle to clear every brick!',
    hasDifficulty: false,
    controller: PaddleBreakerGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="4" y="4" width="6" height="4" rx="1.2" fill="#f27474"/>
      <rect x="11" y="4" width="6" height="4" rx="1.2" fill="#f7c948"/>
      <rect x="18" y="4" width="6" height="4" rx="1.2" fill="#56c271"/>
      <circle cx="15" cy="15" r="3" fill="currentColor"/>
      <rect x="6" y="22" width="16" height="4" rx="2" fill="currentColor"/>
    </svg>`,
    rules: ['Raketini sağa-sola kaydırarak geri dönen tek topu karşıla ve yukarı sektir.', 'Mavi/yeşil güçlendirmeleri (Geniş Raket, Ateş Topu, Çift Lazer, Mıknatıs, Kalkan) topla; kırmızı/mor debuff kapsüllerine (Dar Raket, Ters Yön, Hızlı/Hayalet Top) dikkat et!'],
    rulesEn: ['Slide your paddle horizontally to catch the returning ball and bounce it back up.', 'Collect timed buffs (Wide, Fireball, Twin Lasers, Magnet, Shield) and watch out for red/purple debuffs (Shrink, Reverse, Hyper/Ghost Ball)!'],
  },
  {
    id: 'carracing',
    category: 'arcade',
    title: 'Otoyol Yarışı',
    titleEn: 'Turbo Racer',
    desc: '4 şeritli otoyolda makas at, altınları ve Nitro şimşeklerini topla!',
    descEn: 'Weave through 4 lanes of highway traffic, grab coins, and ignite Nitro boosts!',
    hasDifficulty: false,
    controller: CarRacingGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="8" y="4" width="12" height="20" rx="4" fill="#e04f4f"/>
      <rect x="13" y="4" width="2" height="20" fill="#ffffff"/>
      <rect x="10" y="8" width="8" height="4" rx="1.5" fill="#1e2436"/>
    </svg>`,
    rules: ['Sol/Sağ şerit butonları, ekran dokunuşu veya yön tuşlarıyla araçların arasından sıyrıl.', 'Mavi ⚡ Nitro ikonu geçici hız patlaması ve çarpışma koruması sağlar!'],
    rulesEn: ['Tap Left/Right or use Arrow keys to switch lanes and dodge rival cars.', 'Grab blue ⚡ Nitro bolts for an invincible high-speed burst!'],
  },
  {
    id: 'wordhunt60',
    category: 'puzzle',
    title: 'Kelime Avı',
    titleEn: 'Word Rush (60s)',
    desc: '60 saniyede 4×4 harf tablosunda parmağını sürükleyerek en çok kelimeyi türet!',
    descEn: 'Swipe adjacent letters on a 4×4 board to form as many words as you can in 60 seconds!',
    hasDifficulty: false,
    controller: WordHunt60Game,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <rect x="3" y="3" width="10" height="10" rx="2.5" fill="var(--accent)"/>
      <rect x="15" y="3" width="10" height="10" rx="2.5" fill="currentColor" opacity="0.22"/>
      <rect x="3" y="15" width="10" height="10" rx="2.5" fill="currentColor" opacity="0.22"/>
      <rect x="15" y="15" width="10" height="10" rx="2.5" fill="#f7c948"/>
      <text x="8" y="10.8" text-anchor="middle" font-size="7.5" font-weight="900" fill="#fff">K</text>
      <text x="20" y="22.8" text-anchor="middle" font-size="7.5" font-weight="900" fill="#111">A</text>
    </svg>`,
    rules: ['Komşu harfleri (yatay, dikey veya çapraz) sürükleyerek en az 3 harfli anlamlı kelimeler türet.', 'Oyun 60 saniye sürer; son 10 saniyede saat tik-tik sesiyle geri sayar!'],
    rulesEn: ['Drag across 8-way adjacent tiles to spell valid 3+ letter words.', 'Each round lasts 60 seconds with a crisp clock tick countdown in the final 10 seconds!'],
  },
  {
    id: 'candymatch',
    category: 'puzzle',
    title: 'Şeker Patlat',
    titleEn: 'Sweet Match',
    desc: 'Renkli şekerleri eşleştir; çizgili roket, paket bomba ve gökkuşağı şekeri üret!',
    descEn: 'Match 3+ candies and trigger Striped Blasters, 3×3 Bombs, and Rainbow Color Bombs!',
    hasDifficulty: false,
    controller: CandyMatchGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <circle cx="9" cy="10" r="5" fill="#ff4d6d"/>
      <rect x="15" y="5" width="9" height="9" rx="3" fill="#40c057"/>
      <polygon points="9,15 14,20 9,25 4,20" fill="#339af0"/>
      <circle cx="19.5" cy="20" r="5" fill="#fcc419"/>
    </svg>`,
    rules: ['Komşu iki şekerin yerini değiştirerek en az 3 aynı şekeri yan yana veya alt alta getir.', '4’lü eşleşme çizgili roket, L/T eşleşme alan bombası, 5’li eşleşme gökkuşağı bombası üretir!'],
    rulesEn: ['Swap adjacent candies to match 3 or more in a row or column.', 'Match 4 for a Striped Blaster, L/T for a 3×3 Bomb, or 5 for a Rainbow Color Bomb!'],
  },
  {
    id: 'coinflip',
    category: 'card',
    title: 'Yazı Tura',
    titleEn: 'Coin Flip',
    desc: '3B metalik parayı havaya fırlat: ister Yazı/Tura tahmin serisi yap, ister serbest at!',
    descEn: 'Flip a 3D metallic coin for instant 50/50 decisions or call Heads/Tails streaks!',
    hasDifficulty: false,
    controller: CoinFlipGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <circle cx="14" cy="14" r="10.5" fill="#f7c948" stroke="#c98a18" stroke-width="2"/>
      <text x="14" y="17.8" text-anchor="middle" font-size="10" font-weight="900" fill="#4a3000">₺</text>
    </svg>`,
    rules: ['Yazı At / Tura At butonlarıyla tahmin serisi yakala veya paraya dokunarak serbest atış yap.'],
    rulesEn: ['Pick Flip Heads / Flip Tails to build a prediction streak, or tap the coin for an unbiased toss.'],
  },
  {
    id: 'rps',
    category: 'card',
    title: 'Taş Kağıt Makas',
    titleEn: 'Rock Paper Scissors',
    desc: 'Yapay zekaya karşı veya aynı ekranda 2 kişilik hızlı Taş-Kağıt-Makas düellosu!',
    descEn: 'Classic Rock-Paper-Scissors duel against AI or 2-Player secret pass-and-play!',
    hasDifficulty: false,
    controller: RockPaperScissorsGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <circle cx="9" cy="18" r="5" fill="#8d99ae"/>
      <rect x="15" y="12" width="8" height="10" rx="2" fill="#f4f6f9" stroke="currentColor" stroke-width="1.5"/>
      <path d="M10 6l5 6M15 6l-5 6" stroke="#e05a5a" stroke-width="2.3" stroke-linecap="round"/>
    </svg>`,
    rules: ['Taş makası kırar, makas kağıdı keser, kağıt taşı sarar. Üstten vs AI veya 2 Kişilik seçebilirsin!'],
    rulesEn: ['Rock beats Scissors, Scissors beats Paper, Paper beats Rock. Supports vs AI and 2-Player mode!'],
  },
  {
    id: 'subwaysurfer',
    category: 'arcade',
    title: 'Metro Koşusu',
    titleEn: 'Metro Runner',
    desc: '3 şeritli metro raylarında koş, trenlerin üstüne zıpla, Jetpack ve Kaykay topla!',
    descEn: 'Dash down 3D subway tracks, surf train roofs, and grab Jetpacks, Magnets & Hoverboards!',
    hasDifficulty: false,
    controller: SubwaySurferGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <path d="M6 25L11 5M22 25L17 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <rect x="8" y="8" width="12" height="11" rx="3" fill="#3b82c4"/>
      <circle cx="14" cy="22" r="3" fill="#f7c948"/>
    </svg>`,
    rules: ['Sağa/sola geç, engellerin üzerinden Zıpla (▲), yüksek bariyerlerin altından Kay (▼).', 'Rampalı trenlerin üstüne çıkabilir, 🚀 Jetpack, 🧲 Mıknatıs ve 🛹 Kaykay kalkanı toplayabilirsin!'],
    rulesEn: ['Swipe or tap to switch lanes, Jump (▲) over hurdles/onto trains, and Roll (▼) under high gates.', 'Collect 🚀 Jetpacks, 🧲 Coin Magnets, and crash-saving 🛹 Hoverboards!'],
  },
  {
    id: 'fastfood',
    category: 'arcade',
    title: 'Byte FastFood',
    titleEn: 'Byte FastFood',
    desc: 'Süre bitmeden hamburger, pizza, patates ve içecek hazırlayıp sipariş paketlerini sat!',
    descEn: 'Cook burgers, pizzas, fries & sodas on time, pack customer combos, and cash in!',
    hasDifficulty: false,
    controller: ByteFastFoodGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30">
      <path d="M5 13a9 7 0 0 1 18 0Z" fill="#f09349"/>
      <rect x="4" y="14" width="20" height="3.2" rx="1.5" fill="#7a4419"/>
      <rect x="5" y="18" width="18" height="4" rx="2" fill="#f7c948"/>
    </svg>`,
    rules: ['Alttaki istasyonlara dokunarak ürünleri pişir; yeşil HAZIR olduğunda yanmadan pakete ekle.', 'Paketin üstteki müşteri fişlerinden biriyle eşleştiğinde SAT! butonuna veya fişe dokunarak teslim et!'],
    rulesEn: ['Tap kitchen stations to cook items, then tap again when READY (green) before they burn!', 'Match any waiting customer ticket and tap SERVE! (or the glowing ticket) to earn cash + tips!'],
  },
  {
    id: 'prismtd',
    category: 'arcade',
    title: 'Prizma Savunma',
    titleEn: 'Prism Defense',
    desc: 'Neon geometrik kuleler kurup yükselterek Prizma Çekirdeğini dalgalara karşı koru!',
    descEn: 'Build & upgrade neon geometric Prism towers and unleash Core Pulses to defend the core!',
    hasDifficulty: false,
    controller: PrismTDGame,
    icon: `<svg viewBox="0 0 28 28" width="30" height="30" fill="none">
      <polygon points="14,3 24,21 4,21" stroke="#00f5d4" stroke-width="2.2" fill="rgba(0,245,212,0.2)"/>
      <circle cx="14" cy="15" r="3" fill="#ff4d8d"/>
    </svg>`,
    rules: ['Alttan kule tipini (▲ Lazer, ◆ Buzul, ⬡ Nabız, ★ Prizma) seçip haritadaki + yuvalarına kur.', 'Kurulu bir kuleye tekrar dokunarak Lv.2 ve Lv.3 seviyesine yükselt; 💥 Nabız ile şok dalgası yay!'],
    rulesEn: ['Select a Prism tower (▲ Laser, ◆ Cryo, ⬡ Pulse, ★ Prism) and tap + nodes along the circuit.', 'Tap built towers to upgrade up to Lv.3, and trigger 💥 Core Pulse to push back waves!'],
  },
];

// Randomize game card order on every app launch!
const SESSION_GAMES = [...GAMES];
for (let i = SESSION_GAMES.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [SESSION_GAMES[i], SESSION_GAMES[j]] = [SESSION_GAMES[j], SESSION_GAMES[i]];
}

// DOM references
const topBar = document.querySelector('.top-bar');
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

// Ensure #btn-lang exists right next to #btn-sound
let btnLang = document.getElementById('btn-lang');
if (!btnLang) {
  btnLang = document.createElement('button');
  btnLang.id = 'btn-lang';
  btnLang.className = 'icon-circle-btn lang-btn';
  btnLang.type = 'button';
  btnSound.parentNode.insertBefore(btnLang, btnSound);
}

let activeGameDef = null;
let activeInstance = null;
let activeCategory = 'all';
let searchQuery = '';
let toastTimer = null;

function gTitle(g) {
  return I18n.isEn() && g.titleEn ? g.titleEn : g.title;
}
function gDesc(g) {
  return I18n.isEn() && g.descEn ? g.descEn : g.desc;
}
function gRules(g) {
  return I18n.isEn() && g.rulesEn ? g.rulesEn : g.rules;
}

function updateLangBtn() {
  const code = I18n.lang().toUpperCase();
  btnLang.textContent = code;
  btnLang.title = code === 'EN' ? 'Language: English (Click for TR)' : 'Dil: Türkçe (EN için dokun)';
  btnLang.setAttribute('aria-label', btnLang.title);
  document.documentElement.setAttribute('lang', I18n.lang());
}

btnLang.addEventListener('click', () => {
  const next = I18n.toggle();
  Sound.tap();
  updateLangBtn();
  if (activeGameDef) {
    if (typeof activeInstance?.render === 'function') activeInstance.render();
    if (typeof activeInstance?.renderAll === 'function') activeInstance.renderAll();
    if (typeof activeInstance?.renderDock === 'function') activeInstance.renderDock();
    if (typeof activeInstance?.updateHUD === 'function') activeInstance.updateHUD();
    I18n.translateActiveGameDOM(gameScreen);
  } else {
    renderHome();
  }
  uiHelpers.showToast(next === 'en' ? 'Language: English' : 'Dil: Türkçe', 1200);
});

updateLangBtn();

function updateSoundBtn() {
  const enabled = Storage.getSoundEnabled();
  btnSound.classList.toggle('muted', !enabled);
  btnSound.setAttribute('aria-pressed', enabled ? 'true' : 'false');
  btnSound.title = enabled ? I18n.t('Ses Açık', 'Sound On') : I18n.t('Ses Kapalı', 'Sound Off');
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
  uiHelpers.showToast(
    next
      ? I18n.t('Ses ve Titreşim Açık', 'Sound & Haptics On')
      : I18n.t('Ses ve Titreşim Kapalı', 'Sound & Haptics Off'),
    1300
  );
});

updateSoundBtn();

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
      const timeTag = bestTime !== null ? ` • ${I18n.t('En İyi', 'Best')}: ${bestTime}s` : '';
      return `
        <button class="diff-btn" type="button" data-diff="${d}">
          <span>${DIFFICULTY_LABELS[d]}</span>
          <span class="diff-meta">${meta}${timeTag}</span>
        </button>
      `;
    }).join('');

    uiHelpers.showModal(
      `
        <h2 class="modal-title">${gTitle(gameDef)}</h2>
        <p class="modal-subtitle">${I18n.t('Zorluk seviyesini seç', 'Select difficulty level')}</p>
        <div class="diff-list">${buttonsHtml}</div>
        ${canCancel ? `<div class="modal-actions"><button class="btn-secondary" type="button" data-close="1">${I18n.t('İptal', 'Cancel')}</button></div>` : ''}
      `,
      (card, close) => {
        card.querySelectorAll('.diff-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            Sound.tap();
            close();
            onSelect(btn.dataset.diff);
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

  showResultModal({ title, subtitle, isWin = false, gameId = null, primaryLabel = null, onPrimary, secondaryLabel = null, onSecondary }) {
    if (isWin) {
      Sound.win();
      if (gameId) Storage.recordWin(gameId);
    } else {
      Sound.lose();
    }

    const pLbl = primaryLabel || I18n.t('Yeni Oyun', 'New Game');
    const sLbl = secondaryLabel || I18n.t('Ana Menü', 'Home');

    uiHelpers.showModal(
      `
        <h2 class="modal-title">${title}</h2>
        <p class="modal-subtitle">${subtitle}</p>
        <div class="modal-actions">
          <button class="btn-secondary" type="button" id="res-sec">${sLbl}</button>
          <button class="btn-primary" type="button" id="res-pri">${pLbl}</button>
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

function normSearch(s) {
  return (s || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();
}

function renderCategoryBar() {
  let bar = document.getElementById('cat-tabs');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'cat-tabs';
    bar.className = 'cat-tabs';
    gameGrid.parentNode.insertBefore(bar, gameGrid);
  }
  bar.innerHTML = CATEGORIES.map((c) => {
    const cnt = c.id === 'all' ? GAMES.length : GAMES.filter((g) => g.category === c.id).length;
    const lbl = I18n.isEn() ? c.en : c.tr;
    return `<button class="cat-tab ${activeCategory === c.id ? 'active' : ''}" type="button" data-cat="${c.id}">${lbl} <span>${cnt}</span></button>`;
  }).join('');
  bar.querySelectorAll('.cat-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      Sound.tap();
      renderHome();
    });
  });

  // Ensure compact search bar exists directly beneath #cat-tabs
  let searchWrap = document.getElementById('search-bar-wrap');
  if (!searchWrap) {
    searchWrap = document.createElement('div');
    searchWrap.id = 'search-bar-wrap';
    searchWrap.className = 'search-bar-wrap';
    searchWrap.innerHTML = `
      <span class="search-icon">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="7.5"/>
          <line x1="20" y1="20" x2="16.35" y2="16.35"/>
        </svg>
      </span>
      <input id="game-search" class="search-input" type="search" autocomplete="off" spellcheck="false" />
      <button id="search-clear" class="search-clear hidden" type="button" aria-label="Clear">×</button>
    `;
    gameGrid.parentNode.insertBefore(searchWrap, gameGrid);

    const inputEl = searchWrap.querySelector('#game-search');
    const clearBtn = searchWrap.querySelector('#search-clear');
    inputEl.addEventListener('input', () => {
      searchQuery = inputEl.value;
      clearBtn.classList.toggle('hidden', !searchQuery);
      renderGameCards();
    });
    clearBtn.addEventListener('click', () => {
      searchQuery = '';
      inputEl.value = '';
      clearBtn.classList.add('hidden');
      Sound.tap();
      renderGameCards();
    });
  }

  const inputEl = searchWrap.querySelector('#game-search');
  if (inputEl) {
    inputEl.placeholder = I18n.t('Oyun ara...', 'Search games...');
  }
}

function renderGameCards() {
  gameGrid.innerHTML = '';
  const q = normSearch(searchQuery);

  const visibleGames = SESSION_GAMES.filter((g) => {
    if (activeCategory !== 'all' && g.category !== activeCategory) return false;
    if (!q) return true;
    const hay = normSearch(`${g.title} ${g.titleEn} ${g.desc} ${g.descEn} ${g.id}`);
    return hay.includes(q);
  });

  if (visibleGames.length === 0) {
    gameGrid.innerHTML = `<div class="empty-search-state">${I18n.t('Aramanızla eşleşen oyun bulunamadı.', 'No games match your search.')}</div>`;
    return;
  }

  visibleGames.forEach((g) => {
    const saved = Storage.loadGameState(g.id);
    const hasActiveSave = Boolean(saved && !saved.gameOver && !saved.won && !saved.roundOver && !saved.over);
    const high = Storage.getHighScore(g.id);

    let metaText = '';
    if (hasActiveSave) {
      if (g.hasDifficulty && saved.difficulty) {
        metaText = `${I18n.t('Kayıtlı', 'Saved')}: ${DIFFICULTY_LABELS[saved.difficulty] || saved.difficulty}`;
      } else if (typeof saved.score === 'number') {
        metaText = `${I18n.t('Skor', 'Score')}: ${saved.score}` + (high > 0 ? ` • ${I18n.t('Rekor', 'Best')}: ${high}` : '');
      } else if (typeof saved.chips === 'number') {
        metaText = `${I18n.t('Fiş', 'Chips')}: ${saved.chips}`;
      } else {
        metaText = I18n.t('Kayıtlı oyun mevcut', 'Saved session ready');
      }
    } else if (high > 0) {
      metaText = `${I18n.t('En Yüksek Skor', 'Best Score')}: ${high}`;
    } else if (g.hasDifficulty) {
      metaText = I18n.t('5 Zorluk Seviyesi', '5 Difficulty Levels');
    } else if (g.id === 'game1010' || g.id === 'game2048') {
      metaText = I18n.t('5 Geri Alma Hakkı (+1 / 10 Hamle)', '5 Undos (+1 per 10 Moves)');
    } else {
      metaText = I18n.t('Dokun ve Oyna', 'Tap to Play');
    }

    const card = document.createElement('button');
    card.className = 'game-card';
    card.type = 'button';
    card.dataset.gameId = g.id;
    card.innerHTML = `
      <div class="game-card-icon">${g.icon}</div>
      <div class="game-card-body">
        <div class="game-card-title-row">
          <h2 class="game-card-title">${gTitle(g)}</h2>
          ${hasActiveSave ? `<span class="save-dot" title="${I18n.t('Kayıtlı oyun mevcut', 'Saved game')}"></span>` : ''}
        </div>
        <p class="game-card-desc">${gDesc(g)}</p>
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
}

function renderHome() {
  renderCategoryBar();
  const subEl = document.querySelector('.home-subtitle');
  if (subEl) {
    subEl.textContent = I18n.t(
      `${GAMES.length} klasik bulmaca, kart ve arcade oyunu tek pakette`,
      `${GAMES.length} classic puzzle, card & arcade games in one hub`
    );
  }

  let activeSavesCount = 0;
  GAMES.forEach((g) => {
    const saved = Storage.loadGameState(g.id);
    const hasActiveSave = Boolean(saved && !saved.gameOver && !saved.won && !saved.roundOver && !saved.over);
    if (hasActiveSave) activeSavesCount++;
  });

  renderGameCards();

  if (heroStats) {
    const stats = Storage.getStats();
    heroStats.innerHTML = `
      <div class="stat-box">
        <span class="stat-val">${GAMES.length}</span>
        <span class="stat-lbl">${I18n.t('Oyun', 'Games')}</span>
      </div>
      <div class="stat-box">
        <span class="stat-val">${stats.totalWins || 0}</span>
        <span class="stat-lbl">${I18n.t('Galibiyet', 'Wins')}</span>
      </div>
      <div class="stat-box">
        <span class="stat-val">${activeSavesCount}</span>
        <span class="stat-lbl">${I18n.t('Aktif Kayıt', 'Saved')}</span>
      </div>
    `;
  }
}

function syncTopBarCollapsedClass() {
  const bar = document.getElementById('theme-bar');
  if (topBar && bar) {
    topBar.classList.toggle('bar-collapsed', bar.classList.contains('collapsed'));
  }
}

function collapseThemeBar() {
  const bar = document.getElementById('theme-bar');
  if (bar) bar.classList.add('collapsed');
  syncTopBarCollapsedClass();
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
  I18n.translateActiveGameDOM(gameScreen);
}

function openGame(gameId) {
  const gameDef = GAMES.find((g) => g.id === gameId);
  if (!gameDef) return;

  const saved = Storage.loadGameState(gameDef.id);
  const hasActiveSave = saved && !saved.gameOver && !saved.won && !saved.roundOver && !saved.over;

  if (hasActiveSave) {
    let detail = I18n.t('Önceden başlattığın bir oyun bulundu.', 'You have a game in progress.');
    if (gameDef.hasDifficulty && saved.difficulty) {
      detail = I18n.t(
        `Kayıtlı oyun (${DIFFICULTY_LABELS[saved.difficulty] || saved.difficulty}) bulundu.`,
        `Saved game (${DIFFICULTY_LABELS[saved.difficulty] || saved.difficulty}) found.`
      );
    } else if (typeof saved.score === 'number') {
      detail = I18n.t(
        `Kayıtlı oyun bulundu (Skor: ${saved.score}).`,
        `Saved game found (Score: ${saved.score}).`
      );
    }

    uiHelpers.showModal(
      `
        <h2 class="modal-title">${gTitle(gameDef)}</h2>
        <p class="modal-subtitle">${detail}</p>
        <div class="modal-actions">
          <button class="btn-secondary" type="button" id="resume-new">${I18n.t('Yeni Oyun', 'New Game')}</button>
          <button class="btn-primary" type="button" id="resume-cont">${I18n.t('Devam Et', 'Resume')}</button>
        </div>
        <button class="btn-secondary" type="button" data-close="1" style="margin-top:-4px;opacity:0.75;">${I18n.t('İptal', 'Cancel')}</button>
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
  const items = gRules(activeGameDef).map((r) => `<li>${r}</li>`).join('');
  uiHelpers.showModal(
    `
      <h2 class="modal-title">${gTitle(activeGameDef)} — ${I18n.t('Kurallar', 'Rules')}</h2>
      <ul class="rules-list">${items}</ul>
      <div class="modal-actions">
        <button class="btn-primary" type="button" data-close="1">${I18n.t('Anladım', 'Got It')}</button>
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

initThemes(() => {
  Sound.tap();
  if (activeInstance && typeof activeInstance.onThemeChange === 'function') {
    activeInstance.onThemeChange();
  }
});

const paletteBtnEl = document.getElementById('btn-palette');
if (paletteBtnEl) {
  paletteBtnEl.addEventListener('click', () => syncTopBarCollapsedClass());
}
syncTopBarCollapsedClass();

renderHome();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
