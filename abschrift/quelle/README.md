# Abschrift-Werkzeug – README für KI-Entwickler

Stand 14.12.2026 · Version 4.3

## Zweck
Lokales Browser-Werkzeug (eine HTML-Datei, offline, Edge/Chrome) für das Notariat Thomas Woinar, Frankfurt (Oder). Es bereitet aus einer **elektronisch unterschriebenen Urkunde (PDF)** eine Abschrift vor:

1. **Unterschriften der Beteiligten** (Bild-Stempel vom Unterschriftenpad) werden entfernt. An ihre Stelle kommt der Text „gez. Vorname Nachname“.
2. **Wohnanschriften** werden auf den Ort gekürzt. Aus „Anschrift: 15236 Frankfurt (Oder), Musterstraße 12,“ wird „Anschrift: 15236 Frankfurt (Oder),“. Die Straße wird **echt aus dem PDF gelöscht** (Redaction), nicht nur überdeckt.
3. Das **Siegelbild bleibt immer erhalten**.

Der Beglaubigungsvermerk wird bewusst **nicht** vom Werkzeug erzeugt. Das geschieht außerhalb, in XNP. Eine Stapelverarbeitung ist ebenfalls nicht gewünscht.

## Dateien
| Datei | Inhalt |
|---|---|
| `core.js` | Kernlogik als ES-Modul: `analyze()`, `suggestSigTexts()`, `build()` |
| `app4.html` | Oberfläche (Vorlage mit Platzhaltern `/*__PDFLIB__*/`, `/*__WASM__*/`, `/*__WASMJS__*/`, `/*__MUPDFJS__*/`, `/*__CORE__*/`) |
| `bundle.py` | Baut daraus die fertige Einzeldatei `Abschrift-Werkzeug.html` (ca. 7 MB) |

## Bibliotheken
- **mupdf.js** (npm `mupdf` 1.28, AGPL): PDF lesen, Text mit Zeichenpositionen, Annotationen löschen, `applyRedactions`. Der WASM-Teil liegt gzip- und base64-kodiert im HTML und wird per `DecompressionStream` entpackt. Die Übergabe läuft über `globalThis.$libmupdf_wasm_Module = { wasmBinary, locateFile }`. `mupdf.js` und `mupdf-wasm.js` werden als Blob-Module importiert, dabei wird der Importpfad umgeschrieben.
- **pdf-lib** 1.17.1 (UMD, inline): schreibt den Text „gez. …“. Die Schrift ist Times oder Helvetica, je nachdem, ob die Urkunde eine Serifenschrift verwendet. Die Schriftgröße ist die häufigste Größe im Dokument.

Neu bauen: `npm i mupdf pdf-lib@1.17.1`, dann `python3 bundle.py`.

## Ablauf in `core.js`
**`analyze(mupdf, bytes)`**
- Baut eigene Textzeilen aus `StructuredText.walk` (Zeichen nach Grundlinie gruppiert). So stehen für jedes Zeichen Position und Rechteck zur Verfügung. Das ist nötig, weil Word-/LibreOffice-PDFs bei Blocksatz Zeilen zerreißen.
- **Urkundenart**:
  - `UB`, wenn eine Zeile „… Unterschrift(en) … von:“ enthält. Die Namen kommen dann aus den folgenden Zeilen „Herrn/Frau Vorname Nachname,“.
  - `Beurkundung`, wenn eine Zeile „erschienen“ enthält. Die Namen kommen aus dem Block „1. Frau …, 2. Herr …“, bis zu einer Zeile, die mit „Es handel… / Die Beteiligten …“ beginnt. Zeilen mit „Notar“ werden ignoriert.
