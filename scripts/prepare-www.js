/**
 * Copies Byte Games web files into ./www for Capacitor Android packaging.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WWW = path.join(ROOT, 'www');

const ITEMS_TO_COPY = [
  'index.html',
  'manifest.json',
  'sw.js',
  'icon.svg',
  'assets',
];

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function main() {
  if (fs.existsSync(WWW)) {
    fs.rmSync(WWW, { recursive: true, force: true });
  }
  fs.mkdirSync(WWW, { recursive: true });

  for (const item of ITEMS_TO_COPY) {
    const srcPath = path.join(ROOT, item);
    const destPath = path.join(WWW, item);
    if (fs.existsSync(srcPath)) {
      copyRecursive(srcPath, destPath);
    }
  }

  console.log('Byte Games web assets copied cleanly to ./www');
}

main();
