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
- 1.2: „Direkt nach Claude“ auf tools.notariat-woinar.de: speichert die anonymisierte PDF (Download) und übergibt sie über
  `localStorage["claude-anhang"]` (`{name, pdf: base64, zeit, sitzung}`) an das Claude-Fenster (`/claude`, gleiche Herkunft),
  das sie abholt, sofort löscht (gültig 10 min) und mit der ersten Frage als `document` an die API schickt. Unter der Antwort
  „Mit echten Daten kopieren“ (liest `anonymisierung.zuordnungen` dieses Browsers, nur lokal; abgelegt wird die anonymisierte
  Fassung). Auf anderen Adressen (Kollegen) weiter: Text kopieren und claude.ai öffnen.
- 1.3 (Praxistest 17.12.): zusätzlich erkannt – Anschriften ohne Straßen-Endung aus dem Zusammenhang (vor „, PLZ“,
  nach „PLZ Ort,“, nach wohnhaft/belegen/Lage/…fläche/OT), Firmen in Großbuchstaben und ausgeschrieben („Gesellschaft mit
  beschränkter Haftung“), Banken, Orte von Gericht/Sitz/Amtssitz/„Verhandelt zu“, „Grundbuch … von X“, UVZ ohne Kürzel
  („Nummer 62/2026 P des Urkundenverzeichnisses“, „62/2026 P“), „VG 40999“, Datum in Worten, Notar und „Familie X“ wie
  Personen, Flächen (m², qm, ha) und Beträge (€, EUR, „in Worten“; abschaltbar). Prüfhinweise: Name + Hausnummer,
  Großbuchstaben-Wörter, längere Zahlen, Wörter nach in/aus/bei/zu … – orange in der Vorschau. Test: `testdaten/praxis-test.txt`.
