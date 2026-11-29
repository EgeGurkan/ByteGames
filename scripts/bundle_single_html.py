"""
Bundles Byte Games into a single, universal index.html file that works:
1. Directly via double-click (file://) with zero external file requirements
2. Hosted on GitHub Pages (https://...)
3. Packaged inside the Capacitor Android APK / AAB via GitHub Actions
Also removes any duplicate byte-games-standalone.html file.
"""
import base64
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_HTML = os.path.join(ROOT, "index.html")
OLD_STANDALONE = os.path.join(ROOT, "byte-games-standalone.html")

JS_ORDER = [
    "js/storage.js",
    "js/i18n.js",
    "js/drag.js",
    "js/audio.js",
    "js/themes.js",
    "js/games/game1010.js",
    "js/games/game2048.js",
    "js/games/minesweeper.js",
    "js/games/solitaire.js",
    "js/games/sudoku.js",
    "js/games/flappy.js",
    "js/games/bounce.js",
    "js/games/flicker.js",
    "js/games/tetris.js",
    "js/games/pacman.js",
    "js/games/pinball.js",
    "js/games/blackjack.js",
    "js/games/spider.js",
    "js/games/freecell.js",
    "js/games/mahjong.js",
    "js/games/okey-rules.js",
    "js/games/okey.js",
    "js/games/okey101.js",
    "js/games/chess.js",
    "js/games/snake.js",
    "js/games/helixdrop.js",
    "js/games/fruitslicer.js",
    "js/games/tower.js",
    "js/games/sandfall.js",
    "js/games/pingpong.js",
    "js/games/watersort.js",
    "js/games/soundmemory.js",
    "js/games/hangman.js",
    "js/games/tictactoe.js",
    "js/games/uno.js",
    "js/games/checkers.js",
    "js/games/backgammon.js",
    "js/games/soccerpool.js",
    "js/games/pool.js",
    "js/games/pool3ball.js",
    "js/games/wordfinder.js",
    "js/games/wordguess.js",
    "js/games/blockfill.js",
    "js/games/colorlink.js",
    "js/games/shikaku.js",
    "js/games/brickbreaker.js",
    "js/games/paddlebreaker.js",
    "js/games/carracing.js",
    "js/games/trafficjam.js",
    "js/games/wordhunt60.js",
    "js/games/subwaysurfer.js",
    "js/games/fastfood.js",
    "js/games/candymatch.js",
    "js/games/coinflip.js",
    "js/games/rps.js",
    "js/games/prismtd.js",
    "js/app.js",
]


def read_utf8(rel_path):
    with open(os.path.join(ROOT, rel_path), "r", encoding="utf-8") as f:
        return f.read()


def strip_esm(code):
    code = re.sub(r"^\s*import\s+.*?;?\s*$", "", code, flags=re.MULTILINE)
    code = re.sub(r"^\s*export\s+(class|function|const|let|var)\s+", r"\1 ", code, flags=re.MULTILINE)
    return code.strip()


def build_universal_index():
    css = read_utf8("styles.css")
    svg_raw = read_utf8("icon.svg")
    svg_b64 = "data:image/svg+xml;base64," + base64.b64encode(svg_raw.encode("utf-8")).decode("ascii")

    js_parts = ["(function () {\n'use strict';\n"]
    for js_file in JS_ORDER:
        raw_js = read_utf8(js_file)
        cleaned = strip_esm(raw_js)
        js_parts.append(f"// ===== {js_file} =====\n{cleaned}\n")
    js_parts.append("})();\n")
    combined_js = "\n".join(js_parts)

    html = f"""<!DOCTYPE html>
<html lang="tr" data-theme="light-blue">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#ffffff" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="Byte Games" />
  <title>Byte Games</title>
  <link rel="manifest" href="manifest.json" />
  <link rel="icon" href="{svg_b64}" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="assets/icon-192.png" />
  <style>
{css}
  </style>
</head>
<body>
  <div id="app" class="app-shell">
    <!-- Top Header & Theme Bar -->
    <header class="top-bar">
      <!-- Brand mini icon on Home / Back button inside Games -->
      <div id="brand-mini" class="brand-mini" title="Byte Games">
        <img src="{svg_b64}" alt="Byte Games" class="brand-mini-icon" />
      </div>

      <button id="btn-home" class="icon-circle-btn hidden" aria-label="Ana Menüye Dön" title="Ana Menü">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6"/>
        </svg>
      </button>

      <div id="theme-bar" class="theme-pill-bar collapsed" role="region" aria-label="Tema Seçici">
        <div id="theme-swatches" class="theme-swatches"></div>
        <button id="btn-palette" class="palette-btn" aria-label="Tema Menüsü" title="Temalar">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor">
            <path d="M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10c1.38 0 2.5-1.12 2.5-2.5 0-.61-.23-1.2-.64-1.67-.08-.1-.13-.21-.13-.33 0-.28.22-.5.5-.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 8 6.5 8 8 8.67 8 9.5 7.33 11 6.5 11zm3-4C8.67 7 8 6.33 8 5.5S8.67 4 9.5 4s1.5.67 1.5 1.5S10.33 7 9.5 7zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 4 14.5 4s1.5.67 1.5 1.5S15.33 7 14.5 7zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 8 17.5 8s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
          </svg>
        </button>
      </div>

      <div class="top-bar-right">
        <button id="btn-lang" class="icon-circle-btn lang-btn" type="button" aria-label="Dil / Language">TR</button>
        <button id="btn-sound" class="icon-circle-btn" type="button" aria-label="Ses Efektleri" title="Ses Efektleri"></button>
        <button id="btn-rules" class="icon-circle-btn hidden" type="button" aria-label="Oyun Kuralları" title="Kurallar">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </button>
      </div>
    </header>

    <!-- Main View Container -->
    <main id="main-content" class="main-content">
      <!-- Home Screen -->
      <section id="home-screen" class="home-screen">
        <!-- Hero Banner with All-in-One Package Icon & Player Stats -->
        <div class="hero-card">
          <div class="hero-top">
            <img src="{svg_b64}" alt="Byte Games İkonu" class="hero-logo" />
            <div class="hero-text">
              <div class="hero-badge">ALL-IN-ONE ARCADE</div>
              <h1 class="home-title">Byte Games</h1>
              <p class="home-subtitle">50 klasik bulmaca, kart ve arcade oyunu tek pakette</p>
            </div>
          </div>
          <div id="hero-stats" class="hero-stats"></div>
        </div>

        <div id="game-grid" class="game-grid"></div>
      </section>

      <!-- Active Game Screen -->
      <section id="game-screen" class="game-screen hidden">
        <div id="game-hud" class="game-hud"></div>
        <div id="game-stage" class="game-stage"></div>
        <div id="game-toolbar" class="game-toolbar"></div>
      </section>
    </main>

    <!-- Toast Notification -->
    <div id="toast" class="toast hidden" role="status" aria-live="polite"></div>

    <!-- Modal Overlay -->
    <div id="modal-overlay" class="modal-overlay hidden" role="dialog" aria-modal="true">
      <div id="modal-card" class="modal-card"></div>
    </div>
  </div>

  <script>
{combined_js}
  </script>
</body>
</html>
"""

    with open(OUT_HTML, "w", encoding="utf-8") as f:
        f.write(html)

    if os.path.exists(OLD_STANDALONE):
        os.remove(OLD_STANDALONE)
        print("Removed duplicate byte-games-standalone.html")

    size_kb = os.path.getsize(OUT_HTML) / 1024
    print(f"Built universal single-file index.html ({size_kb:.1f} KB)")


if __name__ == "__main__":
    build_universal_index()
