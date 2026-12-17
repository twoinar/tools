# Tools

Werkzeuge fürs Notariat, als Webseite unter https://tools.notariat-woinar.de/tools/ (IONOS-Server mit Login, siehe `server/`).
Jedes Tool liegt in einem eigenen Unterordner und läuft vollständig im Browser.

## Öffentlich (zum Teilen mit Kollegen)

- `xnp/` – XNP – Sonstige Anträge: erstellt aus der elektronisch beglaubigten Abschrift einen
  Importordner für XNP „Sonstige Anträge“ (siehe `xnp/README.md`). `erbausschlagung/` leitet dorthin um.
- `geldwaesche/` – Geldwäscheprüfung Kaufvertrag: liest einen Kaufvertrag und erstellt eine
  Prüfliste nach GwG und GwGMeldV-Immobilien samt Vermerk (siehe `geldwaesche/README.md`).
- `handyscan/` – Handy-Scan: Dokumente beim Vorgespräch mit dem Handy fotografieren und als PDF
  in der Vorgangsablage am Büro-PC speichern. Läuft auf dem Büro-PC im Büro-WLAN, nicht auf GitHub
  Pages (siehe `handyscan/README.md`). Download als `apps/handyscan/Handy-Scan.zip` – nach
  Änderungen in `handyscan/` neu packen.
- `boegen/` – Bögen für Notariate in Brandenburg: allgemeine Kopie von Vorgesprächsbogen (mit Erbspiegel,
  Grundstückswert, Geschäftswert, Kostenberechnung) und Vollzugsbogen aus `twoinar/boegen`. Name, Anschrift,
  Kontakt und Mitarbeiter trägt jedes Notariat unter „Notardaten“ ein (`boegen/notar.js`, nur im Browser,
  Export/Import als `Notardaten.json`). Inhaltlich sind sie gleich wie Thomas' Bögen in `twoinar/boegen`:
  `python3 werkzeuge/kollegen-boegen.py <twoinar/boegen>` erzeugt klassischen Bogen, Maske (über
  `werkzeuge/maske-kollegen.py`) und Vollzugsbogen neu und ersetzt nur die Daten des Notariats Woinar sowie
  KI über den Server und Mail-Benachrichtigung (Kollegen nutzen die KI mit eigenem API-Schlüssel). Die Aktion
  „Bögen aktualisieren“ (`.github/workflows/intern-boegen.yml`) macht das stündlich. Bricht das Skript ab, hat
  sich die Quelle geändert und das Skript muss angepasst werden; die Kollegen-Bögen bleiben dann unverändert.
  Auf dem Server sind alle Tools unter `/tools/` und der Kostenrechner ohne Login erreichbar; Login nur für
  Tools intern, das Claude-Fenster, `/api/` und Thomas' eigene Bögen unter `/boegen/` (`server/Caddyfile`).
- `transparenzregister/` – Transparenzregister nach Gründung (GmbH, UG, AG, KG, GmbH & Co. KG, OHG, eGbR, PartG, eG): liest Gründungsurkunde und/oder Registeranmeldung aus,
  ermittelt die wirtschaftlich Berechtigten und zeigt ein Datenblatt mit Kopier-Knöpfen für die Mitteilung
  (keine Import-Schnittstelle beim Register; siehe `transparenzregister/README.md`).
- `abschrift/` – Abschrift vorbereiten (Version 4.3, von Thomas gebaut; ab 4.1 eigene Vorschau mit „Zur Stelle“-Sprung, ab 4.2 Anschriften von Gesellschaften u. ä. nicht vorangehakt, ab 4.3 Anschriften über Zeilenumbruch und Rahmen von Hand verschieben): elektronisch unterschriebene Urkunde
  (UB oder Beurkundung, PDF) laden; Unterschriftsbilder der Beteiligten (Annotationen Stamp/Ink, ProDesk-Smart-
  Metadaten) werden gelöscht und durch „gez. Vorname Nachname“ ersetzt, Wohnanschriften auf den Ort gekürzt (Straße
  echt per Redaction entfernt), das Siegelbild bleibt. Beglaubigungsvermerk entsteht in XNP. Eine HTML-Datei
  (ca. 7 MB) mit eingebautem MuPDF.js 1.28 (WASM) und pdf-lib 1.17.1, nichts wird hochgeladen. Quellcode in
  `abschrift/quelle/` (`app4.html`, `core.js`, README); `python3 abschrift/quelle/bundle.py <ordner-mit-node_modules>`
  baut `abschrift/index.html` neu. MuPDF steht unter AGPL: der Hinweis samt Quellcode-Link (`abschrift/quelle/index.html`)
  muss bleiben. Version und Stand stehen im Footer von `app4.html` (nicht über `stand.py`). Wird über
  `werkzeuge/intern-tools.json` auch nach Tools intern übernommen.
