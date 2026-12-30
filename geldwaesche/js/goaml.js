// goAML-XML (FIU, Schema 5.0.2) für eine Verdachtsmeldung mit Transaktion (Meldungstyp VMT).
// Aufbau und Reihenfolge nach goAMLSchema.xsd (goAML Web → Neue Meldungen → XML-Schema Validator).
// Codes und Bezeichnungen aus den Auswahllisten von goAML Web (Stand 30.12.2026).

export const SCHEMA_STAND = "goAML-Schema 5.0.2, Stand 30.12.2026";

// Gründe für die Meldung (report_indicator_type), Auswahl der für Notare passenden Codes
export const INDIKATOREN = {
  A1000: "Geldwäsche",
  A1001: "Transaktion i. Z. m. Geldwäsche (FIU-Zustimmung erforderlich, § 46 Abs. 1)",
  A1003: "Transaktion i. Z. m. Geldwäsche (nachträgliche Feststellung)",
  A1004: "Geschäftsbeziehung i. Z. m. Geldwäsche",
  A2000: "Terrorismusfinanzierung",
  A3002: "Nachmeldung",
  A3003: "Anderer Grund",
  A4000: "Eiliger Sachverhalt",
  B1101: "Politisch exponierte Person (PEP)",
  B1103: "Listentreffer in sonstigen Sanktionslisten",
  B1104: "Kenntnis von strafrechtlichen Ermittlungen gegen den Kunden",
  B1105: "Kunde oder wirtschaftlich Berechtigter aus Staat ohne gleichwertige Standards in Bezug auf Geldwäscheprävention",
  B1201: "Vorlage gefälschter / auffälliger Personaldokumente (Verschleierung der Identität)",
  B1203: "Verweigerung erforderlicher Angaben zur Identifizierung des Kunden",
  B1204: "Auffälliges Verhalten des Kunden",
  B1205: "Verwendung falscher oder auffälliger Dokumente / Geschäftsunterlagen",
  B1207: "Verweigerung / Verschleierung der Offenlegung des wirtschaftlich Berechtigten",
  B1208: "Verschleierung des wirtschaftlich Berechtigten durch komplexe / internationale Unternehmensstruktur",
  B1302: "Auffälliger / nicht nachvollziehbarer wirtschaftlicher Hintergrund des Kunden",
  B1304: "Kunde bindet ohne nachvollziehbaren Grund Vermittler oder Dritte ein",
  B1305: "Kunde handelt offensichtlich für Dritte (Strohmannfunktion)",
  B1307: "Beteiligung von / an Scheinunternehmen",
  B2101: "Wirtschaftlich nicht plausible Transaktion",
  B2104: "Unbekannte Mittelherkunft",
  B2106: "Nicht plausible Nutzung verschiedener Konten / Durchlaufkonten / Sammelkonten",
  B2108: "Transaktion soll aus nicht nachvollziehbaren Gründen unter großem Zeitdruck durchgeführt werden",
  B2112: "Transaktion liegt über oder unter dem angekündigten Wert",
  B2204: "Ungewöhnlich hohe Barzahlungen / Bargeldabhebungen",
  B2206: "Unübliche Barzahlung im Geschäftsverkehr",
  B2302: "Transaktion in/aus Offshore-Finanzplatz",
  B2303: "Transaktion in/aus Drittstaaten ohne hinreichende Systeme gegen Geldwäsche und Terrorismusfinanzierung",
  B2305: "Transaktion in/aus Staaten mit Sanktionen oder Embargos",
  B2401: "Sonstige Tatsachen",
  C1011: "Auffälligkeiten i. Z. m. Kryptowährungen",
  C1015: "Auffälligkeiten i. Z. m. Kauf/Verkauf von Immobilien",
  C1019: "Auffälligkeiten i. Z. m. Kauf/Verkauf von Edelmetallen",
  D1002: "Betrug und Untreue",
  D1004: "Steuerdelikte",
  D1014: "Geldwäsche (§ 261 StGB)",
  D1019: "Andere Straftat",
  D1020: "Straftat nicht erkennbar",
};

