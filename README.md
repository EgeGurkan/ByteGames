# Byte Games — 5-in-1 Classic Puzzle \& Arcade Hub

\<p align="center"\> \<img src="icon.svg" alt="Byte Games Logo" width="128" height="128" /\> \</p\>

**Byte Games** is a lightweight, offline-first, mobile-ready 5-in-1 puzzle and card game collection built with zero external runtime dependencies (Vanilla HTML5, CSS3, ES Modules, and Web Audio API). It can be played directly in any modern browser, opened as a single standalone `.html` file, installed as a Progressive Web App (PWA), or compiled automatically into a signed Android `.apk` / `.aab` via **Capacitor** and **GitHub Actions**.

Live: https://egegurkan.github.io/ByteGames/

---

## Included Games

1. **1010! (Block Grid Puzzle)**
    - Drag-and-drop (with forgiving neighbor snapping) or tap-to-place polyomino blocks onto a 10×10 board.
    - Simultaneous multi-row and multi-column clears with combo bonus scoring.
    - Starts with **5 Undo charges**, granting **+1 Undo charge for every 10 valid moves**.
2. **2048 (Power-of-Two Sliding Puzzle)**
    - Fully theme-adaptive board, empty slots, and tile color ramps across all 9 light and dark themes.
    - Touch swipe, mouse drag, and keyboard (`Arrow keys` / `WASD`) controls.
    - Starts with **5 Undo charges**, granting **+1 Undo charge for every 10 valid moves**, plus a heuristic best-move Hint engine.
3. **Minesweeper**
    - 5 difficulty levels: `Beginner` (8×10, 10 mines), `Easy` (9×12, 16 mines), `Medium` (10×14, 26 mines), `Hard` (12×16, 42 mines), and `Extreme` (13×18, 60 mines).
    - Guaranteed safe first tap (always opens a clear zero-mine region).
    - Minimalist seamless merged-island block design, bottom Dig/Flag mode switcher, mobile long-press quick flagging, number chording, and per-difficulty best time tracking.
4. **Solitaire (Klondike)**
    - 5 difficulty levels: `Beginner` (Draw 1, friendly deal), `Easy` (Draw 1, unlimited passes), `Medium` (Draw 3, unlimited passes), `Hard` (Draw 3, 3 deck passes), and `Extreme` (Draw 3, single Vegas pass).
    - Minimalist card layout with compact face-down count pills, valid destination highlighting, tap-to-move \& smart auto-move, unlimited undo, hints, and one-tap Auto-Complete.
5. **Sudoku**
    - 5 difficulty levels: `Beginner` (48 clues), `Easy` (40 clues), `Medium` (34 clues), `Hard` (28 clues), and `Extreme` (23 clues).
    - Real-time uniquely solvable puzzle generator using randomized backtracking + MRV uniqueness verification.
    - Minimalist circular-cell grid, remaining-digit counters on the 1–9 keypad, pencil notes mode with automatic peer-note cleanup, conflict highlighting, hints, and undo.

---

## Key Features

- **Automatic State Persistence**: Every move in every game is automatically saved to `localStorage`. Tapping a game with an active session prompts you to either **Resume** where you left off or start a **New Game**.
- **Unified 9-Theme Engine**: Instant switching between 9 curated light and dark palettes (*Classic Blue, Night Coral, Night Orange, Night Gold, Deep Ocean, Night Forest, Light Sky, Dusty Rose, Sand Beige*).
- **Zero-Asset Web Audio \& Android Haptics**: Real-time synthesized sound effects via the Web Audio API paired with `navigator.vibrate` tactile feedback (with a top-bar mute toggle).
- **Single-File Universal** **`index.html`**: All HTML, CSS, JavaScript game engines, and Base64 SVG icons are bundled directly into a single self-contained [`index.html`](./index.html) (\~179 KB) that runs seamlessly over `file://`, on **GitHub Pages**, and inside the **Capacitor Android APK**.
- **Automated GitHub Actions Android Build**: Produces signed, ready-to-install Android `.apk` and `.aab` packages on every push.

---

## Automated Android APK \& AAB Build (GitHub Actions)

This repository includes a pre-configured workflow at [`.github/workflows/main.yml`](./.github/workflows/build-android.yml) that automatically compiles **Byte Games** into an installable Android application in the cloud—no local Android Studio or Java installation required.

### How to Get Your Signed APK

1. Push this repository to GitHub:\
   git init\
   git add .\
   git commit -m "Initial release: Byte Games"\
   git branch -M main\
   git remote add origin https://github.com/\<YOUR\_USERNAME\>/byte-games.git\
   git push -u origin main
