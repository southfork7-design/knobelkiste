// Knobelkiste – App-Rahmen: Menü, Spielstand, Navigation.
import { mountArrows } from './games/arrows/game.js';
import { mountArrows3d } from './games/arrows3d/game.js';
import { mountCrowns } from './games/crowns/game.js';
import { mountTracks, mountTrackRoute } from './games/tracks/game.js';
import { mountNonogram, mountNonogramColor } from './games/nonogram/game.js';
import { mountNonogramBig } from './games/nonogram/big.js';
import { mountScrews } from './games/screws/game.js';
import { mountColors } from './games/colors/game.js';
import { mountTraps } from './games/traps/game.js';
import { mountPlush } from './games/plush/game.js';
import { mountCodes4, mountCodes6 } from './games/codes/game.js';
import { mountMerge } from './games/merge/game.js';
import { routeParams } from './games/tracks/generator.js';
import { sound } from './ui/sound.js';

const STORE_KEY = 'knobelkiste.v1';

function load() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
}
const state = load();
for (const id of ['arrows', 'arrows3d', 'crowns', 'tracks', 'nonogram', 'nonogramColor', 'nonogramBig', 'screws', 'colors', 'traps', 'plush', 'codes4', 'codes6', 'merge4', 'merge5', 'merge6']) state[id] = state[id] || { level: 1, solved: 0 };
state.tracksRoute = state.tracksRoute || { route: 1, done: 0, panels: [] };

const GAMES = [
  { id: 'arrows', name: 'Pfeilwerk', desc: 'Pfeile in der richtigen Reihenfolge herausschieben', icon: '➚', ready: true },
  { id: 'arrows3d', name: 'Pfeilwürfel', desc: 'Pfeile auf Würfeln und Quadern – zum Drehen', icon: '⬢', ready: true },
  {
    id: 'tracks', name: 'Gleisbau', desc: 'Strecke nach Zahlen am Rand legen', icon: '╬', ready: true,
    meta: () => `Level ${state.tracks.level}`,
    modes: [
      { id: 'tracks', name: 'Einzelfeld', desc: 'Felder von 8×8 bis 18×24', meta: () => `Level ${state.tracks.level}` },
      {
        id: 'tracksRoute', name: 'Großstrecke',
        desc: '2, 4 oder 6 Felder nacheinander lösen – am Ende entsteht eine große Karte',
        meta: () => {
          const R = routeParams(state.tracksRoute.route);
          return `Strecke ${state.tracksRoute.route} · ${state.tracksRoute.done}/${R.count}`;
        },
      },
    ],
  },
  { id: 'crowns', name: 'Kronenfeld', desc: 'Eine Krone pro Zeile, Spalte und Region', icon: '♛', ready: true },
  { id: 'nonogram', name: 'Bilderrätsel', desc: 'Zahlen am Rand ergeben ein Bild', icon: '▦', ready: true },
  { id: 'nonogramColor', name: 'Farbbilder', desc: 'Farbige Zahlen am Rand ergeben ein buntes Muster', icon: '▩', ready: true },
  { id: 'nonogramBig', name: 'Großbild', desc: 'Vier Bilderrätsel ergeben zusammen ein großes Bild', icon: '⊞', ready: true },
  { id: 'screws', name: 'Schraubwerk', desc: 'Schrauben lösen, Teile fallen lassen', icon: '⚙', ready: true },
  { id: 'colors', name: 'Farbräumer', desc: 'Figuren nach Farben vom Brett holen', icon: '●', ready: true },
  { id: 'traps', name: 'Fallenfeld', desc: 'Fallen finden, Zahlen verraten die Nachbarn', icon: '✦', ready: true },
  { id: 'plush', name: 'Kuschelfracht', desc: 'Formen schieben, Plüschtiere einsammeln', icon: '❖', ready: true },
  {
    id: 'merge', name: '2-4-8…', desc: 'Gleiche Zahlen zusammenschieben und verdoppeln', icon: '⊕', ready: true,
    meta: () => {
      const best = [4, 5, 6].map((s) => { try { return JSON.parse(localStorage.getItem('knobelkiste-merge-best' + s))?.tile || 0; } catch { return 0; } });
      const top = Math.max(...best);
      return top ? `Beste: ${top.toLocaleString('de')}` : 'Noch kein Spiel';
    },
    modes: [
      { id: 'merge4', name: '4×4', desc: 'Klassisches Spielfeld, Ziel: 2048',
        meta: () => { try { const b = JSON.parse(localStorage.getItem('knobelkiste-merge-best4')); return b?.tile ? `Beste: ${b.tile.toLocaleString('de')}` : 'Noch kein Spiel'; } catch { return 'Noch kein Spiel'; } } },
      { id: 'merge5', name: '5×5', desc: 'Mehr Platz, Ziel: 4096',
        meta: () => { try { const b = JSON.parse(localStorage.getItem('knobelkiste-merge-best5')); return b?.tile ? `Beste: ${b.tile.toLocaleString('de')}` : 'Noch kein Spiel'; } catch { return 'Noch kein Spiel'; } } },
      { id: 'merge6', name: '6×6', desc: 'Großes Spielfeld, Ziel: 8192',
        meta: () => { try { const b = JSON.parse(localStorage.getItem('knobelkiste-merge-best6')); return b?.tile ? `Beste: ${b.tile.toLocaleString('de')}` : 'Noch kein Spiel'; } catch { return 'Noch kein Spiel'; } } },
    ],
  },
  {
    id: 'codes4', name: 'Farbschloss', desc: 'Versteckten Farbcode erraten', icon: '◉', ready: true,
    meta: () => `Level ${state.codes4.level}`,
    modes: [
      { id: 'codes4', name: '4 Stellen', desc: '4 versteckte Farben, 10 Versuche' },
      { id: 'codes6', name: '6 Stellen', desc: '6 versteckte Farben, 12 Versuche' },
    ],
  },
];