// Vorschlag je Meldetatbestand der GwGMeldV-Immobilien (eigene Zuordnung, bitte prüfen)
const JE_GRUND = {
  m3_1: ["B1105"], m3_2: ["B2303"], m3_3: ["B1103"],
  m4_1: ["B1203"], m4_2: ["B1201"], m4_3: ["B1305"], m4_4: ["B1104"], m4_5: ["B1302"], m4_6: ["B1208"], m4_7: ["D1004"],
  m5_1: ["B1203"], m5_2: ["B1205"], m5_3: ["B1304"], m5_4: ["B2303"],
  m6_1_1: ["B2204"], m6_1_2: ["B2101"], m6_1_3: ["B2101"], m6_1_4: ["B1304"], m6_1_5: ["B2101"],
  m6_2: ["B2101"], m6_3: ["B2106"], m6_4: ["B1203"], allg: ["B2401"],
};

export function indikatorVorschlag(gruende, { eilig = false, nachmeldung = false, verdacht = false } = {}) {
  const s = new Set(["A1000", "C1015"]);
  for (const g of gruende) for (const c of JE_GRUND[g] || []) s.add(c);
  if (eilig) s.add("A4000");
  if (nachmeldung) s.add("A3002");
  s.add(verdacht ? "D1019" : "D1020");
  return s;
}

// Staatsangehörigkeit (Adjektiv oder Staat) → ISO-Code
const STAATEN = {
  deutsch: "DE", deutschland: "DE", polnisch: "PL", polen: "PL", österreichisch: "AT", österreich: "AT", schweizerisch: "CH", schweiz: "CH",
  französisch: "FR", frankreich: "FR", italienisch: "IT", italien: "IT", niederländisch: "NL", niederlande: "NL", tschechisch: "CZ", tschechien: "CZ",
  ukrainisch: "UA", ukraine: "UA", russisch: "RU", russland: "RU", türkisch: "TR", türkei: "TR", britisch: "GB", "vereinigtes königreich": "GB",
  amerikanisch: "US", usa: "US", rumänisch: "RO", rumänien: "RO", bulgarisch: "BG", bulgarien: "BG", spanisch: "ES", spanien: "ES",
  dänisch: "DK", dänemark: "DK", schwedisch: "SE", schweden: "SE", ungarisch: "HU", ungarn: "HU", griechisch: "GR", griechenland: "GR",
  kroatisch: "HR", kroatien: "HR", syrisch: "SY", syrien: "SY", vietnamesisch: "VN", vietnam: "VN", chinesisch: "CN", china: "CN",
  belarussisch: "BY", weißrussisch: "BY", litauisch: "LT", litauen: "LT", lettisch: "LV", lettland: "LV", estnisch: "EE", estland: "EE",
  slowakisch: "SK", slowakei: "SK", slowenisch: "SI", slowenien: "SI", portugiesisch: "PT", portugal: "PT", belgisch: "BE", belgien: "BE",
  luxemburgisch: "LU", luxemburg: "LU", irisch: "IE", irland: "IE", finnisch: "FI", finnland: "FI", norwegisch: "NO", norwegen: "NO",
  serbisch: "RS", serbien: "RS", albanisch: "AL", albanien: "AL", indisch: "IN", indien: "IN", israelisch: "IL", israel: "IL",
  kasachisch: "KZ", georgisch: "GE", armenisch: "AM", aserbaidschanisch: "AZ", "vereinigte arabische emirate": "AE", emiratisch: "AE",
};
export function landCode(text) {
  const t = String(text || "").trim().toLowerCase().replace(/e[rn]?$/, "");
  if (!t) return "";
  if (/^[a-z]{2}$/.test(t)) return t.toUpperCase();
  return STAATEN[t] || STAATEN[t + "e"] || STAATEN[String(text).trim().toLowerCase()] || "";
}

