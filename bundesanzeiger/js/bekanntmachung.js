// Liest Gesellschafterbeschluss (Auflösung oder Kapitalherabsetzung), Registeranmeldung und Registerausdruck
// und stellt die Angaben für die Veröffentlichung im Bundesanzeiger zusammen. Läuft vollständig im Browser.
import {
  glaetten, datumIso, euro, nameTeilen, schluessel, personenFinden, gesellschaftLesen, registerLesen,
  anschriftLesen, uvzLesen, formErkennen, DATUM, DATUM_LANG, ORT, NAME_G, ZUSATZ,
} from "./basis.js";

// Rechtsformen, für die das Tool Texte kennt
export const FORMEN = {
  gmbh: { name: "GmbH", rubrik: "Gesellschaften mit beschränkter Haftung", organ: "Gesellschafterversammlung", kapital: "Stammkapital", vertreter: "Geschäftsführung" },
  ug: { name: "UG (haftungsbeschränkt)", rubrik: "Gesellschaften mit beschränkter Haftung", organ: "Gesellschafterversammlung", kapital: "Stammkapital", vertreter: "Geschäftsführung" },
  ag: { name: "Aktiengesellschaft", rubrik: "Aktiengesellschaften (AG, SE)", organ: "Hauptversammlung", kapital: "Grundkapital", vertreter: "Vorstand" },
  eg: { name: "eingetragene Genossenschaft", rubrik: "Genossenschaften (eG, SCE)", organ: "Generalversammlung", kapital: "", vertreter: "Vorstand" },
};

export const ANLAESSE = {
  liquidation: "Auflösung / Liquidation – Gläubigeraufruf",
  herabsetzung: "Kapitalherabsetzung – Bekanntmachung mit Gläubigeraufruf",
};

