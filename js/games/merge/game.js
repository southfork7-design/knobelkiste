// 2-4-8…: Gleiche Zahlen zusammenschieben und verdoppeln.
// Wischen oder Pfeiltasten bewegen alle Kacheln in eine Richtung;
// zwei gleiche Kacheln, die aufeinandertreffen, verschmelzen zur Doppelten.
// Ziel: die Zielkachel erreichen (je nach Feldgröße 2048 / 4096 / 8192).
import { createShell } from '../../ui/shell.js';
import { sound } from '../../ui/sound.js';

const SAVE_KEY = 'knobelkiste-merge-stand';
const BEST_KEY = 'knobelkiste-merge-best';

// Zielkachel und Bezeichnung je Feldgröße
const CONFIG = {
  4: { target: 2048, label: '4×4' },
  5: { target: 4096, label: '5×5' },
  6: { target: 8192, label: '6×6' },
};

export function mountMerge(root, { size = 4, onWin, onExit }) {
  const N = size * size;
  const { target, label } = CONFIG[size] ?? CONFIG[4];

  // ---- Spielstand ----
  const grid = new Array(N).fill(0);
  let score = 0, bestTile = 0, over = false, wonShown = false;
  let _saveState = () => {}, _clearSave = () => {};

  // Allzeitbestwert laden
  let best = { score: 0, tile: 0 };
  try { const b = JSON.parse(localStorage.getItem(BEST_KEY + size)); if (b) best = b; } catch {}

  function saveBest() {
    if (score > best.score) best.score = score;
    if (bestTile > best.tile) best.tile = bestTile;
    try { localStorage.setItem(BEST_KEY + size, JSON.stringify(best)); } catch {}
  }

  // ---- Shell & Brett ----
  const shell = createShell(root, {
    name: '2-4-8…', label, lives: 0,
    onExit: (how) => { _clearSave(); saveBest(); onExit(how); },
  });

  const boardWrap = shell.board;
  boardWrap.innerHTML = `
    <div class="merge-scores">
      <div class="merge-score-box"><span>Punkte</span><b class="merge-cur">0</b></div>
      <div class="merge-score-box"><span>Bestpunktzahl</span><b class="merge-hi">${best.score}</b></div>
    </div>
    <div class="merge-grid" data-size="${size}"></div>`;

  const gridEl = boardWrap.querySelector('.merge-grid');
  const curEl = boardWrap.querySelector('.merge-cur');
  const hiEl = boardWrap.querySelector('.merge-hi');

  // Kachel-Elemente erstellen
  const cells = Array.from({ length: N }, () => {
    const d = document.createElement('div');
    d.className = 'merge-cell';
    gridEl.appendChild(d);
    return d;
  });

  // ---- Rendern ----
  function render(newIdx = new Set(), mergedIdx = new Set()) {
    for (let i = 0; i < N; i++) {
      const v = grid[i];
      const d = cells[i];
      d.textContent = v || '';
      d.dataset.val = v;
      d.className = 'merge-cell' +
        (newIdx.has(i) ? ' merge-new' : '') +
        (mergedIdx.has(i) ? ' merge-pop' : '');
    }
    curEl.textContent = score;
    hiEl.textContent = best.score;
  }

  // ---- Spiellogik ----
  // Für jede Zeile (oder Spalte), von der Slide-Seite aus betrachtet:
  // getIdx(dir, line, pos): Zellen-Index
  //   dir 0 = links, 1 = rechts, 2 = oben, 3 = unten
  function getIdx(dir, line, pos) {
    switch (dir) {
      case 0: return line * size + pos;               // links: Zeile=line, Spalte wächst
      case 1: return line * size + (size - 1 - pos);  // rechts: Spalte schrumpft
      case 2: return pos * size + line;               // oben: Spalte=line, Zeile wächst
      case 3: return (size - 1 - pos) * size + line;  // unten: Zeile schrumpft
    }
  }

  function doSlide(dir) {
    let moved = false;
    const newMerged = new Set();
    for (let line = 0; line < size; line++) {
      // Nichtnull-Kacheln sammeln
      const tiles = [];
      for (let pos = 0; pos < size; pos++) {
        const v = grid[getIdx(dir, line, pos)];
        if (v) tiles.push(v);
      }
      // Gleiche Nachbarn verschmelzen
      const merged = [];
      let i = 0;
      while (i < tiles.length) {
        if (i + 1 < tiles.length && tiles[i] === tiles[i + 1]) {
          const v = tiles[i] * 2;
          merged.push(v);
          score += v;
          if (v > bestTile) bestTile = v;
          if (v > best.tile) best.tile = v;
          if (score > best.score) best.score = score;
          newMerged.add(getIdx(dir, line, merged.length - 1));
          i += 2;
        } else {
          merged.push(tiles[i]);
          i++;
        }
      }
      while (merged.length < size) merged.push(0);
      for (let pos = 0; pos < size; pos++) {
        const idx = getIdx(dir, line, pos);
        if (grid[idx] !== merged[pos]) moved = true;
        grid[idx] = merged[pos];
      }
    }
    return { moved, newMerged };
  }

  function addTile() {
    const empty = grid.reduce((acc, v, i) => (v === 0 ? [...acc, i] : acc), []);
    if (!empty.length) return -1;
    const idx = empty[Math.floor(Math.random() * empty.length)];
    grid[idx] = Math.random() < 0.9 ? 2 : 4;
    return idx;
  }

  function hasMoves() {
    for (let i = 0; i < N; i++) {
      if (!grid[i]) return true;
      const r = Math.floor(i / size), c = i % size;
      if (c < size - 1 && grid[i] === grid[i + 1]) return true;
      if (r < size - 1 && grid[i] === grid[i + size]) return true;
    }
    return false;
  }

  function move(dir) {
    if (over) return;
    const { moved, newMerged } = doSlide(dir);
    if (!moved) { sound.bump(); return; }
    const newIdx = new Set();
    const ti = addTile();
    if (ti >= 0) newIdx.add(ti);
    render(newIdx, newMerged);
    saveBest();
    _saveState();
    if (newMerged.size) sound.click();
    else sound.tick();
    // Zielkachel zum ersten Mal erreicht
    if (!wonShown && bestTile >= target) {
      wonShown = true;
      sound.solved();
      onWin && onWin(0);
      shell.showCard(`<h2>${target.toLocaleString('de')} erreicht!</h2>
        <p>Punkte: ${score} · Beste Kachel: ${bestTile.toLocaleString('de')}</p>
        <button class="primary" data-act="continue">Weiter spielen</button>
        <button class="secondary" data-act="restart">Nochmal</button>
        <button class="secondary" data-act="back">Zum Menü</button>`);
      return;
    }
    if (!hasMoves()) gameOver();
  }

  function gameOver() {
    over = true;
    _clearSave();
    saveBest();
    shell.showCard(`<h2>Keine Züge mehr</h2>
      <p>Punkte: ${score} · Beste Kachel: ${bestTile.toLocaleString('de')}</p>
      <button class="primary" data-act="restart">Nochmal</button>
      <button class="secondary" data-act="back">Zum Menü</button>`);
  }

  // „Weiter spielen" schließt den Dialog, ohne das Spiel zu beenden
  boardWrap.addEventListener('click', (e) => {
    if (e.target.dataset.act === 'continue') {
      shell.hideCard();
      e.stopPropagation();
    }
  }, true);

  // ---- Eingabe: Wischen ----
  let tx = 0, ty = 0;
  gridEl.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  gridEl.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 0 : 1);
    else move(dy < 0 ? 2 : 3);
  }, { passive: true });

  // ---- Eingabe: Pfeiltasten ----
  function onKey(e) {
    if (!root.isConnected) { document.removeEventListener('keydown', onKey); return; }
    const map = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3 };
    if (map[e.key] !== undefined) { e.preventDefault(); move(map[e.key]); }
  }
  document.addEventListener('keydown', onKey);

  // ---- Speichern / Laden ----
  _saveState = () => {
    if (over) return;
    try {
      localStorage.setItem(SAVE_KEY + size, JSON.stringify({
        grid: grid.slice(), score, bestTile, wonShown,
      }));
    } catch {}
  };
  _clearSave = () => { try { localStorage.removeItem(SAVE_KEY + size); } catch {} };

  let restored = false;
  try {
    const sv = JSON.parse(localStorage.getItem(SAVE_KEY + size));
    if (sv && sv.grid && sv.grid.length === N) {
      sv.grid.forEach((v, i) => { grid[i] = v; });
      score = sv.score || 0;
      bestTile = sv.bestTile || 0;
      wonShown = sv.wonShown || false;
      restored = true;
    }
  } catch {}

  if (!restored) {
    addTile(); addTile(); // zwei Startkacheln
  }

  const onHide = () => { if (gridEl.isConnected && document.visibilityState === 'hidden') _saveState(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', () => { if (gridEl.isConnected) _saveState(); });

  render();
  shell.setCounter(`Ziel: ${target.toLocaleString('de')}`);
}
