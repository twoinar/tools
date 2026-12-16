# Transparenzregister nach GmbH-Gründung

Liest Gründungsurkunde (Satzungsgründung oder Musterprotokoll), Handelsregisteranmeldung und – nach der
Eintragung – Eintragungsnachricht bzw. HR-Ausdruck (PDF mit Text, .docx, .txt) und stellt die Angaben für die
Mitteilung an das Transparenzregister (transparenzregister.de, Bundesanzeiger Verlag) zusammen.

Das Transparenzregister hat **keine Import-Schnittstelle** für Mitteilungen (Stand 12/2026); Mitteilungen gehen
nur über das Web-Formular. Daher: Datenblatt in Formular-Reihenfolge mit Kopier-Knöpfen. Ein Ausfüll-Lesezeichen
folgt, sobald die Feldliste des Formulars vorliegt (Lesezeichen „TR Felder auslesen“, `js/lesezeichen.js`;
es liest nur Feldbezeichnungen, keine Eingaben).

- Alles im Browser, CSP `connect-src 'none'`; keine Daten verlassen den PC.
- `js/auslesen.js`: regelbasiertes Auslesen (Firma, Sitz, Geschäftsanschrift, Registergericht/HRB, UVZ,
  Personen mit Geburtsdatum/Wohnort/Staatsangehörigkeit, Übernahme der Geschäftsanteile, Geschäftsführer).
  Wirtschaftlich Berechtigte: natürliche Personen mit mehr als 25 % (§ 3 Abs. 2 GwG); Gesellschaften als
  Gesellschafterin werden als „mittelbar prüfen“ gemeldet; ohne Berechtigten gelten die Geschäftsführer als fiktive
  wirtschaftlich Berechtigte (§ 3 Abs. 2 Satz 5 GwG).
- „Speichern“ legt `<UVZ> <Firma> Transparenzregister.json` ab; nach der Eintragung diese Datei zusammen mit der
  Eintragungsnachricht laden – dann wird nur die HRB-Nummer ergänzt, eigene Änderungen bleiben.
- `testdaten/`: nur erfundene Daten.