2. Open your repository on GitHub and click the **Actions** tab.
3. Select the **Build Byte Games Android APK** workflow run (or trigger it manually anytime via **Run workflow**).
4. Once the build completes (\~2–3 minutes), scroll down to the **Artifacts** section and download **`Byte-Games-Android-APK`**.
5. Inside the downloaded archive you will find:
    - **`Byte-Games-release-signed.apk`** — Signed with `zipalign` + `apksigner`, ready to install directly on any Android phone.
    - **`Byte-Games-debug.apk`** — Debug build for testing.
    - **`Byte-Games-release.aab`** — Android App Bundle for Google Play Console uploads.

> **Optional Custom Keystore Signing**: To sign the release APK/AAB with your own production keystore, add `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` under *Settings → Secrets and variables → Actions* in your GitHub repository. If omitted, the workflow automatically generates a valid self-signed release certificate so your APK is always installable out of the box.

---

## Local Development \& Scripts

- **Run Local Web Server**:\
  python -m http.server 8765\
  Then open `http://localhost:8765` in your browser.
- **Rebuild Universal Single-File** **`index.html`** (after editing source files in `js/` or `styles.css`):\
  python scripts/bundle\_single\_html.py
- **Regenerate All App \& Adaptive Icons (`assets/*.png`)**:\
  python scripts/generate\_icons.py
- **Build Android Locally with Capacitor**:\
  npm install\
  npm run build:web\
  npx cap add android\
  npm run cap:assets\
  npx cap open android

---

## Legal Notices, Disclaimers \& Terms of Use

### 1. Original Clean-Room Implementation \& Intellectual Property

All source code (`.js`, `.html`, `.css`, `.py`), user interface layouts, vector graphics (`icon.svg` and generated `assets/*.png`), and procedurally synthesized Web Audio sound effects in this repository are **100% original works** created specifically for this project. No proprietary source code, copyrighted artwork, audio recordings, or protected assets from any third-party game or publisher are included or redistributed in this repository.

The underlying game rules implemented in this collection (sliding power-of-two number puzzles, polyomino grid-packing puzzles, classic Klondike card solitaire, Latin-square number placement puzzles, and mine-detection logic grids) are traditional mathematical, logic, and card game mechanics. Under international copyright law (including 17 U.S.C. § 102(b) and EU Software Directive principles), game rules, mathematical systems, and abstract gameplay mechanics are not subject to copyright protection.

### 2. Trademark \& Non-Affiliation Disclaimer

**Byte Games** is an independent software project and is **not** affiliated with, endorsed by, sponsored by, or officially connected with:

- **Gram Games / Zynga** (owners of the *1010!* trademark),
- **Gabriele Cirulli / Solebon LLC / Ketchapp** (associated with *2048* implementations or marks),
- **Microsoft Corporation** (owners of *Microsoft Minesweeper* and *Microsoft Solitaire Collection* trademarks),
- or any other third-party company or trademark holder.

All product, genre, or rule-set names (*1010!*, *2048*, *Minesweeper*, *Solitaire*, *Klondike*, *Sudoku*) are used strictly in a **nominative, descriptive, and functional capacity** to identify the traditional puzzle rules playable within the application. All third-party trademarks, service marks, and trade names remain the property of their respective owners.

### 3. Privacy \& Zero Data Collection Policy

This application operates **100% offline and client-side**:

- **No Personal Data Collection**: The app does not collect, transmit, store, or process any personally identifiable information (PII), device identifiers, location data, or usage telemetry.
- **No Third-Party Trackers or Ads**: No analytics SDKs, advertising networks, cookies, or external scripts are embedded.
- **Local Storage Only**: Game states, theme preferences, and high scores are stored exclusively on the user's own device using browser `localStorage` and never leave the device. See [`PRIVACY.md`](./PRIVACY.md) for the full standalone Privacy Policy document.

### 4. No Warranty \& Limitation of Liability

THE SOFTWARE AND ANY COMPILED BINARIES (INCLUDING APK AND AAB FILES) ARE PROVIDED **"AS IS"**, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NONINFRINGEMENT.

IN NO EVENT SHALL THE AUTHORS, COPYRIGHT HOLDERS, OR CONTRIBUTORS BE LIABLE FOR ANY CLAIM, DAMAGES, DATA LOSS, DEVICE DAMAGE, OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT, OR OTHERWISE, ARISING FROM, OUT OF, OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

### 5. License

This project is licensed under the **MIT License**. See the [`LICENSE`](./LICENSE) file for full license text.