const AUSWEIS = { Personalausweis: "1", Reisepass: "2", Ausweisersatz: "3", Passersatz: "4", Führerschein: "12", Aufenthaltstitel: "13" };
const RECHTSFORM = { AG: "1", eG: "2", "e. V.": "4", "e.V.": "4", GbR: "6", GmbH: "7", "GmbH & Co. KG": "8", KG: "10", KGaA: "11", OHG: "12", "UG (haftungsbeschränkt)": "13" };

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]))
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
}
const kurz = (s, n) => String(s ?? "").trim().slice(0, n);
function tag(name, wert, max) {
  const v = max ? kurz(wert, max) : String(wert ?? "").trim();
  return v ? `<${name}>${esc(v)}</${name}>` : "";
}
const datum = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? `${iso}T00:00:00` : "");
const betrag = (n) => (n == null || Number.isNaN(n) ? "" : Number(n).toFixed(2));

function adresse(a, art = "2") {
  if (!a || !(a.strasse || a.ort)) return "";
  const land = landCode(a.land) || "DE";
  return `<address>${tag("address_type", art)}${tag("address", a.strasse || "unbekannt", 100)}${tag("city", a.ort || "unbekannt", 255)}${tag("zip", a.plz, 10)}${tag("country_code", land)}</address>`;
}

// t_person (Reihenfolge laut Schema)
function person(p) {
  const g = p.anrede === "Herr" ? "M" : p.anrede === "Frau" ? "F" : "";
  const nat = landCode(p.staatsangehoerigkeit);
  const ad = adresse(p);
  const ausweis = p.ausweisnr ? `<identification>${tag("type", AUSWEIS[p.ausweisart] || "13")}${tag("number", p.ausweisnr, 255)}${tag("expiry_date", datum(p.gueltig))}${tag("issued_by", p.behoerde, 255)}${tag("issue_country", landCode(p.ausweisland) || nat || "DE")}</identification>` : "";
  return [
    tag("gender", g), tag("title", p.titel, 30), tag("first_name", p.vorname || "unbekannt", 100), tag("last_name", p.nachname || "unbekannt", 100),
    tag("birthdate", datum(p.geburtsdatum)), tag("birth_place", p.geburtsort, 255), tag("mothers_name", p.geburtsname, 100),
    tag("nationality1", nat), tag("residence", landCode(p.land)),
    ad ? `<addresses>${ad}</addresses>` : "", tag("occupation", p.beruf, 255), ausweis,
  ].join("");
}

// t_entity (Gesellschaft als Kontoinhaber)
function gesellschaft(p) {
  const ad = adresse(p, "1");
  return [
    tag("name", p.firma || "unbekannt", 255), tag("incorporation_legal_form", RECHTSFORM[p.rechtsform] || (p.rechtsform ? "16" : "")),
    tag("incorporation_number", (String(p.register).match(/(?:HR[AB]|GnR|PR|VR|GsR)\s*\d+\s*[A-Z]*/) || [p.register])[0], 50),
    ad ? `<addresses>${ad}</addresses>` : "",
    tag("incorporation_state", (String(p.register).match(/Amtsgericht\s+[^,;]+?(?=\s+(?:unter\s+)?(?:HR|GnR|PR|VR|GsR)|$)/) || [""])[0], 255),
    tag("incorporation_country_code", landCode(p.land) || "DE"),
  ].join("");
}

function konto(k, inhaber) {
  const iban = String(k.iban || "").replace(/\s/g, "").toUpperCase();
  const bic = String(k.bic || "").replace(/\s/g, "").toUpperCase();
  const blz = iban.startsWith("DE") && iban.length === 22 ? iban.slice(4, 12) : "";
  const institut = bic ? tag("swift", bic, 11) : tag("institution_code", blz || "unbekannt", 50);
  const firmen = inhaber.filter((p) => p.art === "juristisch");
  const menschen = inhaber.filter((p) => p.art !== "juristisch");
  return [
    tag("institution_name", k.bank, 255), institut, tag("account", iban || "unbekannt", 255), tag("currency_code", "EUR"),
    tag("account_name", inhaber.map((p) => (p.art === "juristisch" ? p.firma : `${p.vorname} ${p.nachname}`.trim())).join(", ") || k.inhaberText, 255),
    iban ? tag("iban", iban, 34) : "",
    firmen[0] ? `<t_entity>${gesellschaft(firmen[0])}</t_entity>` : "",
    ...menschen.map((p, i) => `<signatory>${i === 0 ? "<is_primary>1</is_primary>" : ""}<t_person>${person(p)}</t_person><role>1</role></signatory>`),
  ].join("");
}