const BET = String.raw`(?:(?:EUR|€)\s*(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)(?:\s*(?:EUR|€|Euro)\b)?|(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)\s*(?:EUR\b|€|Euro\b))`;
const betrag = (m, i) => euro(m[i] || m[i + 1]);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function zahlText(n) {
  return Number(n || 0).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function datumText(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : "";
}

// Worum geht es?
export function anlassErkennen(t) {
  const herab = (t.match(/Herabsetzung des (?:Stamm|Grund)kapitals|(?:Stamm|Grund)kapital(?:[^.]|\.(?=\d)){0,160}?herabgesetzt|Kapitalherabsetzung/g) || []).length;
  const aufl = (t.match(/aufgelöst|Auflösung der (?:Gesellschaft|Genossenschaft)|Liquidat(?:ion|or|orin|oren)|Abwickler|\bi\.\s?L\./g) || []).length;
  if (!herab && !aufl) return "";
  return herab > aufl ? "herabsetzung" : "liquidation";
}

export function dokumentArt(roh) {
  const t = glaetten(roh);
  if (/Aktueller Ausdruck|Chronologischer Ausdruck|Eintragungsnachricht|Eintragungsmitteilung|wurde am .{0,30}eingetragen/i.test(t) && !/\berschien(?:en)?\b|Verhandelt/.test(t)) return "eintragung";
  if (/[Zz]ur Eintragung in das (?:Handels|Genossenschafts)register|wird angemeldet|werden angemeldet|melde[nt]? (?:wir |ich )?(?:hiermit )?(?:zur Eintragung )?an\b/.test(t)) return "anmeldung";
  if (/Gesellschafterversammlung|Gesellschafterbeschluss|Hauptversammlung|Generalversammlung|beschlie(?:ß|ss)t|beschlossen|Beschluss/i.test(t)) return "beschluss";
  return "sonstiges";
}

const FIRMA = String.raw`([A-ZÀ-ÖØ-ÞĀ-ž0-9][\wÀ-ÖØ-öø-ÿĀ-ž&+.\-' ]{0,80}?\s${ZUSATZ})(?=\s*(?:i\.\s?L\.|in Liquidation|in Abwicklung)|[\s,;:"“”)]|\.(?:\s|$)|$)`;
function firmaLesen(t, d) {
  gesellschaftLesen(t, d);
  if (d.firma) return;
  let m;
  if ((m = t.match(new RegExp(String.raw`(?:Gesellschafterversammlung|Hauptversammlung|Generalversammlung|Gesellschafter(?:in)?|Aktionär(?:in)?|Mitglieder(?:versammlung)?)\s+der\s+[„"]?${FIRMA}`)))
    || (m = t.match(new RegExp(String.raw`(?:Handelsregistersache|Registersache|Betreff|Betr\.|Firma)\s*:?\s*[„"]?${FIRMA}`)))
    || (m = t.match(new RegExp(String.raw`(?:HRB|GnR)\s*\d+\s*[A-Z]{0,3}\s*[-–:,]?\s*[„"]?${FIRMA}`)))) {
    d.firma = m[1].replace(/^(?:die|der)\s+/i, "").replace(/\s+/g, " ").trim();
    return;
  }
  const k = firmaVorRegister(t);
  if (k) d.firma = k;
}

// Kopfzeile „Muster Bau GmbH HRB 12345 FF“ (Firma direkt vor der Registernummer): Wörter rückwärts einsammeln,
// bis ein Wort kommt, das nicht zur Firma gehört (Nummern, Daten, „UVZ-Nr.“, kleingeschriebene Wörter außer und/für/&).
export function firmaVorRegister(t) {
  for (const r of t.matchAll(/\b(?:HRB|HRA|GnR)\s*\d+/g)) {
    let vor = t.slice(Math.max(0, r.index - 160), r.index).replace(/[\s,;:–\-|]+$/, "").replace(/\s*(?:i\.\s?L\.|in Liquidation|in Abwicklung)$/, "");
    vor = vor.replace(/\s*(?:Amtsgericht|AG)\s+[A-ZÄÖÜ][^,]{1,30}$/, "").replace(/[\s,;:–\-|]+$/, "");
    const m = vor.match(new RegExp(`${ZUSATZ}$`));
    if (!m) continue;
    const woerter = vor.slice(0, m.index).trim().split(/\s+/);
    const firma = [m[0]];
    while (woerter.length && firma.length < 9) {
      const w = woerter[woerter.length - 1];
      const ok = /^[A-ZÀ-ÖØ-ÞĀ-ž0-9][\wÀ-ÖØ-öø-ÿĀ-ž&+.\-']*$/.test(w) && !/^\d+[./]|^(?:UVZ|UR|URNr|Nr\.?|Az\.?|Betreff|Betr\.|Firma|Registersache|Handelsregistersache|Seite|Urkunde)\b|^(?:Beschlu(?:ss|ß)|Gesellschafter(?:in|versammlung|beschluss)?|Niederschrift|Protokoll|Anmeldung|Sache|In|Zur|Die|Der|Das)$/i.test(w) && !/^\d+$/.test(w)
        || /^(?:und|für|&|\+|von|am|an|im|zum)$/.test(w);
      if (!ok) break;
      firma.unshift(woerter.pop());
    }
    while (firma.length > 1 && /^(?:und|für|&|\+|der|des|von|am|an|im|zur|zum|die)$/i.test(firma[0])) firma.shift();
    if (firma.length > 1) return firma.join(" ").replace(/\s+/g, " ").trim();
  }
  return "";
}

function sitzLesen(t, d) {
  if (d.sitz || !d.firma) return;
  const m = t.match(new RegExp(`${esc(d.firma)}(?:\\s*(?:i\\.\\s?L\\.|in Liquidation))?\\s*,?\\s*(?:mit (?:dem )?Sitz in|in)\\s+(${ORT})(?=[.,;]|\\s|$)`));
  if (m) d.sitz = m[1].trim().replace(/\.$/, "");
}

function gerichtLesen(t, d) {
  if (d.registergericht) return;
  const m = t.match(new RegExp(`(?:Handels|Genossenschafts)registers?\\s+(?:des|beim|bei dem)\\s+Amtsgerichts?\\s+(${ORT})(?=\\s*(?:unter|,|HRB|GnR|\\.|$))`))
    || t.match(new RegExp(`Amtsgericht\\s+(${ORT})\\s*,?\\s*(?:HRB|GnR)\\s*\\d`));
  if (m) d.registergericht = m[1].trim();
}

function beschlussdatumLesen(t, d) {
  if (d.beschlussdatum) return;
  const m = t.match(new RegExp(String.raw`(?:Gesellschafterversammlung|Hauptversammlung|Generalversammlung|Gesellschafterbeschluss|Beschluss|Beschlüsse)[^.]{0,60}?\s(?:vom|am)\s+(${DATUM}|${DATUM_LANG})`));
  if (m) d.beschlussdatum = datumIso(m[1]);
}

// Liquidatoren / Abwickler: Personen in Sätzen über die Bestellung
export function liquidatorenLesen(t, personen) {
  const liste = [];
  const saetze = t.split(/(?<!\b(?:geb|Dr|Prof|Nr|Abs|Str|bzw|vgl|ca|St|i\.W|u|i\.L))\.\s+(?=[A-ZÀ-ÖØ-ÞĀ-ž§0-9])/);
  const dazu = (p) => { if (p.nachname && !liste.some((x) => schluessel(x) === schluessel(p))) liste.push(p); };
  for (const s of saetze) {
    if (!/Liquidator|Abwickler/.test(s) || /abberufen|nicht mehr|beendet|Beendigung/.test(s)) continue;
    const imSatz = personenFinden(s);
    for (const m of s.matchAll(new RegExp(String.raw`(Herrn?|Frau)\s+(${NAME_G})(?=[\s,.]|$)`, "g"))) {
      const n = nameTeilen(m[2]);
      dazu(imSatz.find((x) => x.nachname === n.nachname) || personen.find((x) => x.nachname === n.nachname)
        || { anrede: m[1].startsWith("Herr") ? "Herr" : "Frau", ...n });
    }
    for (const p of [...imSatz, ...personen]) if (p.vorname && s.includes(`${p.vorname} ${p.nachname}`)) dazu(p);
  }
  // Anschrift (z. B. aus dem Beglaubigungsvermerk) für die Rechnung
  const anschrift = (p) => {
    const alle = [p.anschrift, ...personen.filter((x) => schluessel(x) === schluessel(p)).map((x) => x.anschrift)].filter(Boolean);
    return (alle.filter((a) => /\d{5}/.test(a)).sort((a, b) => b.length - a.length)[0] || "").replace(/,\s*[a-zäöü].*$/, "");
  };
  return liste.map((p) => ({ anrede: p.anrede || "", vorname: p.vorname || "", nachname: p.nachname || "", wohnort: p.wohnort || "", anschrift: anschrift(p) }));
}

// Kapitalherabsetzung: von … um … auf …
export function herabsetzungLesen(t, d) {
  const satz = t.match(new RegExp(String.raw`(?:Stamm|Grund)kapital[^.]{0,80}?von\s+${BET}[^.]{0,40}?\bum\s+${BET}[^.]{0,40}?\bauf\s+${BET}`))
    || t.match(new RegExp(String.raw`(?:Stamm|Grund)kapital[^.]{0,80}?von\s+${BET}[^.]{0,40}?\bauf\s+${BET}`))
    || t.match(new RegExp(String.raw`(?:Stamm|Grund)kapital[^.]{0,80}?\bum\s+${BET}[^.]{0,40}?\bauf\s+${BET}`));
  if (satz) {
    const vals = [];
    for (let i = 1; i < satz.length; i += 2) if (satz[i] !== undefined || satz[i + 1] !== undefined) vals.push(betrag(satz, i));
    const s = satz[0];
    if (/von\s/.test(s) && /\bum\s/.test(s) && vals.length === 3) [d.kapitalAlt, d.herabsetzung, d.kapitalNeu] = vals;
    else if (/von\s/.test(s) && vals.length === 2) { [d.kapitalAlt, d.kapitalNeu] = vals; d.herabsetzung = d.kapitalAlt - d.kapitalNeu; }
    else if (vals.length === 2) { [d.herabsetzung, d.kapitalNeu] = vals; d.kapitalAlt = d.herabsetzung + d.kapitalNeu; }
  }
  const z = t.match(/(?:zum Zwecke?|zwecks|Zweck der Herabsetzung ist)\s+(?:der\s+|des\s+)?([^.;]{4,140}?)(?=\s+(?:herabgesetzt|beschlossen|wird|werden)\b|[.;])/);
  if (z && !d.zweck) d.zweck = z[1].trim();
  if (/vereinfacht|§\s*58a\s*GmbHG|§\s*229\s*AktG|Ausgleich von Wertminderungen|Deckung sonstiger Verluste/.test(t)) d.vereinfacht = true;
}

export function leer() {
  return {
    anlass: "", form: "gmbh", firma: "", sitz: "", geschaeftsanschrift: "", registergericht: "", registerart: "HRB",
    registernummer: "", registerzusatz: "", uvz: "", urkundsdatum: "", beschlussdatum: "",
    liquidatoren: [], kapitalAlt: 0, herabsetzung: 0, kapitalNeu: 0, zweck: "", vereinfacht: false,
    namenNennen: false, unterzeichner: "", text: "", textEigen: false, veroeffentlicht: "", hinweise: [],
    wirksam: "", wirksamZum: false, termin: "", terminEigen: false,
  };
}

// UVZ-Nummer in allen üblichen Schreibweisen (auch Beglaubigungsvermerk der Anmeldung)
const JAHR = String.raw`(20\d\d)`;
const UVZ_MUSTER = [
  // UVZ-Nr. W 1234/2026, UVZ Nr.: 1234-2026 W, URNr. 1234/2026, Urkundenverzeichnis-Nr. 1234/2026
  new RegExp(String.raw`(?:UVZ|URNr|UR|Urkundenverzeichnis(?:nummer)?|Urkundenrolle(?:nnummer)?|Urk(?:unden)?\.?\s?-?R(?:olle)?)\.?\s*-?\s*(?:Nr\.?|Nummer)?\s*:?\s*(?:[A-Z]{1,2}\s*)?(\d{1,5})\s*(?:\/|-|für|fuer)\s*${JAHR}`),
  // Nr. 1234/2026 der Urkundenrolle / des Urkundenverzeichnisses
  new RegExp(String.raw`(?:Nr\.|Nummer)\s*(?:[A-Z]{1,2}\s*)?(\d{1,5})\s*(?:\/|-)\s*${JAHR}\s+(?:der Urkundenrolle|des Urkundenverzeichnisses|UVZ)`),
  // Nummer 1234 der Urkundenrolle für 2026
  new RegExp(String.raw`(?:Nr\.|Nummer)\s*(\d{1,5})\s+(?:der Urkundenrolle|des Urkundenverzeichnisses)\s+(?:für|fuer|des Jahres|Jahrgang)\s*${JAHR}`),
];
export function uvzFinden(t) {
  for (const re of UVZ_MUSTER) {
    const m = t.match(re);
    if (m) return `${m[1]}/${m[2]}`;
  }
  return "";
}
// Dateiname wie „W 2048-2026.pdf“ oder „UVZ 2048_2026 Anmeldung.pdf“
export function uvzAusDateiname(name) {
  const m = String(name || "").match(/(?:^|[^A-Za-z0-9])(?:UVZ|UR|[A-Z])\s?-?\s?(\d{1,5})\s?[-_\/]\s?(20\d\d)(?!\d)/);
  return m ? `${m[1]}/${m[2]}` : "";
}

// Geschäftsanschrift: ausdrücklich genannt oder direkt hinter der Firma
const STR = String.raw`[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž.\-' ]{1,40}?\s\d+\s?[a-zA-Z]?(?:\s?[-\/]\s?\d+\s?[a-zA-Z]?)?`;
const PLZORT = String.raw`\d{5}\s+[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž.\-\/]*(?:\s?\([^)]{1,20}\)|\s(?:an der|am|im|in|bei|ob der)\s[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž.\-]*)?`;
const ADRESSE = String.raw`(${STR}\s*,?\s*(?:in\s+)?${PLZORT}|${PLZORT}\s*,\s*${STR}(?=[\s.,;)]|$))`;
export function anschriftFinden(t, firma) {
  const label = new RegExp(String.raw`(?:inländische\s+)?(?:Geschäftsanschrift|Geschäftsadresse|Anschrift der Gesellschaft|Geschäftsräume(?: der Gesellschaft)? befinden sich|Sitz der Verwaltung)[^.;]{0,60}?:?\s*(?:in\s+(?:der\s+)?)?${ADRESSE}`);
  let m = t.match(label);
  if (m) return m[1].trim().replace(/\.$/, "");
  if (firma) {
    const i = t.indexOf(firma);
    if (i >= 0) {
      const nach = t.slice(i + firma.length, i + firma.length + 220);
      m = nach.match(new RegExp(String.raw`^[^.;]{0,120}?${ADRESSE}`));
      if (m && !/(?:Notar|Rechtsanwalt|wohnhaft|geboren)/i.test(nach.slice(0, m.index + m[0].length - m[1].length))) return m[1].trim().replace(/\.$/, "");
    }
  }
  return "";
}

// Alle Dokumente zusammen auswerten
export function auslesen(dokumente) {
  const d = leer();
  const reihe = ["beschluss", "anmeldung", "eintragung", "sonstiges"];
  const sortiert = [...dokumente].sort((a, b) => reihe.indexOf(a.art) - reihe.indexOf(b.art));
  let personen = [];
  const vermerk = [];   // Personen mit Anschrift aus der Anmeldung (Beglaubigungsvermerk)
  const alle = [];
  for (const dok of sortiert) {
    const t = glaetten(dok.text);
    alle.push(t);
    const neu = { ...leer() };
    firmaLesen(t, neu);
    sitzLesen(t, neu);
    if (!d.firma && neu.firma) { d.firma = neu.firma; d.form = neu.form; }
    if (!d.sitz && neu.sitz) d.sitz = neu.sitz;
    anschriftLesen(t, neu);
    if (neu.geschaeftsanschrift && neu.geschaeftsanschrift.length > 120) neu.geschaeftsanschrift = "";
    if (!neu.geschaeftsanschrift) neu.geschaeftsanschrift = anschriftFinden(t, d.firma || neu.firma);
    if (neu.geschaeftsanschrift && !d.geschaeftsanschrift) d.geschaeftsanschrift = neu.geschaeftsanschrift;
    registerLesen(t, d);
    gerichtLesen(t, d);
    if (dok.art === "beschluss") uvzLesen(t, d);
    if (!d.uvz) d.uvz = uvzFinden(t);
    beschlussdatumLesen(t, d);
    for (const p of personenFinden(t)) if (!personen.some((x) => schluessel(x) === schluessel(p))) personen.push(p);
    if (dok.art === "anmeldung") for (const p of personenFinden(t)) if (/\d{5}/.test(p.anschrift || "")) vermerk.push(p);
  }
  const gesamt = alle.join(" ");
  if (!d.uvz) for (const dok of sortiert) if ((d.uvz = uvzAusDateiname(dok.name))) break;
  if (!d.geschaeftsanschrift) d.geschaeftsanschrift = anschriftFinden(gesamt, d.firma);
  if (!d.sitz) sitzLesen(gesamt, d);
  d.anlass = anlassErkennen(gesamt) || "liquidation";
  const f = formErkennen(d.firma, gesamt);
  d.form = FORMEN[f] ? f : "gmbh";
  if (/UG\s*\(haftungsbeschränkt\)/.test(d.firma)) d.form = "ug";
  if (!d.beschlussdatum) d.beschlussdatum = d.urkundsdatum;
  wirksamkeitLesen(gesamt, d);
  if (d.anlass === "liquidation") {
    d.liquidatoren = liquidatorenLesen(gesamt, personen);
    for (const l of d.liquidatoren) {
      const v = vermerk.find((x) => schluessel(x) === schluessel(l));
      if (v) l.anschrift = v.anschrift.replace(/,\s*[a-zäöü].*$/, "");
    }
  }
  else herabsetzungLesen(gesamt, d);
  if (d.registerart === "HRB" && d.form === "eg") d.registerart = "GnR";
  pruefen(d);
  return d;
}

// Hinweise je nach Fall (Rechtslage Stand 12/2026)
export function pruefen(d) {
  const h = [];
  if (d.anlass === "liquidation") {
    if (!d.liquidatoren.length) h.push("Keine Liquidatoren erkannt. Bitte von Hand eintragen (oft die bisherigen Geschäftsführer, § 66 Abs. 1 GmbHG).");
    if (d.form === "eg") h.push("Genossenschaft: Der Aufruf geht in die Blätter, die die Satzung für Bekanntmachungen bestimmt (§ 82 Abs. 2 GenG) – das muss nicht der Bundesanzeiger sein.");
  } else {
    if (d.vereinfacht) h.push("Die Urkunde spricht von einer vereinfachten Kapitalherabsetzung (Ausgleich von Wertminderungen/Verlusten, § 58a GmbHG bzw. § 229 AktG). Dafür ist KEIN Gläubigeraufruf im Bundesanzeiger nötig – bitte prüfen.");
    if (d.form === "ag") h.push("Aktiengesellschaft: Bei der ordentlichen Kapitalherabsetzung weist das Registergericht in der Bekanntmachung der Eintragung auf das Recht auf Sicherheitsleistung hin (§ 225 Abs. 1 Satz 2 AktG). Eine eigene Veröffentlichung im Bundesanzeiger ist dafür nicht vorgeschrieben.");
    if (d.form === "eg") h.push("Genossenschaft: Kapitalherabsetzung im Sinne des § 58 GmbHG gibt es nicht; bitte den Fall prüfen.");
    if (d.kapitalAlt && d.kapitalNeu && Math.abs(d.kapitalAlt - d.herabsetzung - d.kapitalNeu) > 0.004) h.push("Die Beträge passen nicht zusammen (bisher − Herabsetzung ≠ neu). Bitte prüfen.");
    if (d.form === "gmbh" && d.kapitalNeu && d.kapitalNeu < 25000) h.push("Das neue Stammkapital liegt unter 25.000 EUR (§ 58 Abs. 2 GmbHG i. V. m. § 5 Abs. 1 GmbHG) – nur zulässig, wenn zugleich erhöht wird oder in eine UG gewechselt wird. Bitte prüfen.");
  }
  d.hinweise = h;
  return d;
}

export function firmaAnzeige(d) {
  if (d.anlass !== "liquidation" || !d.firma || /i\.\s?L\.|in Liquidation|in Abwicklung/.test(d.firma)) return d.firma;
  return `${d.firma} in ${d.form === "ag" ? "Abwicklung" : "Liquidation"}`;
}

export function unterzeichnerVorschlag(d) {
  if (d.anlass === "herabsetzung") return FORMEN[d.form].vertreter === "Vorstand" ? "Der Vorstand" : "Die Geschäftsführung";
  const ag = d.form === "ag";
  const n = d.liquidatoren.filter((p) => p.nachname);
  const alleFrauen = n.length && n.every((p) => p.anrede === "Frau");
  let titel;
  if (n.length > 1) titel = ag ? "Die Abwickler" : "Die Liquidatoren";
  else if (alleFrauen) titel = ag ? "Die Abwicklerin" : "Die Liquidatorin";
  else titel = ag ? "Der Abwickler" : "Der Liquidator";
  if (!d.namenNennen || !n.length) return titel;
  return `${titel}\n${n.map((p) => `${p.vorname} ${p.nachname}`.trim()).join(", ")}`;
}

export function textVorschlag(d) {
  const firma = firmaAnzeige(d) || "[Firma]";
  if (d.anlass === "liquidation") {
    if (d.form === "ag") return "Die Gesellschaft ist aufgelöst. Die Gläubiger der Gesellschaft werden aufgefordert, ihre Ansprüche bei der Gesellschaft anzumelden.";
    if (d.form === "eg") return "Die Genossenschaft ist aufgelöst. Die Gläubiger der Genossenschaft werden aufgefordert, sich bei ihr zu melden.";
    return "Die Gesellschaft ist aufgelöst. Die Gläubiger der Gesellschaft werden aufgefordert, sich bei ihr zu melden.";
  }
  const F = FORMEN[d.form];
  const datum = datumText(d.beschlussdatum) || "[Datum]";
  const z = d.zweck ? ` zum Zwecke ${/^(?:der|des|zur|zum)\s/.test(d.zweck) ? "" : "der "}${d.zweck}` : "";
  return `Die ${F.organ} der ${firma} hat am ${datum} beschlossen, das ${F.kapital || "Kapital"} der Gesellschaft von ${zahlText(d.kapitalAlt)} EUR um ${zahlText(d.herabsetzung)} EUR auf ${zahlText(d.kapitalNeu)} EUR${z} herabzusetzen. Die Gläubiger der Gesellschaft werden aufgefordert, sich bei der Gesellschaft zu melden.`;
}

// Sperrjahr: frühester Tag nach Ablauf eines Jahres seit der Veröffentlichung (§§ 187 Abs. 1, 188 Abs. 2 BGB)
export function sperrjahrEnde(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const dt = new Date(Date.UTC(+m[1] + 1, +m[2] - 1, +m[3] + 1));
  return dt.toISOString().slice(0, 10);
}

// Wirksamkeit („aufgelöst mit Wirkung zum 31.12.2026“, „mit Ablauf des …“, „mit Wirkung ab/vom …“)
export function wirksamkeitLesen(t, d) {
  const m = t.match(new RegExp(String.raw`(?:mit Wirkung|wirksam)\s+(zum|ab|vom|mit Ablauf des|zum Ablauf des)\s+(${DATUM}|${DATUM_LANG})`))
    || t.match(new RegExp(String.raw`(mit Ablauf des)\s+(${DATUM}|${DATUM_LANG})`));
  if (!m) return;
  d.wirksam = datumIso(m[2]);
  d.wirksamZum = /zum|Ablauf/.test(m[1]);
}

// Erscheinungstag: Montag bis Freitag ohne bundeseinheitliche Feiertage (Neujahr, Karfreitag, Ostermontag,
// 1. Mai, Himmelfahrt, Pfingstmontag, 3. Oktober, 25./26. Dezember)
function ostern(j) {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(j, monat - 1, tag);
}
export function erscheinungstag(dt) {
  const tag = 86400000;
  for (let n = 0; n < 15; n++) {
    const x = new Date(dt.getTime() + n * tag);
    const j = x.getUTCFullYear(), md = `${x.getUTCMonth() + 1}-${x.getUTCDate()}`, o = ostern(j);
    const feiertag = ["1-1", "5-1", "10-3", "12-25", "12-26"].includes(md) || [-2, 1, 39, 50].some((v) => x.getTime() === o + v * tag);
    if (x.getUTCDay() !== 0 && x.getUTCDay() !== 6 && !feiertag) return x;
  }
  return dt;
}
// Vorschlag für den Veröffentlichungstermin: frühestens mit Wirksamwerden; liegt das in der Vergangenheit → "" (übliche Bearbeitungszeit)
export function terminVorschlag(d, heute = new Date()) {
  const m = String(d.wirksam || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  let dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + (d.wirksamZum ? 1 : 0)));
  const morgen = Date.UTC(heute.getFullYear(), heute.getMonth(), heute.getDate() + 1);
  if (dt.getTime() <= morgen) return "";
  return erscheinungstag(dt).toISOString().slice(0, 10);
}
