"""Baut die Übergabe-ZIP der Knobelkiste.

Aufruf im Projektordner:  python tools/uebergabe/paket.py
Ergebnis:                 Übergabe/Knobelkiste-Uebergabe-<Datum>.zip

Inhalt der ZIP (Ordner „Knobelkiste“):
  1 - Zuerst lesen.txt              aus tools/uebergabe/Zuerst lesen.txt
  2 - Funktionen Knobelkiste.pdf    aus dem Projektordner (vorher ggf. funktionen-pdf.cjs laufen lassen)
  3 - Knobelkiste-App/              genau die Dateien aus FILES in sw.js, dazu sw.js
  4 - Am Windows-PC spielen.cmd     startet Hilfsdateien/pc-start.ps1
  Hilfsdateien/pc-start.ps1
"""
import datetime
import pathlib
import re
import sys
import zipfile

H = pathlib.Path(__file__).resolve().parent
ROOT = H.parent.parent
ZIEL_ORDNER = ROOT / 'Übergabe'
OBEN = 'Knobelkiste'

CMD = (
    '@echo off\r\n'
    'rem Startet die Knobelkiste am Windows-PC (Fenster offen lassen, zum Beenden schliessen).\r\n'
    'powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Hilfsdateien\\pc-start.ps1"\r\n'
)


def app_dateien():
    sw = (ROOT / 'sw.js').read_text(encoding='utf-8')
    block = re.search(r'const FILES = \[(.*?)\];', sw, re.S).group(1)
    namen = re.findall(r"'\./([^']*)'", block)
    dateien = [n for n in namen if n] + ['sw.js']
    fehlt = [n for n in dateien if not (ROOT / n).is_file()]
    if fehlt:
        sys.exit('Fehlt im Projekt, steht aber in sw.js: ' + ', '.join(fehlt))
    # Jede Datei, die die App braucht, muss auch im Offline-Cache stehen.
    vorhanden = {p.relative_to(ROOT).as_posix() for d in ('js', 'css', 'icons') for p in (ROOT / d).rglob('*') if p.is_file()}
    nicht_im_cache = sorted(vorhanden - set(dateien))
    if nicht_im_cache:
        sys.exit('Nicht in FILES von sw.js eingetragen: ' + ', '.join(nicht_im_cache))
    return dateien


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    pdf = ROOT / 'Funktionen Knobelkiste.pdf'
    if not pdf.is_file():
        sys.exit('Funktionen Knobelkiste.pdf fehlt – zuerst: node tools/uebergabe/funktionen-pdf.cjs')
    if pdf.stat().st_mtime < (H / 'funktionen.html').stat().st_mtime:
        print('Hinweis: funktionen.html ist neuer als die PDF – ggf. node tools/uebergabe/funktionen-pdf.cjs ausführen.')

    heute = datetime.date.today()
    version = re.search(r"const VERSION = '([^']+)'", (ROOT / 'sw.js').read_text(encoding='utf-8')).group(1)
    stand = f'{heute:%d.%m.%Y} ({version})'
    lies = (H / 'Zuerst lesen.txt').read_text(encoding='utf-8').replace('{STAND}', stand)

    ZIEL_ORDNER.mkdir(exist_ok=True)
    ziel = ZIEL_ORDNER / f'Knobelkiste-Uebergabe-{heute:%Y-%m-%d}.zip'
    dateien = app_dateien()
    with zipfile.ZipFile(ziel, 'w', zipfile.ZIP_DEFLATED) as z:
        # Textdateien mit Windows-Zeilenenden und BOM, damit Editor und PowerShell 5.1 die Umlaute richtig zeigen
        z.writestr(f'{OBEN}/1 - Zuerst lesen.txt', '﻿' + lies.replace('\n', '\r\n'))
        z.write(pdf, f'{OBEN}/2 - Funktionen Knobelkiste.pdf')
        for n in dateien:
            z.write(ROOT / n, f'{OBEN}/3 - Knobelkiste-App/{n}')
        z.writestr(f'{OBEN}/4 - Am Windows-PC spielen.cmd', CMD)
        ps = (H / 'pc-start.ps1').read_text(encoding='utf-8')
        z.writestr(f'{OBEN}/Hilfsdateien/pc-start.ps1', '﻿' + ps.replace('\n', '\r\n'))
    print(f'{ziel}  ({len(dateien)} App-Dateien, {ziel.stat().st_size / 1e6:.1f} MB, Stand {stand})')


if __name__ == '__main__':
    main()
