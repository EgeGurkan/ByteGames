# Byte Games — 50-in-1 Bilingual (EN / TR) Puzzle, Card, Board \& Arcade Hub

**Byte Games** is a lightweight, offline-first, mobile-ready **50-in-1** game collection built with zero external runtime dependencies (Vanilla HTML5, CSS3, Canvas, JavaScript, and Web Audio API). Featuring instant **English (`EN`) / Turkish (`TR`)** language switching, randomized game discovery on every launch, a fast live search bar, 9 curated light/dark themes, custom theme-adaptive scrollbars, and local Pass-and-Play + AI multiplayer, it runs directly in any modern browser, opens as a single standalone `index.html` file, installs as a Progressive Web App (PWA), and compiles automatically into a single signed Android APK (`ByteGames.apk`) via **Capacitor** and **GitHub Actions**.

**Live:** [https://egegurkan.github.io/ByteGames/](https://egegurkan.github.io/ByteGames/)

---

## Included Games (50 Total)

### Puzzle, Logic \& Word Games (17)

1. **Word Rush 60s (*Kelime Avı*)** — Fast-paced 60-second 4×4 Boggle-style word hunt powered by a compact offline Turkish (TDK-based) \& English lexicon, instant Trie board solver, 90° board rotation, and a crisp mechanical clock tick countdown during the final 10 seconds.
2. **Sweet Match (*Şeker Patlat*)** — 8×8 Match-3 candy puzzle with Striped Row/Column Blasters, 3×3 Wrapped Bombs, Rainbow Color Bombs, cascades, and hints.
3. **Block Grid (*Blok Yerleştir*)** — 10×10 polyomino block placement with simultaneous row/column combo clears and 5 starting Undo charges (+1 every 10 moves).
4. **Number Slide (*Numara Kaydır*)** — Theme-adaptive 4×4 power-of-two sliding tile puzzle with heuristic hints and 5 starting Undo charges (+1 every 10 moves).
5. **Minesweeper (*Mayın Tarlası*)** — 5 difficulty levels (`Beginner`–`Extreme`), safe first tap, Dig/Flag switcher, mobile long-press flagging, and chording.
6. **Sudoku** — 5 difficulty levels (`Beginner`–`Extreme`), uniquely solvable generator, circular-cell board, remaining-digit counters, pencil notes, and hints.
7. **Shikaku** — 5 difficulty levels (`5×5`–`9×9`), Japanese area-rectangle logic puzzle where each rectangle contains one clue equal to its `width × height`.
8. **Block Fill (*Blok Doldur*)** — Single-line path puzzle: drag continuously from the start square to fill 100% of open cells on the board.
9. **Multi Color Fill (*Renk Bağla*)** — Connect every pair of matching colored endpoints end-to-end without crossing other color pipes.
10. **Word Finder (*Kelime Bulucu*)** — 8-direction word search puzzle with automatic **English** and **Turkish** word banks tied to the `EN`/`TR` switch.
11. **Word Guess (*Kelime Tahmin*)** — Single-word focus 5-letter word deduction puzzle with locked-in hints, compact attempt history chips, and **EN** / **TR** dictionaries.
12. **Mahjong** — 5 difficulty layouts (`24`–`72` opaque layered tiles), free-tile matching rules, shuffle, hints, and undo.
13. **Water Sort** — Liquid color sorting puzzle across test tubes with infinite progressive levels and undo.
14. **Sand Fall** — Cellular-automata falling colored sand puzzle where a continuous same-color bridge from left wall to right wall clears!
15. **Sound Memory** — Audio-visual musical sequence memory game powered by Web Audio harmonic tones.
16. **Hangman (*Adam Asmaca*)** — Solo **AI mode** (the app secretly picks a word from a built-in EN/TR category word bank and you guess it, with streak tracking) or **Friends mode** (one player types a hidden word and operates the board while others guess aloud).
17. **Traffic Jam (*Trafik Çıkışı*)** — 6×6 sliding parking-lot puzzle with a built-in BFS shortest-path Hint solver; slide blocking vehicles aside so the red car reaches the EXIT!

### Card, Board \& Quick Party Games (14 — AI \& Local Pass-and-Play)

18. **Solitaire (Klondike)** — 5 difficulty levels, tall legible face-up cards vs compact face-down pills, valid destination highlights, smart auto-move, undo, and Auto-Complete.
19. **Spider Solitaire** — 5 difficulty levels (1/2/4 suits), 10-column tableau, K→A same-suit run clearing, stock deals, hints, and undo.
20. **FreeCell** — All-face-up 52-card strategy with 4 Free Cells, 4 Foundations, supermove capacity calculation, smart auto-move, and undo.
21. **Blackjack 21** — Persistent chip bankroll, customizable bets, Hit, Stand, Double Down, 3:2 natural Blackjack payout, and Dealer stands on 17.
22. **Color Cards (*Renk Kartları*)** — 4-color card shedding with Skip, Reverse, +2, Wild, and +4 cards against 3 AI opponents.
23. **Turkish Okey (1–4 Players)** — Authentic 106-tile Okey supporting **1 to 4 human players (turn-based Pass \& Play with rack privacy handoff) + AI fill**.
24. **101 Okey (1–4 Players)** — Authentic 21-tile 101 Okey supporting **1 to 4 human players + AI fill**, 101+ point hand opening, shared table melds, and penalty scoring.
25. **Chess (*Satranç*** **— vs AI / 2-Player)** — Full 8×8 Chess with 5 AI difficulty levels (Minimax + Alpha-Beta) AND local 2-player mode.
26. **Checkers (*Dama*** **— vs AI / 2-Player)** — Classic 8×8 Checkers with mandatory jump captures, King promotion, and vs AI / 2-Player toggle.
27. **Tic-Tac-Toe (vs AI / 2-Player)** — Unbeatable Minimax AI or 2-Player local mode with fixed square cells and live scoreboard.
28. **Backgammon (*Tavla*** **— vs AI / 2-Player)** — Authentic wooden-framed 24-point Tavla with alternating triangular points, center bar, dice tray, hitting, and bearing off.
29. **Soccer Pool (vs AI / 2-Player)** — Turn-based finger soccer pool with elastic disc physics; first to 3 goals wins.
30. **Coin Flip (*Yazı Tura*)** — 3D metallic spinning coin with unbiased `crypto` 50/50 tosses, Heads/Tails streak mode, and history tracker.
31. **Rock Paper Scissors (*Taş Kağıt Makas*** **— vs AI / 2-Player)** — Classic hand duel against AI or 2-Player secret pass-and-play mode.

### Arcade, Runner, Time-Management, Tower Defense \& Racing Games (19)

32. **Metro Runner (*Metro Koşusu*)** — Pseudo-3D 3-lane endless subway runner with roof-surfable ramp trains, hurdles, roll gates, coins, Jetpacks, Magnets, and Hoverboard shields!
33. **Byte FastFood** — Timed kitchen rush: grill burgers \& hotdogs, bake pizzas, fry fries, pour sodas, assemble combo bags, and serve impatient customers for tips!
34. **Prism Defense (*Prizma Savunma*)** — Minimalist glowing neon geometric Tower Defense with upgradeable Laser, Cryo, AoE Pulse, and Prism Beam towers plus active Core Shockwaves!
35. **Bricks Breaker (*Tuğla Kırıcı*)** — Aim a dotted laser trajectory and fire growing volleys of balls (`×1, ×2, ×3...`) to smash descending numbered bricks!
36. **Paddle Breaker (*Raket Tuğla Kırıcı*)** — Single-ball Breakout/Arkanoid featuring **10 timed Buffs \& Debuffs** (Wide, Fireball, Twin Lasers, Magnet, Slow-Mo, Floor Shield, Mini Paddle, Hyper Ball, Reverse Controls, and Ghost Ball)!
37. **Turbo Racer (*Otoyol Yarışı*)** — 4-lane highway street racing with smart non-overlapping lane AI, guaranteed escape corridors, coins, speedometer, and invincible ⚡ Nitro boosts!
38. **Wing Byte (*Kanat Byte*)** — One-tap endless flyer with crisp physics and progressive gap scaling.
39. **Sky Bounce** — Vertical platform jumper with normal, moving, and green boost platforms.
40. **Helix Drop** — Tower bouncing ball drop: pass 2+ gaps in a row to ignite **Smash Mode** and shatter platforms!
41. **Neon Drift** — Dual-orbit neon runner with instant lane switching and energy orbs.
42. **Block Drop (*Düşen Bloklar*)** — Classic 10×20 falling-block puzzle with 7-bag randomizer, ghost piece preview, wall kicks, and hard drop.
43. **Maze Muncher (*Labirent Yemi*)** — Classic maze chomper with pellets, 4 power pellets, frightened ghosts, and 3 lives.
44. **Ink Pinball** — Artistic pinball with high-powered flippers, vibrant ink splatters, and **5 rotating table maps**!
45. **Snakes** — Classic smooth grid Snake featuring an in-game **Solid Wall vs Wrap-Around (`Wall: Solid ⇄ Wrap`)** toggle!
46. **Fruit Slicer** — Swipe-to-slice flying fruits with juice splatter particles while dodging bombs.
47. **Stack Tower** — Precision tower stacking where overhanging slices fall off and shrink the block.
48. **8-Ball Pool (*Bilardo*)** — Top-down 6-pocket billiards with pull-back cue aiming and elastic collisions.
49. **3-Ball Carom (*3 Top Bilardo*)** — Pocketless 3-ball carom billiards with 1-point Carom and 3-point Three-Cushion (*3 Bant*) scoring.
50. **Ping Pong (vs AI / 2-Player)** — Fast-paced paddle pong with split-screen 2-Player touch mode!

---

## Android APK (GitHub Actions)

The latest **`ByteGames.apk`** is available on the [Releases page](https://github.com/EgeGurkan/ByteGames/releases). The workflow in `.github/workflows/main.yml` builds it in the cloud:

1. Push your changes to `main` (or run the workflow manually from the **Actions** tab).
2. When the run completes (\~2–3 minutes), download the **`ByteGames`** artifact.
3. It contains a single signed, installable file: **`ByteGames.apk`**.

To sign every build with the same key (so updates install over earlier versions), add the repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. Without them, each build is signed with a new temporary key.

---

## Legal Notices, Disclaimers \& Terms of Use

### 1. Original Clean-Room Implementation \& Intellectual Property

All source code, user interface layouts, canvas graphics, bilingual word lists, vector icons, and procedurally synthesized Web Audio sound effects in this repository are **original works** created specifically for this project. No proprietary source code, copyrighted artwork, audio recordings, or protected assets from any third-party game or publisher are included or redistributed.

The game rules implemented across all 50 games represent traditional public-domain or abstract mathematical, logic, word, card, board, time-management, tower-defense, racing, and arcade gameplay mechanics, which are not subject to copyright protection under international copyright law (including 17 U.S.C. § 102(b) and EU Software Directive principles).

### 2. Trademark \& Non-Affiliation Disclaimer

**Byte Games** is an independent software project and is **not** affiliated with, endorsed by, sponsored by, or officially connected with SYBO / Kiloo (*Subway Surfers*), King (*Candy Crush Saga*), Hasbro (*Boggle*), Mattel (*UNO*), ThinkFun / Ravensburger (*Rush Hour*), Taito (*Arkanoid*), Atari (*Breakout*), Nikoli (*Sudoku / Shikaku*), The New York Times (*Wordle*), Big Duck Games (*Flow Free*), Microsoft (*Minesweeper / Solitaire / FreeCell*), The Tetris Company (*Tetris*), Bandai Namco (*Pac-Man*), State of Play (*INKS.*), dotGEARS (*Flappy Bird*), Halfbrick (*Fruit Ninja*), or any other third-party trademark owners. All trademarks are the property of their respective owners. Any genre or rule-set terms are used strictly in a nominative, descriptive capacity to describe the type of gameplay, and no third-party logos, characters, artwork or trade dress are used.

If you are a rights holder and believe any name, element or content in this project infringes your rights, please [open an issue](https://github.com/EgeGurkan/ByteGames/issues). Reported content will be reviewed promptly and renamed or removed where appropriate.

### 3. Privacy \& Zero Data Collection Policy

This application operates **100% offline and client-side**. It collects **zero personal data**, embeds **no analytics, ads, or trackers**, and stores all game progress locally on the user's device via `localStorage`. See `PRIVACY.md` for full details.

### 4. No Warranty \& Limitation of Liability

THE SOFTWARE AND ANY COMPILED BINARIES (INCLUDING THE APK FILE) ARE PROVIDED **"AS IS"**, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED. TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES, OR OTHER LIABILITY ARISING FROM THE USE OF THE SOFTWARE.

Byte Games is a free, non-commercial hobby project. It contains no real-money gambling, purchases or prizes; chips, coins and scores in the games have no monetary value.

### 5. License

This project is licensed under the [MIT License](LICENSE) © 2026 Byte Games Contributors.
