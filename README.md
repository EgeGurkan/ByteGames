# Byte Games — 43-in-1 Bilingual (EN / TR) Puzzle, Card, Board \& Arcade Hub

**Byte Games** is a lightweight, offline-first, mobile-ready **43-in-1** game collection built with zero external runtime dependencies (Vanilla HTML5, CSS3, Canvas, JavaScript, and Web Audio API). Featuring instant **English (`EN`) / Turkish (`TR`)** language switching, 9 curated light/dark themes, custom theme-adaptive scrollbars, and local Pass-and-Play + AI multiplayer, it runs directly in any modern browser, opens as a single standalone `index.html` file, installs as a Progressive Web App (PWA), and compiles automatically into a signed Android `.apk` / `.aab` via **Capacitor** and **GitHub Actions**.

**Live Demo:** [https://egegurkan.github.io/ByteGames/](https://egegurkan.github.io/ByteGames/)

---

## Included Games (43 Total)

### Puzzle, Logic \& Word Games (15)

1. **Block Grid (*Blok Yerleştir*)** — 10×10 polyomino block placement with simultaneous row/column combo clears and 5 starting Undo charges (+1 every 10 moves).
2. **Number Slide (*Numara Kaydır*)** — Theme-adaptive 4×4 power-of-two sliding tile puzzle with heuristic hints and 5 starting Undo charges (+1 every 10 moves).
3. **Minesweeper (*Mayın Tarlası*)** — 5 difficulty levels (`Beginner`–`Extreme`), safe first tap, seamless merged-block aesthetic, Dig/Flag switcher, mobile long-press flagging, and chording.
4. **Sudoku** — 5 difficulty levels (`Beginner`–`Extreme`), uniquely solvable generator, circular-cell board, remaining-digit counters, pencil notes with auto-cleanup, and hints.
5. **Shikaku** — 5 difficulty levels (`5×5`–`9×9`), Japanese area-rectangle logic puzzle where each drawn rectangle contains exactly one clue equal to its `width × height`.
6. **Block Fill (*Blok Doldur*)** — Single-line path puzzle: drag continuously from the start square to fill 100% of open cells on the board.
7. **Multi Color Fill (*Renk Bağla*)** — Connect every pair of matching colored endpoints end-to-end without crossing or overwriting other color pipes.
8. **Word Finder (*Kelime Avı*)** — 8-direction word search puzzle with automatic **English** and **Turkish** word banks tied to the top-bar `EN`/`TR` switch.
9. **Word Guess (*Kelime Tahmin*)** — Single-word focus 5-letter word deduction puzzle with locked-in hints, compact attempt history chips, and **English** \& **Turkish** dictionaries.
10. **Mahjong** — 5 difficulty layouts (`24`–`72` opaque layered tiles), free-tile matching rules, shuffle, hints, and undo.
11. **Water Sort** — Liquid color sorting puzzle across test tubes with infinite progressive levels and undo.
12. **Sand Fall** — Cellular-automata falling colored sand puzzle where a continuous same-color bridge from left wall to right wall clears!
13. **Sound Memory** — Audio-visual musical sequence memory game powered by Web Audio harmonic tones.
14. **Hangman (*Adam Asmaca*)** — Live host/operator gallows board where one player enters a secret word and operates letter guesses for spectators.
15. **Traffic Jam (*Trafik Çıkışı*)** — 6×6 sliding parking-lot puzzle with a built-in BFS shortest-path Hint solver; slide blocking cars and trucks aside so the red sports car reaches the EXIT!

### Card \& Board Games (12 — AI \& Local Pass-and-Play Multiplayer)

16. **Solitaire (Klondike)** — 5 difficulty levels, tall legible face-up cards vs compact face-down pills, valid destination highlights, smart auto-move, undo, and Auto-Complete.
17. **Spider Solitaire** — 5 difficulty levels (1/2/4 suits), 10-column tableau, K→A same-suit run clearing, stock deals, hints, and undo.
18. **FreeCell** — All-face-up 52-card strategy with 4 Free Cells, 4 Foundations, supermove capacity calculation, smart auto-move, and undo.
19. **Blackjack 21** — Persistent chip bankroll, customizable bets, Hit, Stand, Double Down, 3:2 natural Blackjack payout, and Dealer stands on 17.
20. **Color Uno** — 4-color card shedding with Skip, Reverse, +2, Wild, and +4 cards against 3 AI opponents.
21. **Turkish Okey (1–4 Players)** — Authentic 106-tile Okey supporting **1 to 4 human players (turn-based Pass \& Play with rack privacy handoff) + AI fill**.
22. **101 Okey (1–4 Players)** — Authentic 21-tile 101 Okey supporting **1 to 4 human players + AI fill**, 101+ point hand opening, shared table melds, and penalty scoring.
23. **Chess (*Satranç*** **— vs AI / 2-Player)** — Full 8×8 Chess with 5 AI difficulty levels (Minimax + Alpha-Beta) AND local 2-player mode.
24. **Checkers (*Dama*** **— vs AI / 2-Player)** — Classic 8×8 Checkers with mandatory jump captures, King promotion, and vs AI / 2-Player toggle.
25. **Tic-Tac-Toe (vs AI / 2-Player)** — Unbeatable Minimax AI or 2-Player local mode with fixed square cells and live scoreboard.
26. **Backgammon (*Tavla*** **— vs AI / 2-Player)** — Authentic wooden-framed 24-point Tavla with alternating triangular points, brass-hinged center bar, 3D dice tray, hitting, and bearing off.
27. **Soccer Pool (vs AI / 2-Player)** — Turn-based finger soccer pool with elastic disc physics; first to 3 goals wins.

### Arcade, Brick-Breaker \& Racing Games (16)

28. **Bricks Breaker (*Tuğla Kırıcı*)** — Aim a dotted laser trajectory and fire growing volleys of balls (`×1, ×2, ×3...`) to smash descending numbered bricks!
29. **Paddle Breaker (*Raket Tuğla Kırıcı*)** — Single-ball classic Arkanoid/Breakout: launch one ball and catch \& bounce it off your sliding paddle with Wide Paddle and Floor Shield power-ups!
30. **Turbo Racer (*Otoyol Yarışı*)** — 4-lane highway street racing with rival traffic, coin pickups, speedometer, and invincible ⚡ Nitro boosts!
31. **Flappy Byte** — One-tap endless flyer with crisp physics and progressive gap scaling.
32. **Sky Bounce** — Vertical platform jumper with normal, moving, and green boost platforms.
33. **Helix Drop** — Tower bouncing ball drop: pass 2+ gaps in a row to ignite **Smash Mode** and shatter platforms!
34. **Neon Drift** — Dual-orbit neon runner with instant lane switching and energy orbs.
35. **Tetris** — Classic 10×20 falling tetrominoes with 7-bag randomizer, ghost piece preview, wall kicks, and hard drop.
36. **Byte-Man** — Classic maze chomper with pellets, 4 power pellets, frightened ghosts, and 3 lives.
37. **Ink Pinball** — Artistic pinball with high-powered flippers, vibrant ink splatters, and **5 rotating table maps**!
38. **Snakes** — Classic smooth grid Snake featuring an in-game **Solid Wall vs Wrap-Around (`Wall: Solid ⇄ Wrap`)** toggle!
39. **Fruit Slicer** — Swipe-to-slice flying fruits with juice splatter particles while dodging bombs.
40. **Stack Tower** — Precision tower stacking where overhanging slices fall off and shrink the block.
41. **8-Ball Pool (*Bilardo*)** — Top-down 6-pocket billiards with pull-back cue aiming and elastic collisions.
42. **3-Ball Carom (*3 Top Bilardo*)** — Pocketless 3-ball carom billiards with 1-point Carom and 3-point Three-Cushion (*3 Bant*) scoring.
43. **Ping Pong (vs AI / 2-Player)** — Fast-paced paddle pong with split-screen 2-Player touch mode!

---

## Automated Android APK \& AAB Build (GitHub Actions)

This repository includes a self-contained workflow at `.github/workflows/main.yml` that builds **Byte Games** into a signed Android `.apk` and `.aab` automatically in the cloud:

1. Push your changes to `main` (or run **Build Byte Games Android APK** manually in the **Actions** tab).
2. Download the **`Byte-Games-Android-APK`** artifact once the run completes (\~2–3 minutes).
3. Inside the archive you will find **`Byte-Games-release-signed.apk`**, **`Byte-Games-debug.apk`**, and **`Byte-Games-release.aab`**.

---

## Legal Notices, Disclaimers \& Terms of Use

### 1. Original Clean-Room Implementation \& Intellectual Property

All source code, user interface layouts, canvas graphics, bilingual word lists, vector icons, and procedurally synthesized Web Audio sound effects in this repository are **100% original works** created specifically for this project. No proprietary source code, copyrighted artwork, audio recordings, or protected assets from any third-party game or publisher are included or redistributed.

The game rules implemented across all 43 games represent traditional public-domain or abstract mathematical, logic, word, card, board, racing, and arcade gameplay mechanics, which are not subject to copyright protection under international copyright law (including 17 U.S.C. § 102(b) and EU Software Directive principles).

### 2. Trademark \& Non-Affiliation Disclaimer

**Byte Games** is an independent software project and is **not** affiliated with, endorsed by, sponsored by, or officially connected with Mattel (*UNO*), ThinkFun / Ravensburger (*Rush Hour*), Taito (*Arkanoid*), Atari (*Breakout*), Nikoli (*Sudoku / Shikaku*), The New York Times (*Wordle*), Big Duck Games (*Flow Free*), Microsoft (*Minesweeper / Solitaire / FreeCell*), The Tetris Company (*Tetris*), Bandai Namco (*Pac-Man*), State of Play (*INKS.*), dotGEARS (*Flappy Bird*), Halfbrick (*Fruit Ninja*), or any other third-party trademark owners. Any genre or rule-set terms are used strictly in a nominative, functional capacity.

### 3. Privacy \& Zero Data Collection Policy

This application operates **100% offline and client-side**. It collects **zero personal data**, embeds **no analytics, ads, or trackers**, and stores all game progress locally on the user's device via `localStorage`. See `PRIVACY.md` for full details.

### 4. No Warranty \& Limitation of Liability

THE SOFTWARE AND ANY COMPILED BINARIES (INCLUDING APK AND AAB FILES) ARE PROVIDED **"AS IS"**, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES, OR OTHER LIABILITY ARISING FROM THE USE OF THE SOFTWARE.

### 5. License

This project is licensed under the **MIT License**.