- `lageplan/` – Lageplan schraffieren: Lageplan-PDF laden, Flächen durch Anklicken der Eckpunkte schraffieren
  (mehrere Flächen dürfen sich überlagern, z. B. Wegerecht über der Teilfläche), Linien für Leitungen und Wege
  zeichnen (Linienart, Stärke, Farbe), Beschriftung aus Vorlagen (Weg, Straße, Leitung, Strom-, Wasser-, Abwasser-,
  Telekom-, Medien-, Gasleitung) oder frei; Eckpunkte mit A, B, C …. Bemaßung: Maßlinien mit Pfeilen, Seitenlängen und
  Flächengröße (m²); Maßstab wird aus dem PDF-Text („1:500“) erkannt, eingetragen oder über eine bekannte Strecke
  eingemessen. „✂ Zuschneiden“ setzt Media-/CropBox der Seite auf den gezogenen Rahmen. Weiterbearbeiten: Die gespeicherte PDF trägt
  das unveränderte Original (`lageplan-original.pdf`) und die Bearbeitung (`lageplan-bearbeitung.json`) als
  PDF-Anhänge; wird sie wieder geöffnet, ist alles wieder bearbeitbar. Speichern „In Vorgang“ nach
  `<Vorgänge-Ordner>\<Nr …>\<Nr> Lageplan schraffiert.pdf` (Ordner einmal wählen, File System Access API; die
  Vorgangsnummer steht immer vorn im Dateinamen und kommt aus `#vorgang=` – das Claude-Fenster übergibt sie –,
  aus dem Dateinamen der geladenen PDF oder von Hand), sonst „Speichern unter …“. Eine einzige HTML-Datei mit
  eingebauten Bibliotheken (pdf.js 3.11.174, pdf-lib 1.17.1), läuft daher auch offline bzw. als Datei auf Y:.
  Versionszeile steht in der Seitenleiste. Wird über die Aktion „Tools intern: öffentliche Tools übernehmen“
  (`werkzeuge/intern-tools.py`, Liste `werkzeuge/intern-tools.json`) unverändert auch nach Tools intern übernommen
  und erscheint so auch als Kachel im Claude-Fenster.
- `scheidungsfolgen/` – Notarkosten Scheidungsfolgenvereinbarung: setzt die Geschäftswerte zusammen (Gütertrennung
  § 100, Zugewinnverzicht mind. 5.000 €, Grundbesitz als Austausch, Unterhalt 45 % der Einkommensdifferenz × 10 bzw. 2 Jahre,
  Versorgungsausgleich ½ des höheren Anrechts, Erb-/Pflichtteilsverzicht, Vollmacht mit § 94, Zustimmung Scheidung 5.000 € u. a.)
  und berechnet Beurkundung, Vollzug, Betreuung, Treuhand, Auslagen und geschätzte Grundbuchkosten. Eine HTML-Datei,
  Eingaben nur im Browser. Wird über `werkzeuge/intern-tools.json` auch nach Tools intern übernommen.
