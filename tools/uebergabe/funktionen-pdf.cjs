// Erzeugt „Funktionen Knobelkiste.pdf“ im Projektordner aus funktionen.html (mit Fußzeile).
// Aufruf im Projektordner: node tools/uebergabe/funktionen-pdf.cjs
// Braucht shot.js aus _Werkzeuge/Beschreibungen und Chromium (Umgebungsvariable CHROME, sonst Playwright-Chromium).
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');

const H = __dirname;
const ROOT = path.resolve(H, '..', '..');
const SHOT = path.resolve(ROOT, '..', '_Werkzeuge', 'Beschreibungen', 'shot.js');
const ZIEL = path.join(ROOT, 'Funktionen Knobelkiste.pdf');
const COPY = '© 2026 Sven Schmiedecke – alle Rechte vorbehalten · it@feldbrief.de';
const fuss = `<div style="width:100%;font-family:'Segoe UI',sans-serif;color:#5f6878;padding:0 51pt">
 <div style="display:flex;justify-content:space-between;font-size:8.5pt"><span>Knobelkiste – Funktionen</span><span>Seite <span class="pageNumber"></span> von <span class="totalPages"></span></span></div>
 <div style="text-align:center;font-size:7pt;color:#737373;margin-top:5pt">${COPY}</div></div>`;

const plan = path.join(os.tmpdir(), 'knobelkiste-funktionen-plan.json');
fs.writeFileSync(plan, JSON.stringify({
  url: pathToFileURL(path.join(H, 'funktionen.html')).href, out: os.tmpdir(), loadWait: 2500,
  steps: [{ pdf: ZIEL, footer: fuss }],
}));
const env = { ...process.env };
env.CHROME = env.CHROME || 'C:/Users/User/AppData/Local/ms-playwright/chromium-1187/chrome-win/chrome.exe';
execFileSync(process.execPath, [SHOT, plan], { stdio: 'inherit', env });
fs.unlinkSync(plan);
