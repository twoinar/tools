# Transparenzregister nach Gründung

Rechtsformen (`FORMEN` in `js/auslesen.js`): GmbH, UG, AG/SE/KGaA, KG, GmbH & Co. KG, OHG, eGbR, PartG, eG, e. V.
Beteiligung je Form: GmbH/UG Nennbeträge; AG Stückaktien; KG Kommanditeinlagen (Haftsummen) + Hinweis auf Kontrolle
durch die Komplementär-GmbH; GbR/OHG/PartG Prozentangaben, sonst gleiche Anteile (§ 709 Abs. 3 BGB); eG/e. V. eine
Stimme je Mitglied → bei mehr als drei Mitgliedern fiktiv der Vorstand. Fiktive wB (§ 3 Abs. 2 S. 5 GwG) je Form:
Geschäftsführer, Vorstand, geschäftsführende Gesellschafter, Komplementär bzw. Geschäftsführer der Komplementärin.

Liest Gründungsurkunde (Satzungsgründung oder Musterprotokoll), Handelsregisteranmeldung und – nach der
Eintragung – Eintragungsnachricht bzw. HR-Ausdruck (PDF mit Text, .docx, .txt) und stellt die Angaben für die
Mitteilung an das Transparenzregister (transparenzregister.de, Bundesanzeiger Verlag) zusammen.

Das Transparenzregister hat **keine Import-Schnittstelle** für Mitteilungen (Stand 12/2026); Mitteilungen gehen
nur über das Web-Formular (Angular-Material-Stepper `/eintragung/eintragungsstrecke`, 6 Schritte). Daher:

- Datenblatt in Formular-Reihenfolge mit Kopier-Knöpfen.
- Lesezeichen „TR ausfüllen“ (`js/ausfuellen.js`): das Tool kopiert die Daten (JSON, Marke `TR-AUSFUELLEN-1`) in die
  Zwischenablage; das Lesezeichen liest sie auf transparenzregister.de und zeigt ein Fenster mit Knöpfen für
  Schritt 1 (Rechtseinheit, auch „in Gründung“), Schritt 3 (Datum von, tatsächlich/fiktiv) und je Person Schritt 4.
  Felder werden über ihre Beschriftung (mat-label/Platzhalter) gefunden, mat-selects über das Overlay
  (`.cdk-overlay-container mat-option`) nach Optionstext. Schritt 2 und Absenden bleiben von Hand. Die als Gründungsurkunde erkannte PDF (nur diese, nur die erste) geht base64-kodiert mit in die Zwischenablage; das Lesezeichen legt sie per DataTransfer ins Upload-Feld (input[type=file]) und löst „change“ aus.
  Das Fenster lässt sich an der blauen Kopfzeile verschieben und mit „–“ einklappen (Lage bleibt bis zum Neuladen).
  `testdaten/mock-formular.html` bildet die Felder (Stand 16.12.2026) zum Testen nach.
- Lesezeichen „TR Felder auslesen“ (`js/lesezeichen.js`): liest nur Feldbezeichnungen, keine Eingaben – für den Fall,
  dass das Register sein Formular ändert.
- Prozentangaben werden auf die zweite Nachkommastelle aufgerundet (Vorgabe des Registers).

- Alles im Browser, CSP `connect-src 'none'`; keine Daten verlassen den PC.
- `js/auslesen.js`: regelbasiertes Auslesen (Firma, Sitz, Geschäftsanschrift, Registergericht/HRB, UVZ,
  Personen mit Geburtsdatum/Wohnort/Staatsangehörigkeit, Übernahme der Geschäftsanteile, Geschäftsführer).
  Wirtschaftlich Berechtigte: natürliche Personen mit mehr als 25 % (§ 3 Abs. 2 GwG); Gesellschaften als
  Gesellschafterin werden als „mittelbar prüfen“ gemeldet; ohne Berechtigten gelten die Geschäftsführer als fiktive
  wirtschaftlich Berechtigte (§ 3 Abs. 2 Satz 5 GwG).
- „Speichern“ legt `<UVZ> <Firma> Transparenzregister.json` ab; nach der Eintragung diese Datei zusammen mit der
  Eintragungsnachricht laden – dann wird nur die HRB-Nummer ergänzt, eigene Änderungen bleiben.
- `testdaten/`: nur erfundene Daten.