- `telefonnotiz/` – Telefonnotizen (Version 1.2): Mitarbeiter nehmen Telefonate auf (Für, Anrufer, Rückrufnummer,
  Vorgangsnummer, Anliegen, dringend / bittet um Rückruf / ruft wieder an). Nur ein Ordner: Y:\Vorgänge (File System
  Access API, IndexedDB „telefonnotizen“); ein in Lageplan oder Vorgesprächsbogen derselben Adresse schon gewählter
  Ordner „Vorgänge“ wird übernommen (fremde Datenbanken nur lesen, nie anlegen). Je Notiz eine JSON-Datei in
  Y:\Vorgänge\Telefonnotizen, erledigte in `erledigt\<Jahr>\` (mit Vermerk, wer und wann). Mit Vorgangsnummer zusätzlich
  `<Nr> Telefonnotiz <JJJJ-MM-TT> <HH-MM> <Anrufer>.pdf` flach in Y:\Vorgänge (eigener kleiner PDF-Schreiber), von dort
  holt „Nebenakten holen“ sie in die ARNOtop-Nebenakte. Liste prüft alle 20 s auf neue Notizen (Titel blinkt, auf Wunsch
  lautlose Windows-Benachrichtigung; bewusst ohne Ton). Mitarbeiternamen: öffentlich leer (`/*MITARBEITER*/[]`);
  `werkzeuge/intern-tools.py` setzt sie in Tools intern aus dem verschlüsselten `boegen/vollzug.html` ein
  (`mitarbeiter_aus` in `intern-tools.json`), die interne Fassung schreibt sie nach `Telefonnotizen\mitarbeiter.json`,
  woraus auch die öffentliche Fassung liest. Kein Server, keine KI. Nicht auf der öffentlichen Startseite verlinkt.
- `anonymisierung/` – Anonymisieren für Claude (Version 1.2): Text, Word, PDF oder .odt laden, Namen, Anschriften,
  Geburtsdaten, IBAN, Telefon, E-Mail, UR-Nr., Grundbuch-, Flur- und Flurstücksangaben, Firmen und Registernummern durch
  Platzhalter im Schema des Word-Makros Anonymisierung.dotm ersetzen; Prüfansicht mit „Begriff hinzufügen“, Kopieren mit
  Hinweis für Claude, „Direkt nach Claude“ (speichert die PDF und hängt sie im Claude-Fenster an; auf fremden Adressen kopieren + claude.ai), PDF zum Hochladen (eigener PDF-Schreiber, ohne Metadaten, neutraler Dateiname „Anonymisiert <Datum>.pdf“), Rückübersetzung der Antwort (Kopieren oder Word). Zuordnung nur im Browser (30 Tage) oder als
  Schlüsseldatei im Makro-Format. CSP `connect-src 'none'`, Bibliotheken lokal (siehe `anonymisierung/README.md`).
  Wird über `werkzeuge/intern-tools.json` auch nach Tools intern übernommen.
- Grundbucheinsicht Brandenburg: nur ein Link auf die Anmeldeseite (Karte in Tools intern über den
  `url`-Eintrag in `werkzeuge/intern-tools.json`, Kachel im Claude-Fenster fest in `claude-starter/web/claude.js`).
  Den Grundbuchabruf nie automatisieren, keine Anmeldedaten speichern (Nutzungsbedingungen der OLGe).
- `apps/` – Handy-Apps mit QR-Code und Anleitung: Handy-Scan, Sprachnachricht (APK aus
  `twoinar/sprachnachricht`, Release „neueste“).

- `video/` – Erklärvideo zur Einstiegsseite (Überblick über alle Tools, nur Testdaten). Neu erzeugen nach
  größeren Änderungen; Machart wie die übrigen Erklärvideos (Playwright-Bildschirmfotos, Stimme Piper „thorsten“).

Jede Seite zeigt unten klein „Version … · Stand …“ (`python3 werkzeuge/stand.py <datei> <version>`).
Bei jeder inhaltlichen Änderung die Version erhöhen.

## Intern (`intern/`, verschlüsselt)

Der Bereich „Tools intern“ ist nur mit Passwort lesbar. Im Repository liegen ausschließlich
verschlüsselte Dateien (`intern/daten/*.bin`, AES-256-GCM, Schlüssel per PBKDF2-SHA256 mit
600 000 Iterationen aus dem Passwort). `intern/index.html` nimmt das Passwort entgegen,
`intern/sw.js` entschlüsselt die Seiten unter `intern/app/` im Browser. Das funktioniert nur
über https (tools.notariat-woinar.de) oder `localhost`.

Neu bauen bzw. Passwort ändern:

    INTERN_PASSWORT='…' python3 werkzeuge/intern-bauen.py <ordner-mit-den-internen-seiten>

Der Ordner mit den internen Seiten im Klartext gehört **nicht** in dieses Repository.

Bögen in Tools intern aktualisieren: Die GitHub-Aktion „Tools intern: Bögen aktualisieren“
(`werkzeuge/intern-boegen.py`) entschlüsselt mit dem Secret `INTERN_PASSWORT`, übernimmt alle
`*.html` aus `twoinar/boegen` nach `boegen/` und verschlüsselt mit demselben Passwort neu.
Sie läuft täglich und auf Knopfdruck; ohne inhaltliche Änderung passiert nichts.
Zum Passwortwechsel zusätzlich `intern/schluessel.json` vorher löschen (neues Salz).

Passwort wechseln ohne Klartext-Ordner: auf GitHub unter Settings › Secrets and variables › Actions
die Secrets `INTERN_PASSWORT_ALT` und `INTERN_PASSWORT` anlegen, dann unter Actions
„Tools intern: Passwort ändern“ › „Run workflow“ starten. Die Aktion entschlüsselt mit dem alten
und verschlüsselt mit dem neuen Passwort (`werkzeuge/intern-umschluesseln.py`) und lädt das
Ergebnis hoch. Danach `INTERN_PASSWORT_ALT` wieder löschen.

## Spiegel auf der Synology

`synology/` enthält ein Skript, das alle Repositories regelmäßig von GitHub holt und über die
Web Station bereitstellt (siehe `synology/README.md`).
