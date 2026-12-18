# Bundesanzeiger: Liquidation und Kapitalherabsetzung

Liest Auflösungs- bzw. Kapitalherabsetzungsbeschluss, Handelsregisteranmeldung und Registerausdruck (PDF mit Text,
.docx, .txt) und stellt die Veröffentlichung für den Bundesanzeiger zusammen:

- **Liquidation** (GmbH/UG § 65 Abs. 2 GmbHG, AG § 267 AktG, eG § 82 Abs. 2 GenG): Gläubigeraufruf, Unterzeichner
  „Der Liquidator / Die Liquidatorin / Die Liquidatoren“ (AG: Abwickler), auf Wunsch mit Namen.
- **Kapitalherabsetzung** (§ 58 Abs. 1 Nr. 1 GmbHG): Beschluss (von … um … auf …, Zweck) mit Gläubigeraufruf,
  Unterzeichner „Die Geschäftsführung“. Hinweise: vereinfachte Herabsetzung (§ 58a GmbHG) ohne Aufruf; AG: Hinweis
  in der Eintragungsbekanntmachung des Gerichts (§ 225 AktG); Mindeststammkapital.
- **Sperrjahr** ab Veröffentlichungstag (§ 73 GmbHG bzw. § 58 Abs. 1 Nr. 3 GmbHG), Wiedervorlage als .ics.

Der Bundesanzeiger hat für Gesellschaftsbekanntmachungen **keine Import-Schnittstelle** (XML nur für
Rechnungslegungsunterlagen, Stand 12/2026); bestellt wird über das Web-Formular der Publikations-Plattform
(Gesellschaftsbekanntmachungen › Gesellschaften mbH › Eine neue Veröffentlichung › Liquidation). Daher:

- Datenblatt mit Kopier-Knöpfen.
- Lesezeichen „BAnz ausfüllen“ (`js/ausfuellen.js`): Daten per Zwischenablage (JSON, Marke `BANZ-AUSFUELLEN-1`);
  „Automatisch ausfüllen“ sucht Felder über Beschriftung (label/aria/placeholder/Tabellenzelle) und füllt auch
  Rich-Text-Editoren (contenteditable/iframe per insertText). Fallback: ins Feld klicken, im Fenster „einsetzen“.
  Die echten Feldnamen der Plattform sind noch nicht bekannt (Login nötig) → `testdaten/mock-formular.html` ist geraten.
- Lesezeichen „BAnz Felder auslesen“ (`js/lesezeichen.js`): nur Feldbezeichnungen, keine Eingaben.

`js/basis.js` ist eine Kopie von `transparenzregister/js/auslesen.js` (Firma, Sitz, Register, Personen), weil jedes
Tool als eigener Ordner (auch nach „Tools intern“) kopiert wird. CSP `connect-src 'none'`; keine Daten verlassen den PC.
`testdaten/`: nur erfundene Daten.