const app = document.getElementById('app');

const card = (g, attr, icon = g.icon) => `
  <button class="game-card ${g.ready === false ? 'soon' : ''}" ${attr} ${g.ready === false ? 'disabled' : ''}>
    <span class="game-icon">${icon}</span>
    <span class="game-text">
      <span class="game-title">${g.name}</span>
      <span class="game-desc">${g.desc}</span>
    </span>
    <span class="game-meta">${g.ready === false ? 'bald' : g.meta ? g.meta() : `Level ${state[g.id]?.level ?? 1}`}</span>
  </button>`;

function showMenu() {
  app.className = 'screen menu';
  const games = [...GAMES].map((g) => ({ ...g, ready: !!g.ready })).sort((a, b) => b.ready - a.ready);
  app.innerHTML = `
    <header class="menu-head">
      <div>
        <h1>Knobelkiste</h1>
        <p>Logikrätsel ohne Ende</p>
      </div>
      <button class="icon-btn sound-toggle" aria-label="Geräusche ein/aus">${sound.enabled ? '🔈' : '🔇'}</button>
    </header>
    <div class="game-list">${games.map((g) => card(g, `data-game="${g.id}"`)).join('')}</div>
    <footer class="menu-foot">© 2026 Sven Schmiedecke · <a href="mailto:it@feldbrief.de">it@feldbrief.de</a></footer>`;
  app.querySelector('.sound-toggle').addEventListener('click', (e) => {
    sound.setEnabled(!sound.enabled);
    e.currentTarget.textContent = sound.enabled ? '🔈' : '🔇';
    sound.click();
  });
  app.querySelectorAll('[data-game]').forEach((b) =>
    b.addEventListener('click', () => {
      const g = GAMES.find((x) => x.id === b.dataset.game);
      if (g.modes) showModes(g); else startGame(g.id);
    }));
}

// Auswahl der Spielarten eines Spiels (z. B. Gleisbau: Einzelfeld / Großstrecke)
function showModes(g) {
  app.className = 'screen menu';
  app.innerHTML = `
    <header class="topbar">
      <button class="icon-btn" data-back aria-label="Zurück">‹</button>
      <div class="title"><span class="level">${g.name}</span></div>
      <div class="lives"></div>
    </header>
    <div class="game-list">${g.modes.map((m) => card(m, `data-mode="${m.id}"`, g.icon)).join('')}</div>`;
  app.querySelector('[data-back]').addEventListener('click', showMenu);
  app.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => startGame(b.dataset.mode)));
}

const MOUNT = { arrows: mountArrows, arrows3d: mountArrows3d, crowns: mountCrowns, tracks: mountTracks, nonogram: mountNonogram, nonogramColor: mountNonogramColor, nonogramBig: mountNonogramBig, screws: mountScrews, colors: mountColors, traps: mountTraps, plush: mountPlush, codes4: mountCodes4, codes6: mountCodes6, merge4: (r, o) => mountMerge(r, { ...o, size: 4 }), merge5: (r, o) => mountMerge(r, { ...o, size: 5 }), merge6: (r, o) => mountMerge(r, { ...o, size: 6 }) };

// Direkt-Link zum Testen: ?spiel=<id>&level=<n>
// Mit ?level wird ein Testlevel gespielt, ohne den gespeicherten Spielstand zu ändern.
const params = new URLSearchParams(location.search);
const testLevels = {};
if (params.get('spiel') && params.get('level')) testLevels[params.get('spiel')] = Math.max(1, Number(params.get('level')) || 1);

function startGame(id, { intro = true } = {}) {
  app.className = 'screen game';
  if (id === 'tracksRoute') {
    mountTrackRoute(app, {
      rs: state.tracksRoute, save, intro,
      onExit: (how) => (how === 'menu' ? showMenu() : startGame(id, { intro: false })),
    });
    return;
  }
  const mount = MOUNT[id];
  if (!mount) return;
  const testing = testLevels[id] !== undefined;
  mount(app, {
    level: testing ? testLevels[id] : state[id].level,
    onWin: (lvl) => {
      if (testing) { testLevels[id] = lvl + 1; return; }
      state[id].level = Math.max(state[id].level, lvl + 1);
      state[id].solved++;
      save();
    },
    onExit: (how) => {
      if (how === 'menu') showMenu();
      else startGame(id); // restart oder next (Level steht schon im Spielstand)
    },
  });
}

const direct = params.get('spiel');
if (direct && (MOUNT[direct] || direct === 'tracksRoute')) startGame(direct);
else showMenu();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
