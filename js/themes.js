import { Storage } from './storage.js';

export const THEMES = [
  {
    id: 'light-blue',
    name: 'Klasik Mavi',
    mode: 'light',
    bg: '#ffffff',
    accent: '#6f8ec4',
    dotInner: '#ffffff',
    dotRing: '#6f8ec4',
  },
  {
    id: 'dark-coral',
    name: 'Gece Mercan',
    mode: 'dark',
    bg: '#2b2b2b',
    accent: '#f27474',
    dotInner: '#2b2b2b',
    dotRing: '#f27474',
  },
  {
    id: 'dark-orange',
    name: 'Gece Turuncu',
    mode: 'dark',
    bg: '#2b2b2b',
    accent: '#e67e22',
    dotInner: '#2b2b2b',
    dotRing: '#e67e22',
  },
  {
    id: 'dark-gold',
    name: 'Gece Altın',
    mode: 'dark',
    bg: '#1c1b18',
    accent: '#c5a869',
    dotInner: '#c5a869',
    dotRing: '#1c1b18',
  },
  {
    id: 'dark-cyan',
    name: 'Derin Okyanus',
    mode: 'dark',
    bg: '#111a21',
    accent: '#3aa8db',
    dotInner: '#3aa8db',
    dotRing: '#111a21',
  },
  {
    id: 'dark-green',
    name: 'Gece Orman',
    mode: 'dark',
    bg: '#131c15',
    accent: '#3ea35e',
    dotInner: '#3ea35e',
    dotRing: '#131c15',
  },
  {
    id: 'light-sky',
    name: 'Açık Gökyüzü',
    mode: 'light',
    bg: '#f6f9fc',
    accent: '#76a4c2',
    dotInner: '#76a4c2',
    dotRing: '#e5eef5',
  },
  {
    id: 'light-rose',
    name: 'Gül Kurusu',
    mode: 'light',
    bg: '#fcf8f9',
    accent: '#cf7486',
    dotInner: '#cf7486',
    dotRing: '#f2e4e7',
  },
  {
    id: 'light-gold',
    name: 'Kum Beji',
    mode: 'light',
    bg: '#faf8f2',
    accent: '#b59857',
    dotInner: '#b59857',
    dotRing: '#ede7d8',
  },
];

export function initThemes(onThemeChange) {
  const container = document.getElementById('theme-swatches');
  const paletteBtn = document.getElementById('btn-palette');
  const themeBar = document.getElementById('theme-bar');

  let currentTheme = Storage.getTheme();
  if (!THEMES.some((t) => t.id === currentTheme)) {
    currentTheme = THEMES[0].id;
  }

  function applyTheme(themeId) {
    currentTheme = themeId;
    document.documentElement.setAttribute('data-theme', themeId);
    Storage.setTheme(themeId);

    const themeObj = THEMES.find((t) => t.id === themeId) || THEMES[0];
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', themeObj.bg);

    // Update active ring
    container.querySelectorAll('.theme-swatch').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeId === themeId);
      btn.setAttribute('aria-pressed', btn.dataset.themeId === themeId ? 'true' : 'false');
    });

    if (typeof onThemeChange === 'function') {
      onThemeChange(themeObj);
    }
  }

  container.innerHTML = '';
  THEMES.forEach((t) => {
    const btn = document.createElement('button');
    btn.className = 'theme-swatch';
    btn.type = 'button';
    btn.dataset.themeId = t.id;
    btn.title = t.name;
    btn.setAttribute('aria-label', `Tema: ${t.name}`);
    btn.style.setProperty('--sw-ring', t.dotRing);
    btn.style.setProperty('--sw-inner', t.dotInner);
    btn.style.setProperty('--sw-accent', t.accent);
    btn.style.setProperty('--sw-bg', t.bg);
    btn.addEventListener('click', () => applyTheme(t.id));
    container.appendChild(btn);
  });

  paletteBtn.addEventListener('click', () => {
    themeBar.classList.toggle('collapsed');
  });

  applyTheme(currentTheme);

  return {
    getCurrentTheme: () => currentTheme,
    applyTheme,
  };
}
