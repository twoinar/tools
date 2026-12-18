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

## Seiten der Publikations-Plattform (Feldlisten von Thomas, 18.12.2026)

Ab 1.2 erkennt „BAnz ausfüllen“ die Seite an festen Feldnamen (`SEITEN` in `js/ausfuellen.js`) und füllt sie beim
Anklicken sofort aus; „Ausfüllen und weiter ›“ klickt danach „Weiter“. Nur Pflichtfelder (Wunsch Thomas).

| Seite | Erkennung (name) | Aktion |
|---|---|---|
| Kundenart | `accountdata.client.ba_publishingdata.customer_type_and_descision` | `company_a` |
| Registerzuordnung | `…register_assignment` | `company_register` |
| Firma suchen | `accountdata.registered_company_list.register_court/_type/_number/company_name_index` | Gericht (Wortvergleich, „Frankfurt/Oder“), `[HRB]`, Nr., Firma; Knopf Suchen |
| Treffer | radio `accountdata.registered_company_list.selected` | Treffer mit gleichem Namen |
| Weitere Firmendaten | `…company_type_id`, `financial_year_day/month` | „keine spezielle Gesellschaftsart“, Geschäftsjahresende bleibt leer |
| Anschrift | `…houseaddress.company/ba_country_id/zipcode/town/street`, `…customer_sign` | Pflichtfelder + Kennzeichen = UVZ |
| Kunden wählen | `client_list.company`, `client_list.customer_sign` | Firmenname + UVZ (fehlt eins: nur das andere), dann „Filtern“ |
| Bereich | `publication.selected_category` | GmbH/UG `6-9`, AG `6-7`, eG `6-10` |
| Art des Auftrags (Wicket) | `…:message-type-radio` | `NEW` |
| Art der Veröffentlichung | `…:publicationSelect` (bootstrap-select) | „Liquidation“ / „Kapitalherabsetzung“ |
| Text | `…:firstStandardTextInput`, `…:signerInput` | Standardtext bleibt (nur wenn leer eigener Text); Unterzeichner |
| Termin | `…:date-type-group` (0 üblich, 2 Termin, 1 schnell), `…:customerDate1` | Wirksamkeit in der Zukunft → Termin (nächster Erscheinungstag), sonst 0 |
| Rechnung | `…bill-address-panel:*`, `…receiver-address-panel:*` | alles leeren (Vorbelegung Notar), Gesellschaft + UVZ eintragen; abweichende Versandadresse (receiver) = Liquidator mit Anschrift aus dem Beglaubigungsvermerk der Anmeldung; E-Mail von Hand |

`testdaten/mock-plattform.html` bildet diese Seiten nach.

## Helfer-Rahmen (ab 1.4)

Die Plattform lädt bei jedem Schritt die ganze Seite neu; ein Lesezeichen-Fenster in der Seite verschwindet dabei. Ein Popup (1.3) wurde von der echten Plattform beim Seitenwechsel abgetrennt (opener = null, vermutlich Cross-Origin-Opener-Policy). Deshalb zeigt „BAnz ausfüllen“ die Plattform im selben Tab in einem iframe (gleiche Adresse) an. Der Code bleibt im äußeren Tab, prüft alle 0,4 s das Dokument im Rahmen und füllt jede neu geladene Seite einmal aus. Lässt sich die Plattform nicht im Rahmen anzeigen (X-Frame-Options DENY), fällt es nach 10 s auf den alten Weg zurück (Lesezeichen je Seite). „Beenden“ lädt die aktuelle Seite ohne Rahmen. Test: `testdaten/mock-plattform-neuladen.html?s=1`.