function ibanLand(iban) {
  const c = String(iban || "").replace(/\s/g, "").slice(0, 2).toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : "DE";
}

// d = { rentityId, benutzer, aktenzeichen, vormeldung, meldedatum, sachverhalt, hinweise, indikatoren:[...], zahlungen:[{nr, datum, betrag, bar, zweck, von:{iban,bic,bank,inhaber:[personen],inhaberText}, an:{...}}], objekt:{beschreibung, eigentuemer, wert, groesse, grundbuch, flurstueck, adresse:{strasse,plz,ort}} }
export function goamlXml(d) {
  const fehler = [];
  if (!/^\d+$/.test(String(d.rentityId || ""))) fehler.push("goAML-Organisations-ID fehlt (Abschnitt 2)");
  if (!d.aktenzeichen) fehler.push("Aktenzeichen fehlt");
  if (!d.zahlungen.length) fehler.push("mindestens eine Zahlung mit Datum eintragen (Abschnitt 6)");
  if (!d.indikatoren.length) fehler.push("mindestens einen Grund (Code) auswählen");
  if (d.sachverhalt.length > 8000) fehler.push(`Sachverhalt hat ${d.sachverhalt.length} Zeichen, erlaubt sind 8.000`);
  const objekt = d.objekt;
  const gut = objekt ? `<goods_services><item>${[
    tag("item_type", "7"), tag("description", objekt.beschreibung, 8000), tag("presently_registered_to", objekt.eigentuemer, 500),
    tag("estimated_value", betrag(objekt.wert)), tag("currency_code", "EUR"), tag("size", objekt.groesse ? String(objekt.groesse).replace(/\./g, "").replace(",", ".") : ""),
    objekt.groesse ? tag("size_uom", "m²") : "", adresse(objekt.adresse, "3"),
    tag("registration_number", objekt.grundbuch, 255), tag("identification_number", objekt.flurstueck, 255),
  ].join("")}</item></goods_services>` : "";
  const trans = d.zahlungen.map((z, i) => `<transaction>${[
    tag("transactionnumber", z.nr, 100), tag("transaction_description", z.zweck, 8000), tag("date_transaction", datum(z.datum)),
    tag("transmode_code", z.bar ? "2" : "1"), tag("amount_local", betrag(z.betrag)),
    `<t_from>${tag("from_funds_code", z.bar ? "13" : "24")}<from_account>${konto(z.von, z.von.inhaber)}</from_account>${tag("from_country", ibanLand(z.von.iban))}</t_from>`,
    `<t_to>${tag("to_funds_code", z.bar ? "13" : "24")}<to_account>${konto(z.an, z.an.inhaber)}</to_account>${tag("to_country", ibanLand(z.an.iban))}</t_to>`,
    i === 0 ? gut : "",
  ].join("")}</transaction>`).join("");
  const xml = `<?xml version="1.0" encoding="utf-8"?>\n<report>${[
    tag("rentity_id", d.rentityId), tag("submission_code", "E"), tag("report_code", "VMT"),
    tag("entity_reference", d.aktenzeichen, 255), tag("fiu_ref_number", d.vormeldung, 255),
    tag("submission_date", datum(d.meldedatum)), tag("currency_code_local", "EUR"),
    tag("reporting_user_code", d.benutzer, 50),
    tag("reason", d.sachverhalt, 8000), tag("action", d.hinweise, 8000),
    trans,
    `<report_indicators>${d.indikatoren.map((c) => tag("indicator", c)).join("")}</report_indicators>`,
  ].join("")}</report>\n`;
  return { xml, fehler };
}
