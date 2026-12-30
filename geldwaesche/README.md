# Geldwäscheprüfung Kaufvertrag

Liest einen Kaufvertrag (PDF mit Text, Word .docx oder Text) im Browser und erstellt eine
Prüfliste nach GwG und GwGMeldV-Immobilien mit Fundstellen aus dem Vertrag. Am Ende steht
ein Vermerk zum Ausdrucken oder als Textdatei. Die Seite sendet keine Daten
(Content-Security-Policy `connect-src 'none'`); gespeichert werden im Browser nur der Name
des Bearbeiters und eine eigene Liste der Hochrisikostaaten.

Was geprüft wird (`js/regeln.js`):

- Pflichten bei jedem Erwerb: Identifizierung, wirtschaftlich Berechtigte, Transparenzregister
  und Dokumentation der Eigentums- und Kontrollstruktur (§§ 10, 11, 12 Abs. 4, 20, 23a GwG),
  PEP, Sanktionslisten, Barzahlungsverbot (§ 16a GwG).
- Meldepflichtige Sachverhalte nach §§ 3 bis 6 GwGMeldV-Immobilien; „entkräftet“ nach § 7 mit Begründung.
- Risikofaktoren nach § 15 GwG und Anlage 2 GwG.

Die Erkennung (`js/erkennen.js`) ist regelbasiert: Beteiligte, Kaufpreis, Zahlungsweise
(bar, Krypto, Gold), Vorauszahlungen, Zahlung durch Dritte, IBANs, Raten, Treuhand,
Vollmachten und Konsulate, Vorerwerb, Staatenbezug (`js/staaten.js`). Was der Vertrag nicht
zeigt (PEP, Strafverfahren, Einkommensverhältnisse …), beantwortet der Notar selbst.

Hochrisikostaaten: EU-Liste, anwendbar ab 29.01.2026. Bei Änderungen `HOCHRISIKO` und
`HOCHRISIKO_STAND` in `js/staaten.js` anpassen (oder in der Seite unter „Einstellungen“).

Testverträge mit erfundenen Personen: `testdaten/` (`erzeuge_testvertraege.py` erzeugt PDF und DOCX).

## Verdachtsmeldung vorbereiten (`meldung.html`, ab 30.12.2026)

Vertrag (PDF, DOCX, TXT) hineinziehen oder aus der Prüfung mit „Verdachtsmeldung an die FIU vorbereiten“
übernehmen. Die Seite erkennt Meldetatbestände aus dem Vertrag (oben, vorausgewählt) und zeigt alle übrigen
als Abhakfelder mit einfacher Erklärung (z. B. Zahlung vor der Beurkundung, die erst Kontoauszüge zeigen).
Personen, Grundstück und Kaufpreis werden aus dem Vertrag vorbelegt; Zahlungen aus den Belegen eintragen.

Ausgabe: Blöcke in der Reihenfolge des GwG-Meldeportals der BNotK / goAML Web (Allgemeine Angaben, Sachverhalt,
Rechtsgeschäft, Grundstück, Geschäftsbeziehung, Beteiligte, Transaktionen, Ergänzende Informationen, Dokumente)
mit Kopier-Knopf, fertig formulierte Sachverhaltsdarstellung (§ 3 GwGMeldV), Frist nach § 46 Abs. 1 GwG
(Feiertage je Land), Druck als Aktenentwurf. Falldaten werden nicht gespeichert; nur Notarname und Amtssitz.
Importdatei für goAML (Abschnitt 9, `js/goaml.js`): erzeugt eine Verdachtsmeldung mit Transaktion (Meldungsart VMT)
nach goAML-Schema 5.0.2 (Stand 30.12.2026; XSD im internen goAML-Bereich unter Neue Meldungen → XML-Schema Validator,
nicht im Repository). Enthalten: Organisations-ID (rentity_id, einmalig in Abschnitt 2 eintragen, wird gespeichert),
Aktenzeichen, Sachverhalt (reason, max. 8.000 Zeichen), Maßnahmen (action), je Zahlung eine Transaktion mit Konten,
Kontoinhabern (Person oder Gesellschaft) und dem Grundstück als Vermögensgegenstand, Meldegründe (report_indicators,
Vorschlag aus den Tatbeständen, abänderbar). Mit Testdaten gegen das XSD geprüft (xmllint).
In goAML: Neue Meldungen → Web-Meldungen erfassen → „Neue Meldung durch XML-Datei erstellen“; die Meldung öffnet
als Entwurf, dort prüfen, Anlagen anhängen und selbst übertragen. Bei neuer Schemafassung `goaml.js` anpassen.
Testvertrag: `testdaten/4-vorauszahlung.*` (erfundene Personen).
