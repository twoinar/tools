# Anonymisieren für Claude

Ersatz für Anymize, rein im Browser: Text, Word (.docx), PDF mit Text oder .odt laden → personenbezogene Angaben
durch Platzhalter ersetzen → Prüfansicht mit „Begriff hinzufügen“ → anonymisierten Text kopieren und in Claude
einfügen → Claudes Antwort in Schritt 3 einfügen → zurückübersetzt kopieren oder als Word speichern.

- Keine Netzzugriffe: CSP `connect-src 'none'`, Bibliotheken lokal in `vendor/` (pdf.js, JSZip, wie Transparenzregister).
- Zuordnungen (Platzhalter → Wert) nur in `localStorage` dieses Browsers (`anonymisierung.zuordnungen`), max. 50,
  Löschung nach 30 Tagen; der Text selbst wird nicht gespeichert. Ausnahmen („nie ersetzen“) in `anonymisierung.ausnahmen`.
- Platzhalter-Schema wie das Word-Makro `Anonymisierung.dotm` (Y:\Vorlagen\ARNOTOP\Makro-Archiv\Anonymisierung):
  `[Vorname n]`, `[Vorname n.k]`, `[Nachname n]`, `[Geburtsname n]`, `[Geburtsdatum n]`, `[Anschrift n]`, `[Wohnort n]`,
  `[Ausweis n]`, `[IBAN n]`, `[E-Mail n]`, `[Telefon n]`, `[Datum n]`, `[Blatt n]`, `[Flurstück n]`, `[UR-Nr.]`, `[Vorgang]`,
  `[Begriff n]`; zusätzlich `[Geburtsort n]`, `[Flur n]`, `[Gemarkung n]`, `[Ort n]`, `[Firma n]`, `[Register n]`, `[Steuer-ID n]`.
- Zuordnungsdatei im Format des Makros (`ANONYM-SCHLUESSEL …`, dann `Platzhalter<TAB>Wert`, UTF-8) – Dateien des Makros
  aus `%LOCALAPPDATA%\NotarAnonym\Anonym_*.txt` lassen sich in Schritt 3 laden und umgekehrt.
- Logik in `js/anonym.js` (ohne DOM), Oberfläche `js/app.js`. Selbsttest mit erfundenen Daten: `node anonymisierung/test.mjs`.
- Versionszeile steht direkt in `index.html` (`<p class="stand-version">`, Stil in `styles.css`), nicht über `stand.py`,
  weil die CSP keine Inline-Stile erlaubt.
- 1.1: „Direkt nach Claude“ kopiert und öffnet `https://claude.ai/new` im neuen Tab (das Tool sendet nichts, Einfügen mit Strg+V).
  „Als PDF speichern“ (`js/pdf.js`, Helvetica/WinAnsi, kein Info-Wörterbuch) und die Word-Datei des anonymisierten Texts
  heißen neutral `Anonymisiert <JJJJMMTT_HHMM>`, weil der Originalname echte Namen enthalten kann.
