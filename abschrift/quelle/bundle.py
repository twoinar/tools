#!/usr/bin/env python3
"""
Baut aus app4.html + core.js die fertige Einzeldatei des Abschrift-Werkzeugs.

    npm i mupdf@1.28 pdf-lib@1.17.1        (in einem beliebigen Ordner)
    python3 abschrift/quelle/bundle.py <ordner-mit-node_modules> [<ziel.html>]

Ohne Ziel wird abschrift/index.html geschrieben. Danach die Version in app4.html
(Footer „Version … · Stand …“) erhöhen, wenn sich etwas geändert hat.
"""
import base64, gzip, sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
if len(sys.argv) < 2:
    sys.exit(__doc__)
NM = Path(sys.argv[1]) / 'node_modules'
ZIEL = Path(sys.argv[2]) if len(sys.argv) > 2 else HIER.parent / 'index.html'
D = NM / 'mupdf' / 'dist'

b64 = lambda p: base64.b64encode(Path(p).read_bytes()).decode()
wasm = base64.b64encode(gzip.compress((D / 'mupdf-wasm.wasm').read_bytes(), 9)).decode()
lib = (NM / 'pdf-lib' / 'dist' / 'pdf-lib.min.js').read_text(encoding='utf-8').replace('</script', '<\\/script')
h = (HIER / 'app4.html').read_text(encoding='utf-8')
for platz, wert in [('/*__PDFLIB__*/', lib), ('/*__WASM__*/', wasm), ('/*__WASMJS__*/', b64(D / 'mupdf-wasm.js')),
                    ('/*__MUPDFJS__*/', b64(D / 'mupdf.js')), ('/*__CORE__*/', b64(HIER / 'core.js'))]:
    if platz not in h:
        sys.exit(f'Platzhalter {platz} fehlt in app4.html')
    h = h.replace(platz, wert, 1)
ZIEL.write_text(h, encoding='utf-8')
print(f'{ZIEL}: {ZIEL.stat().st_size / 1e6:.1f} MB')