- **Anschriften**: Zeilen, die „Anschrift: Ort, Straße[,]“ enthalten. Steht am Zeilenende ein Komma, bleibt das Komma nach dem Ort stehen, sonst wird es mit entfernt. Ab Version 4.3 (`anschriftKuerzen()`): Gelöscht wird nur die Straße zwischen dem Komma nach dem Ort und dem Komma nach der Hausnummer; Text dahinter („ausgewiesen durch …“) bleibt. Läuft die Anschrift über einen Zeilenumbruch (Ort oder Straße erst in der nächsten Zeile, Silbentrennung „Bahn-/hof 2“, auch über den Seitenwechsel), wird die nächste Zeile einbezogen, aber nur, wenn der gelöschte Teil eine Ziffer (Hausnummer) enthält. Ein Rechteck je Zeile, senkrecht nur von 0,6 bis 0,15 Schriftgröße über der Grundlinie: MuPDF entfernt jedes Zeichen, dessen Glyphen-Rechteck (mit Ober-/Unterlängen) den Bereich berührt; volle Zeilenhöhe hat bei engem Zeilenabstand die Nachbarzeilen mitgelöscht. In der Vorschau lassen sich die Anschriften-Rahmen verschieben und an den Ecken ändern (`rahmenZiehen()`), „+ Weiteren Bereich entfernen“ legt einen eigenen Rahmen an (`manuell`), „↺ Rahmen zurücksetzen“ stellt den erkannten Rahmen wieder her. Adressen haben dafür `rects: [{page, rect}]` statt `rect`. Ab Version 4.2 werden nur Wohnanschriften natürlicher Personen vorangehakt: Steht vor „Anschrift:“ (seit Beginn des Eintrags „1.“/„a)“/„Herr“/„Frau“ bzw. seit der letzten Anschrift, höchstens 8 Zeilen) ein Hinweis auf eine Gesellschaft, Bank, Behörde oder Geschäftsanschrift (GmbH, AG, UG, KG, eG, e.V., HRB, „mit Sitz“, Sparkasse, „geschäftsansässig“, „die Stadt“ …) und näher an der Anschrift als „geboren“, bekommt die Anschrift `firma` (gefundener Hinweis) und ist nicht angehakt (`firmenHinweis()` in `core.js`). Das Schwärzungsrechteck wird an den Rändern um 30 % der Zeichenbreite eingerückt, damit die Nachbarzeichen „)“ und „,“ nicht mitgelöscht werden.
- **Unterschrift oder Siegel** (Annotationen vom Typ `Stamp` und `Ink`), in dieser Reihenfolge:
  1. **ProDesk-Smart-Metadaten** im Annotationsschlüssel `TrnCustomData` → `prodesksmart-epbk-signature-field-data` (JSON): `type === "signer"` bedeutet Unterschrift, alles andere wird behalten. Steht dort `person.firstName/lastName`, wird dieser Name direkt für „gez.“ verwendet.
  2. Ohne Metadaten bei einer UB: Bilder unterhalb des Vermerks gelten als Siegel.
  3. Ohne Metadaten bei einer Beurkundung: Das Bild wird gerendert. Ist der gezeichnete Bereich annähernd quadratisch (Seitenverhältnis 0,8–1,25), gilt es als Siegel, sonst als Unterschrift.
- Die Unterschriften werden nach Seite, y und x sortiert und der Reihe nach den Namen zugeordnet. Ist es nur eine Unterschrift bei mehreren Namen, kommen alle Namen untereinander. Wird kein Name gefunden, setzt das Programm den Platzhalter „Vorname Nachname“ ein und warnt in der Oberfläche.

**`build(mupdf, PDFLib, bytes, info, opts)`**
1. mupdf löscht die gewählten Annotationen. Dabei über eine **Kopie** von `getAnnotations()` iterieren, sonst wird jede zweite übersprungen. Danach legt es `Redact`-Annotationen an und ruft `applyRedactions(false, 0, 0, 0)` auf: kein schwarzer Kasten, Bilder und Linien bleiben, Text wird entfernt.
2. pdf-lib schreibt den Text „gez. …“ in die Mitte des früheren Unterschriftsrechtecks (linksbündig).
3. `opts.vermerk.on` ist in Version 4.0 immer `false`. Der Code für einen angehängten Vermerk existiert noch, wird aber nicht benutzt.

## Oberfläche (app4.html)
- Ein PDF per Drag & Drop. Zwei Hauptschalter, die in localStorage `abschriftTool.v8` gespeichert werden: „Unterschriften ersetzen“ und „Anschriften kürzen“.
- Für jede Unterschrift gibt es ein Häkchen und einen änderbaren „gez.“-Text. Für jede Anschrift gibt es ein Häkchen mit der Ansicht vorher/nachher. Dazu kommt eine Live-Vorschau: Ab Version 4.1 zeichnet mupdf die Seiten selbst als Bilder (kein PDF-Viewer im iframe mehr) und markiert jede Unterschrift und Anschrift mit einem Rahmen (gestrichelt, wenn nicht angehakt). „Zur Stelle ↓“ an einem Eintrag oder ein Klick auf dessen freien Bereich scrollt die Vorschau dorthin und lässt die Stelle gelb aufblinken; ein Klick auf einen Rahmen in der Vorschau hebt umgekehrt den Eintrag in der Liste hervor.
- Gespeichert wird als `<Name> - Abschrift.pdf`.
- **Vorgabe des Nutzers:** In jedem Werkzeug klein die Versionsnummer und das Datum („Stand“) anzeigen. Das steht im Footer.

## Offene Punkte und Grenzen
- Mit einem echten, unterschriebenen ProDesk-PDF einer Beurkundung noch nicht geprüft. Offen ist vor allem, wie das Siegelbild dort gekennzeichnet ist. Getestet wurde mit nachgebauten PDFs und einem echten UB-Test-PDF.
- Gescannte oder abgeflachte PDFs werden nicht unterstützt, weil die Unterschrift dort kein eigenes Element ist.
- Geburtsdaten bleiben bewusst stehen. Gekürzt werden nur die Straßen.
