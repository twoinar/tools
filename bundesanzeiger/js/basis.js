// Grundbausteine aus „Transparenzregister nach Gründung“ (transparenzregister/js/auslesen.js, Stand 2.0) übernommen:
// Firma, Sitz, Register, Geschäftsanschrift, Personen. Kopie statt Import, weil jedes Tool als eigener Ordner
// (auch nach „Tools intern“) kopiert wird.

const MONATE = {
  januar: 1, februar: 2, märz: 3, maerz: 3, april: 4, mai: 5, juni: 6, juli: 7,
  august: 8, september: 9, oktober: 10, november: 11, dezember: 12,
};
export const DATUM = String.raw`\d{1,2}\.\s?\d{1,2}\.\s?\d{4}`;
export const DATUM_LANG = String.raw`\d{1,2}\.\s*[A-Za-zäÄ]+\s+\d{4}`;
// Ort, auch "Frankfurt (Oder)", "Fürstenwalde/Spree", "Berlin-Mitte"
export const ORT = String.raw`[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž.\-\/]*(?:\s[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž.\-\/]*)*?(?:\s?\([^)]{1,20}\))?`;
export const NAME = String.raw`(?:(?:Dr\.|Prof\.)\s*)*[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž\-]+(?:\s+(?:von\s+|van\s+|de\s+)?[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž\-]+){0,4}?`;
const BETRAG = String.raw`(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)\s*(?:EUR\b|€|Euro\b)`;
// gierige Fassung für Namen ohne nachfolgendes Geburtsdatum ("Herr Max Muster übernimmt …")
export const NAME_G = NAME.replace("{0,4}?", "{0,4}");
const RECHTSFORM = String.raw`(?:GmbH\s*&\s*Co\.\s*KG|gGmbH|GmbH|UG\s*\(haftungsbeschränkt\)|AG|SE|KG|OHG|eGbR|GbR|eG|e\.\s?V\.|Stiftung|Ltd\.?|B\.V\.|S\.A\.|sp\.\s?z\s?o\.o\.)`;

// Rechtsformen: Schlüssel → Bezeichnung (wie im Register), Erkennung am Namensende bzw. im Text,
// Registerart, Art der Beteiligung (Spaltenkopf im Tool)
export const FORMEN = {
  gmbhcokg: { name: "Kommanditgesellschaft (GmbH & Co. KG)", ende: /(?:GmbH|UG\s*\(haftungsbeschränkt\)|AG|SE)\s*&\s*Co\.?\s*KG$/, register: "HRA", einheit: "Kommanditeinlage €" },
  kgaa: { name: "Kommanditgesellschaft auf Aktien", ende: /\bKGaA$|Kommanditgesellschaft auf Aktien$/, text: /Kommanditgesellschaft auf Aktien/, register: "HRB", einheit: "Aktien (Stück)" },
  ug: { name: "Unternehmergesellschaft (haftungsbeschränkt)", ende: /UG\s*\(haftungsbeschränkt\)$/, register: "HRB", einheit: "Nennbetrag €" },
  gmbh: { name: "Gesellschaft mit beschränkter Haftung", ende: /\bg?GmbH$|Gesellschaft mit beschränkter Haftung$/, text: /Gesellschaft mit beschränkter Haftung|Stammkapital/, register: "HRB", einheit: "Nennbetrag €" },
  se: { name: "Europäische Aktiengesellschaft (SE)", ende: /\bSE$/, register: "HRB", einheit: "Aktien (Stück)" },
  ag: { name: "Aktiengesellschaft", ende: /\bAG$|Aktiengesellschaft$/, text: /Aktiengesellschaft|Grundkapital/, register: "HRB", einheit: "Aktien (Stück)" },
  eg: { name: "eingetragene Genossenschaft", ende: /\beG$|eingetragene Genossenschaft$/, text: /Genossenschaft/, register: "GnR", einheit: "Stimmen" },
  egbr: { name: "eingetragene Gesellschaft bürgerlichen Rechts", ende: /\be?GbR$|Gesellschaft bürgerlichen Rechts$/, text: /Gesellschaft bürgerlichen Rechts|Gesellschaftsregister/, register: "GsR", einheit: "Anteil" },
  ohg: { name: "Offene Handelsgesellschaft", ende: /\bo?OHG$|\boHG$|offene Handelsgesellschaft$/i, text: /offenen? Handelsgesellschaft/i, register: "HRA", einheit: "Anteil" },
  kg: { name: "Kommanditgesellschaft", ende: /\bKG$|Kommanditgesellschaft$/, text: /Kommanditgesellschaft|Kommanditist/, register: "HRA", einheit: "Kommanditeinlage €" },
  partg: { name: "Partnerschaftsgesellschaft", ende: /\bPartG(?:\s*mbB)?$|Partner(?:schaft(?:sgesellschaft)?)?(?:\s*mbB)?$/, text: /Partnerschaftsregister|Partnerschaftsgesellschaft/, register: "PR", einheit: "Anteil" },
  ev: { name: "eingetragener Verein", ende: /\be\.\s?V\.?$/, text: /Vereinsregister/, register: "VR", einheit: "Stimmen" },
};
// Reihenfolge der Erkennung im Fließtext (wenn der Name keine Rechtsform trägt)
const FORM_TEXT = ["kgaa", "egbr", "partg", "ohg", "kg", "eg", "ag", "gmbh", "ev"];
export function formErkennen(firma, t = "") {
  const f = (firma || "").trim().replace(/[,;:]+$/, "").replace(/(?<!e\.\s?V)\.$/, "");
  for (const [k, v] of Object.entries(FORMEN)) if (v.ende.test(f)) return k;
  for (const k of FORM_TEXT) if (FORMEN[k].text?.test(t)) return k;
  return "gmbh";
}
// Namenszusätze aller Rechtsformen (längere zuerst)
export const ZUSATZ = String.raw`(?:(?:GmbH|UG\s*\(haftungsbeschränkt\)|AG|SE)\s*&\s*Co\.?\s*KG(?:aA)?|KGaA|gGmbH|GmbH|UG\s*\(haftungsbeschränkt\)|Gesellschaft mit beschränkter Haftung|AG|SE|eGbR|GbR|OHG|oHG|KG|PartG(?:\s*mbB)?|Partnerschaft(?:sgesellschaft)?(?:\s*mbB)?|eG|e\.\s?V\.)`;

// Registergerichte mit dem Kürzel hinter der Registernummer (z. B. "HRB 12345 FF")
export const REGISTERGERICHTE = { CB: "Cottbus", FF: "Frankfurt (Oder)", NP: "Neuruppin", P: "Potsdam", B: "Charlottenburg (Berlin)" };

// Staatsangehörigkeit (Adjektiv) -> Staat, wie das Register ihn als Auswahl führt
const STAATEN = {
  deutsch: "Deutschland", polnisch: "Polen", österreichisch: "Österreich", schweizerisch: "Schweiz",
  niederländisch: "Niederlande", französisch: "Frankreich", italienisch: "Italien", spanisch: "Spanien",
  dänisch: "Dänemark", tschechisch: "Tschechien", türkisch: "Türkei", ukrainisch: "Ukraine",
  russisch: "Russische Föderation", britisch: "Vereinigtes Königreich", amerikanisch: "Vereinigte Staaten",
  "us-amerikanisch": "Vereinigte Staaten", belgisch: "Belgien", luxemburgisch: "Luxemburg",
  schwedisch: "Schweden", rumänisch: "Rumänien", bulgarisch: "Bulgarien", ungarisch: "Ungarn",
  griechisch: "Griechenland", portugiesisch: "Portugal", kroatisch: "Kroatien", litauisch: "Litauen",
  vietnamesisch: "Vietnam", chinesisch: "China", syrisch: "Syrien", indisch: "Indien",
};
const LAENDER = ["Republik Polen", "Rzeczpospolita Polska", "Polska", "Polen", "Österreich", "Schweiz", "Niederlande", "Frankreich", "Italien", "Spanien", "Dänemark",
  "Tschechien", "Türkei", "Ukraine", "Belgien", "Luxemburg", "Schweden", "Vereinigtes Königreich", "USA",
  "Vereinigte Staaten", "Ungarn", "Rumänien", "Bulgarien", "Griechenland", "Portugal", "Kroatien", "Litauen"];

export function glaetten(text) {
  return text
    .replace(/\r/g, "")
    .replace(/_x000b_|\v/g, "\n")
    .replace(/([\wäöüß])-\n([a-zäöüß])/g, "$1$2")
    .replace(/[ \t]*\n[ \t]*/g, " ")
    .replace(/[–—‐‑]/g, "-")
    // polnische PLZ zusammenziehen: "66 - 400 Gorzów" -> "66-400 Gorzów"
    .replace(/\b(\d{2}) ?- ?(\d{3})(?= [A-ZÀ-ÖØ-ÞĀ-ž])/g, "$1-$2")
    .replace(/ /g, " ")
    .replace(/\s{2,}/g, " ");
}

export function datumIso(s) {
  if (!s) return "";
  s = s.trim();
  let m = s.match(/^(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})\.\s*([A-Za-zäÄ]+)\s+(\d{4})$/);
  if (m && MONATE[m[2].toLowerCase()]) {
    return `${m[3]}-${String(MONATE[m[2].toLowerCase()]).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  return "";
}

export function euro(s) {
  return Number(String(s).replace(/\./g, "").replace(",", "."));
}

export function nameTeilen(name) {
  const teile = name.replace(/\s+/g, " ").trim().split(" ");
  const titel = [];
  while (teile.length > 1 && /^(?:Dr|Prof|Dipl|Ing|Mag)\./.test(teile[0])) titel.push(teile.shift());
  if (teile.length < 2) return { titel: titel.join(" "), vorname: "", nachname: teile.join(" ") };
  // "von", "van", "de" gehören zum Nachnamen
  let i = teile.length - 1;
  while (i > 1 && /^(?:von|van|de|zu)$/.test(teile[i - 1])) i--;
  return { titel: titel.join(" "), vorname: teile.slice(0, i).join(" "), nachname: teile.slice(i).join(" ") };
}

export function schluessel(p) {
  return `${p.vorname} ${p.nachname}`.toLowerCase().replace(/\s+/g, " ").trim();
}

// Welche Art von Dokument ist das?
export function dokumentArt(roh) {
  const t = glaetten(roh);
  const beurkundet = /\berschien(?:en)?\b|Verhandelt|Musterprotokoll/i.test(t);
  // Eintragungsnachricht / Registerausdruck erwähnen auch den "Gesellschaftsvertrag" → zuerst prüfen
  if (!beurkundet && /Eintragungsnachricht|Eintragungsmitteilung|Aktueller Ausdruck|Chronologischer Ausdruck|wurde am .{0,30}eingetragen/i.test(t)) return "eintragung";
  if (!beurkundet && /[Zz]ur Eintragung in das (?:Handels|Gesellschafts|Genossenschafts|Partnerschafts|Vereins)register|melden? .{0,80}an|wird angemeldet|werden angemeldet/.test(t) && /Registergericht|Amtsgericht|[A-Za-zä]+register\b/.test(t)) return "anmeldung";
  if (/Musterprotokoll|errichten (?:hiermit )?(?:nach § 2 Abs\. 1a GmbHG )?eine (?:Gesellschaft|Aktiengesellschaft|Kommanditgesellschaft|offene Handelsgesellschaft|Genossenschaft|Partnerschaft)|Satzung fest|Gesellschaftsvertrag|Gründung einer Gesellschaft/i.test(t)) return "gruendung";
  if (/zur Eintragung in das Handelsregister|melden? .{0,80}an|Neueintragung|Ersteintragung/.test(t) && /Registergericht|Amtsgericht/.test(t)) return "anmeldung";
  if (/Eintragungsnachricht|Eintragungsmitteilung|wurde .{0,40}eingetragen|Handelsregister B des Amtsgerichts|Aktueller Ausdruck|Chronologischer Ausdruck/i.test(t)) return "eintragung";
  return "sonstiges";
}

function anschriftTeilen(s) {
  const a = { anschrift: (s || "").replace(/[,\s]+$/, "").trim(), wohnort: "", plz: "", land: "" };
  if (!a.anschrift) return a;
  let m = a.anschrift.match(/(\d{5})\s+(.+?)(?:,\s*([^,]+))?$/);
  if (m && /^\d{5}$/.test(m[1])) {
    a.plz = m[1];
    a.wohnort = m[2].trim();
    a.land = m[3] && LAENDER.includes(m[3].trim()) ? m[3].trim() : "Deutschland";
    return a;
  }
  // polnische Postleitzahl "66-400 Gorzów Wielkopolski" (auch "PL-66-400", "PL 66-400")
  m = a.anschrift.match(/(?:PL[-\s]?)?(\d{2}-\d{3})\s+([^,]+?)\s*(?:,|$)/);
  if (m) {
    a.plz = m[1];
    a.wohnort = m[2].replace(/\s*\((?:Republik\s+)?Pol(?:en|ska)\)\s*$/, "").trim();
    a.land = "Polen";
    return a;
  }
  const land = LAENDER.find((l) => new RegExp(`(?:^|,\\s*)${l}$`).test(a.anschrift));
  if (land) {
    a.land = /Pol/.test(land) ? "Polen" : land === "USA" ? "Vereinigte Staaten" : land;
    const teile = a.anschrift.split(/,\s*/);
    const ortTeil = teile.length >= 2 ? teile[teile.length - 2] : "";
    a.wohnort = ortTeil.replace(/^[\dA-Z]{2,3}[-\s]?\d{3,4}\s+/, "").trim();
    return a;
  }
  // nur ein Ort ("wohnhaft in Berlin")
  if (!/\d/.test(a.anschrift) && !a.anschrift.includes(",")) {
    a.wohnort = a.anschrift;
    a.land = "Deutschland";
  }
  return a;
}

function staatsangehoerigkeit(text) {
  const m = text.match(/\b([a-zäöü][a-zäöü\-]*?)e[rn]?\s+Staatsangehörig(?:e[rn]?|keit)\b/i)
    || text.match(/Staatsangehörigkeit:?\s+([a-zäöü\-]+)/i)
    // nur aus dem Ausweis ablesbar: "polnischen Personalausweis", "ukrainischen Reisepass"
    || text.match(/\b([a-zäöü][a-zäöü\-]*?)e[nrms]?\s+(?:Personalausweis|Reisepass|Pass|Identitätskarte|Ausweis)/i);
  if (!m) return "";
  const adj = m[1].toLowerCase().replace(/e$/, "");
  return STAATEN[adj] || STAATEN[`${adj}`] || "";
}

// Personen über das Geburtsdatum finden (robust gegen Beruf, Titel, fehlendes Herr/Frau, Geburtsort)
const GEB = new RegExp(
  String.raw`(?:geb(?:\.|oren|orene?)?(?:\s+am)?|\*)\s*(${DATUM}|${DATUM_LANG})`,
  "g",
);
// Wörter, die nicht zum Namen gehören (Berufe, Füllwörter)
const KEIN_NAME = /^(?:Kaufmann|Kauffrau|Rentner(?:in)?|Pensionär(?:in)?|Angestellte[rn]?|Geschäftsführer(?:in)?|Unternehmer(?:in)?|Ingenieur(?:in)?|Rechtsanwalt|Rechtsanwältin|Steuerberater(?:in)?|Arzt|Ärztin|Beamte[rn]?|Beamtin|Selbständige[rn]?|Selbstständige[rn]?|Hausfrau|Hausmann|Student(?:in)?|Landwirt(?:in)?|Handwerker(?:in)?|Diplom[\w\-]*|Dipl\.[\w\-.]*|Verkäufer(?:in)?|Informatiker(?:in)?|Lehrer(?:in)?|Notar(?:in)?|Bankkaufmann|Bankkauffrau|Industriekaufmann|Industriekauffrau|Polizeibeamte[rn]?|Soldat(?:in)?|Berater(?:in)?|Makler(?:in)?|Architekt(?:in)?|Ehefrau|Ehemann|Witwe[rn]?|Erschienene[rn]?|Beteiligte[rn]?)$/;

const TITEL = /^(?:Dr\.|Prof\.|Dipl\.(?:-[\wäöü]+\.?)*|Ing\.|Mag\.|M\.A\.|B\.A\.)$/;

function nameAusVorlauf(vorlauf) {
  // Geburtsname "geb. Muster" / "geborene Muster" am Ende abtrennen
  let geburtsname = "";
  let v = vorlauf.replace(/[,\s]+$/, "");
  let m = v.match(/,?\s*geb(?:\.|orene?)\s+([A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž\-]+)$/);
  if (m) { geburtsname = m[1]; v = v.slice(0, m.index).replace(/[,\s]+$/, ""); }
  // nur den Teil nach der letzten Aufzählungsmarke / dem letzten Satzende nehmen
  const teile = v.split(/(?<=^|[\s:;(])(?:\d{1,2}[.)]|[a-z]\)|-|•)\s+|[;:]\s*|(?<=[a-zäöüß]{4})\.\s+|\b(?:und|sowie|erschien(?:en)?|erschienen heute)\s+/);
  let rest = teile[teile.length - 1] || "";
  // "Herr/Frau" bevorzugen
  const hf = rest.match(/(Herrn?|Frau)\s+(.*)$/);
  let anrede = "";
  if (hf) { anrede = hf[1].startsWith("Herr") ? "Herr" : "Frau"; rest = hf[2]; }
  // Kommateile: erster Teil mit mindestens zwei Namenswörtern und ohne Beruf
  for (const stueck of rest.split(/\s*,\s*/)) {
    const woerter = stueck.trim().split(/\s+/).filter(Boolean);
    const namensWoerter = woerter.filter((w) => /^[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž\-]*\.?$/.test(w) || TITEL.test(w) || /^(?:von|van|de|zu|med\.|rer\.|nat\.|jur\.)$/.test(w));
    if (namensWoerter.length !== woerter.length) continue;
    const echte = woerter.filter((w) => !TITEL.test(w) && !/^(?:med|rer|nat|jur)\.$/.test(w) && !/^(?:von|van|de|zu)$/.test(w));
    if (echte.length < 2 || echte.some((w) => KEIN_NAME.test(w))) continue;
    return { anrede, name: woerter.join(" ").replace(/\b(?:med|rer|nat|jur)\.\s*/g, ""), geburtsname };
  }
  return null;
}

function nachlaufLesen(nachlauf) {
  // Geburtsort "in Berlin" überspringen, dann "wohnhaft …" bis zum nächsten Merkmal
  const m = nachlauf.match(/^\s*(?:in\s+[^,]{2,40}?)?\s*,?\s*(?:wohnhaft|wh\.|wohnend|(?:Wohn)?[Aa]nschrift|Wohnsitz|Wohnort):?(?:\s+in)?\s+([^;]{2,140}?)(?=\s*(?:,\s*(?:deutsche|[a-zäöü\-]+e[rn]?\s+Staatsangehörig|Staatsangehörigkeit|ausgewiesen|dem Notar|von Person|persönlich|hier handelnd|handelnd|nach Angabe|geschäftsansässig)|\s+(?:ausgewiesen|dem Notar|von Person|persönlich|nach Angabe|deutsche[rn]?\s+Staatsangehörig)|[;]\s|(?:(?<=[a-zäöüß]{4})|(?<=\)))\.\s+[A-ZÀ-ÖØ-ÞĀ-ž]|,?\s*\d+\.\s|,?\s*(?<![\wäöüß(])[a-z]\)\s|,\s*mit\s+(?:einer|einem)\s|$|,\s*(?:Herrn?|Frau)\s|,?\s*(?:sowie|und)\s+(?:Herrn?|Frau)\s|\s+-\s|,\s*bestellt|\s+bestellt|\s+übernimmt|\s+als\s))/);
  if (m) return m[1];
  // ohne "wohnhaft": "…, Lindenallee 7, 15230 Frankfurt (Oder), ausgewiesen …"
  const o = nachlauf.match(/^\s*(?:in\s+[^,]{2,40}?)?\s*,?\s*((?:[^,;]{2,60},\s*)?(?:\d{5}|(?:PL[-\s]?)?\d{2}-\d{3})\s+[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž.\-\/]*(?:\s?\([^)]{1,20}\))?(?:\s[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž.\-\/]*)?)/);
  return o ? o[1] : "";
}

export function personenFinden(t) {
  const liste = [];
  let grenze = 0;
  for (const g of t.matchAll(GEB)) {
    const anfang = Math.max(grenze, g.index - 220);
    const vorlauf = t.slice(anfang, g.index);
    grenze = g.index + g[0].length;
    const n = nameAusVorlauf(vorlauf);
    if (!n) continue;
    const nachlauf = t.slice(grenze, grenze + 260);
    let roh = nachlaufLesen(nachlauf);
    // "wohnhaft ebenda / daselbst / ebendort" = Anschrift der zuvor genannten Person
    if (/^(?:ebenda|ebendort|daselbst|dto\.?|ebenso)\b/i.test(roh.trim()) && liste.length) roh = liste[liste.length - 1].anschrift || liste[liste.length - 1].wohnort;
    const a = anschriftTeilen(roh);
    const p = {
      anrede: n.anrede, ...nameTeilen(n.name), geburtsname: n.geburtsname, geburtsdatum: datumIso(g[1]),
      wohnort: a.wohnort, plz: a.plz, anschrift: a.anschrift, wohnsitzland: a.land,
      staatsangehoerigkeit: staatsangehoerigkeit(nachlauf.split(/\b(?:Herrn?|Frau)\s|\s\d{1,2}\.\s/)[0]),
      stelle: g.index,
    };
    const alt = liste.find((x) => schluessel(x) === schluessel(p));
    if (alt) {
      for (const k of ["geburtsname", "wohnort", "plz", "anschrift", "wohnsitzland", "staatsangehoerigkeit", "titel", "anrede"]) {
        if (!alt[k] || (k === "anschrift" && p[k].length > alt[k].length)) alt[k] = p[k] || alt[k];
      }
    } else liste.push(p);
  }
  return liste;
}

function firmaBereinigen(s) {
  return s.replace(/^(?:die|der|unter der Firma|Firma|lautet:?)\s+/i, "").replace(/(?<!e\.\s?V)[.,;:]+$/, "").replace(/\s+/g, " ").trim();
}

export function gesellschaftLesen(t, d) {
  let m;
  const FIRMA = String.raw`([A-ZÀ-ÖØ-ÞĀ-ž0-9][\wÀ-ÖØ-öø-ÿĀ-ž&+.\-' ]{0,80}?\s${ZUSATZ})(?=[\s,;:"“”)]|\.(?:\s|$)|$)`;
  if ((m = t.match(new RegExp(`Die Firma der Gesellschaft lautet:?\\s*[„"]?${FIRMA}`)))
    || (m = t.match(new RegExp(`(?:Der Name|Die Firma) der (?:Gesellschaft|Genossenschaft|Partnerschaft) lautet:?\\s*[„"]?${FIRMA}`)))
    || (m = t.match(new RegExp(`(?:[Uu]nter der Firma|führt den Namen|unter dem Namen|Name:)\\s*[„"]?${FIRMA}`)))
    || (m = t.match(new RegExp(`(?:Neueintragung|Ersteintragung|Betreff:?)\\s*:?\\s*${FIRMA}`)))
    || (m = t.match(new RegExp(`(?:die|der) (?:Gesellschaft|Genossenschaft|Partnerschaft|Verein)\\s+[„"]?${FIRMA}\\s*,?\\s*mit (?:dem )?Sitz`)))) {
    d.firma = firmaBereinigen(m[1]);
  }
  if ((m = t.match(new RegExp(`(?:Sitz der (?:Gesellschaft|Genossenschaft|Partnerschaft) ist|Die (?:Gesellschaft|Genossenschaft|Partnerschaft) hat ihren Sitz in)\\s*(${ORT})(?=[.,;]|\\s|$)`)))
    || (m = t.match(new RegExp(`Sitz:\\s*(?!Die\\b|Der\\b|Das\\b)(${ORT})(?=[.,;]|\\s|$)`)))
    || (d.firma && (m = t.match(new RegExp(`${d.firma.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*,?\\s*mit (?:dem )?Sitz in (${ORT})(?=[.,;]|\\s|$)`))))) {
    d.sitz = m[1].trim().replace(/\.$/, "");
  }
  d.form = formErkennen(d.firma, t);
  d.rechtsform = FORMEN[d.form].name;
}

export function registerLesen(t, d) {
  let m;
  // Fremde Register (z. B. einer Gesellschafterin) nicht übernehmen: nur wenn die eigene Firma in der Nähe steht
  for (const r of t.matchAll(/\b(HRB|HRA|GsR|GnR|PR|VR)\s*(\d+)(?:\s*([A-Z]{1,3})\b)?/g)) {
    const umfeld = t.slice(Math.max(0, r.index - 250), r.index + 40);
    if (d.firma && !umfeld.includes(d.firma.split(" ")[0])) continue;
    if (/handelnd|für die|Gesellschafterin/.test(t.slice(Math.max(0, r.index - 150), r.index))) continue;
    if (d.form && FORMEN[d.form] && FORMEN[d.form].register !== r[1]) continue;
    d.registernummer = r[2];
    d.registerart = r[1];
    if (r[3] && REGISTERGERICHTE[r[3]]) { d.registerzusatz = r[3]; d.registergericht = REGISTERGERICHTE[r[3]]; }
    break;
  }
  if (!d.registergericht && (m = t.match(new RegExp(`(?:An das )?Amtsgericht\\s+(${ORT})\\s*(?:-\\s*)?(?:Registergericht|Handelsregister|Gesellschaftsregister|Genossenschaftsregister|Partnerschaftsregister|Vereinsregister)`)))) {
    d.registergericht = m[1].trim();
  }
}

export function anschriftLesen(t, d) {
  // auch "PLZ Ort, Straße Nr." (Straße hinter dem Ort)
  const m = t.match(/Geschäftsanschrift(?: der Gesellschaft)?(?: lautet| ist| befindet sich)?(?: weiterhin| unverändert| nunmehr)?:?\s*(?:in\s+)?([^;]*?\d{5}\s+[A-ZÀ-ÖØ-ÞĀ-ž][\wÀ-ÖØ-öø-ÿĀ-ž.\-\/]*(?:\s?\([^)]{1,20}\))?(?:\s*,\s*[A-ZÀ-ÖØ-ÞĀ-ž][^,;]{1,50}?\s\d+\s*[a-zA-Z]?(?:\s*[-\/]\s*\d+\s*[a-zA-Z]?)?(?=[\s.,;]|$))?)/);
  if (m) d.geschaeftsanschrift = m[1].trim().replace(/\.$/, "");
}

export function uvzLesen(t, d) {
  const m = t.match(/(?:UVZ|UR|URNr)\.?-?\s*Nr\.?:?\s*(?:[A-Z]\s*)?(\d+)\s*(?:\/|für|fuer)\s*(\d{4})/);
  if (m) d.uvz = `${m[1]}/${m[2]}`;
  const dm = t.match(new RegExp(`(?:Verhandelt zu ${ORT} am|Heute, den|am)\\s+(${DATUM_LANG}|${DATUM})`));
  if (dm && !d.urkundsdatum) d.urkundsdatum = datumIso(dm[1]);
}

// Abschnitt über die Übernahme der Geschäftsanteile
function uebernahmeAbschnitt(t) {
  const start = t.search(/Stammkapital[^.]{0,60}?beträgt/);
  if (start < 0) return { text: "", start: 0 };
  let rest = t.slice(start);
  const ende = rest.slice(40).search(/(?:§\s*\d+\s+(?!Abs)[A-ZÀ-ÖØ-ÞĀ-ž][a-zäöü]+(?!\s+(?:BGB|GmbHG))|\s\d\.\s+(?:Zum|Zur|Zu|Die Gesellschaft|Der Geschäftsführer)|Zu[mr]? (?:ersten )?Geschäftsführer)/);
  if (ende >= 0) rest = rest.slice(0, ende + 40);
  return { text: rest.slice(0, 4000), start };
}

function stammkapitalLesen(t) {
  const m = t.match(new RegExp(`Stammkapital[^.]{0,60}?beträgt\\s+${BETRAG}`));
  return m ? euro(m[1]) : 0;
}

// Betrag eines Übernehmers aus seinem Textabschnitt
function nennbetrag(seg) {
  let m;
  const BET = new RegExp(BETRAG, "g");
  if ((m = seg.match(new RegExp(`insgesamt\\s+(?:im Nennbetrag von\\s+)?${BETRAG}`)))) return euro(m[1]);
  if ((m = seg.match(/Nr\.?\s*(\d{1,3}(?:\.\d{3})*|\d+)\s*bis\s*(?:Nr\.?\s*)?(\d{1,3}(?:\.\d{3})*|\d+)/))) {
    const je = seg.match(new RegExp(`je(?:weils)?\\s+${BETRAG}`));
    if (je) return (euro(m[2]) - euro(m[1]) + 1) * euro(je[1]);
  }
  let summe = 0;
  for (const b of seg.matchAll(BET)) summe += euro(b[1]);
  return summe;
}

export function anteileLesen(t, personen, firmaEigen) {
  const { text } = uebernahmeAbschnitt(t);
  if (!text) return [];
  return anteileAusAbschnitt(text, personen, firmaEigen, nennbetrag);
}

// Beteiligte (Personen und Gesellschaften) in einem Abschnitt finden; je Beteiligtem der Textabschnitt bis zum nächsten
function ankerFinden(text, personen, firmaEigen) {
  const anker = [];
  for (const m of text.matchAll(new RegExp(String.raw`(?:^|[\s,;:(\-])(Herrn?|Frau)\s+(${NAME_G})(?=[\s,]|$)`, "g"))) {
    anker.push({ pos: m.index, ende: m.index + m[0].length, art: "person", anrede: m[1], name: m[2] });
  }
  const JUR = new RegExp(String.raw`(?:die|der|das)\s+([A-ZÀ-ÖØ-ÞĀ-ž0-9][\wÀ-ÖØ-öø-ÿĀ-ž&+.\-' ]{1,70}?\s?${RECHTSFORM})(?=[\s,;.]|$)`, "g");
  for (const m of text.matchAll(JUR)) {
    const name = m[1].trim();
    if (firmaEigen && name.toLowerCase() === firmaEigen.toLowerCase()) continue;
    if (/^(?:Gesellschaft|Einlagen?|Stammkapital)\b/.test(name)) continue;
    anker.push({ pos: m.index, ende: m.index + m[0].length, art: "gesellschaft", name });
  }
  // bekannte Personen auch ohne "Herr/Frau" ("a) Max Muster übernimmt …")
  for (const p of personen) {
    const voll = `${p.vorname} ${p.nachname}`.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const m of text.matchAll(new RegExp(`(?:^|[\\s,;:(\\-])((?:(?:Dr|Prof|Dipl)\\.\\S*\\s+)*${voll})(?=[\\s,]|$)`, "g"))) {
      if (anker.some((a) => m.index + 1 >= a.pos && m.index < a.ende)) continue;
      anker.push({ pos: m.index, ende: m.index + m[0].length, art: "person", anrede: p.anrede || "", name: `${p.vorname} ${p.nachname}` });
    }
  }
  anker.sort((a, b) => a.pos - b.pos);
  return anker.map((a, i) => ({ ...a, seg: text.slice(a.ende, i + 1 < anker.length ? anker[i + 1].pos : text.length) }));
}

// mass(seg) liefert die Beteiligung (Nennbetrag, Aktien, Einlage …); mitNull: auch Beteiligte ohne Betrag aufnehmen
function anteileAusAbschnitt(text, personen, firmaEigen, mass, mitNull = false) {
  const ergebnis = [];
  ankerFinden(text, personen, firmaEigen).forEach((a) => {
    const betrag = mass(a.seg);
    if (!betrag && !mitNull) return;
    let eintrag;
    if (a.art === "person") {
      const n = nameTeilen(a.name);
      const bekannt = personen.find((p) => p.nachname === n.nachname && (!n.vorname || p.vorname.endsWith(n.vorname.split(" ").pop())))
        || personen.find((p) => p.nachname === n.nachname);
      eintrag = bekannt ? { art: "person", person: bekannt } : { art: "person", person: { anrede: a.anrede.startsWith("Herr") ? "Herr" : a.anrede ? "Frau" : "", ...n } };
      eintrag.name = `${eintrag.person.titel ? eintrag.person.titel + " " : ""}${eintrag.person.vorname} ${eintrag.person.nachname}`.trim();
    } else {
      eintrag = { art: "gesellschaft", name: a.name };
    }
    const alt = ergebnis.find((e) => e.name === eintrag.name);
    if (alt) alt.betrag += betrag;
    else ergebnis.push({ ...eintrag, betrag });
  });
  return ergebnis;
}

export function geschaeftsfuehrerLesen(t, personen, rolle = /Geschäftsführer(?:in|innen|n)?\b/, ausloeser = /bestellt|Bestellung/) {
  const gf = [];
  const saetze = t.split(/(?<!\b(?:geb|Dr|Prof|Nr|Abs|Str|bzw|vgl|ca|St|i\.W|u))\.\s+(?=[A-ZÀ-ÖØ-ÞĀ-ž§0-9])/);
  for (const s of saetze) {
    if (!rolle.test(s) || !ausloeser.test(s)) continue;
    if (/abberufen|nicht mehr/.test(s)) continue;
    const imSatz = personenFinden(s);
    for (const m of s.matchAll(new RegExp(String.raw`(Herrn?|Frau)\s+(${NAME_G})(?=[\s,.]|$)`, "g"))) {
      const n = nameTeilen(m[2]);
      const p = imSatz.find((x) => x.nachname === n.nachname) || personen.find((x) => x.nachname === n.nachname)
        || { anrede: m[1].startsWith("Herr") ? "Herr" : "Frau", ...n };
      if (!gf.some((x) => schluessel(x) === schluessel(p))) gf.push(p);
    }
    // bekannte Personen auch ohne "Herr/Frau" ("Zum Geschäftsführer wird Max Muster bestellt")
    for (const p of personen) {
      if (p.vorname && s.includes(`${p.vorname} ${p.nachname}`) && !gf.some((x) => schluessel(x) === schluessel(p))) gf.push(p);
    }
  }
  return gf;
}

// ---------- andere Rechtsformen ----------
// Abschnitt ab einem Startmuster bis zum nächsten Thema (Vertretung, Anschrift, Unterschriften …)
const THEMA_ENDE = String.raw`Allgemeine Vertretung|Vertretungs(?:regelung|befugnis|berechtigung)|\bvertr(?:itt|eten)\b|Geschäftsanschrift|Gegenstand|versicher|beglaubig|Unterschrift|Aufsichtsrat|,\s+den\s+\d`;
function abschnitt(t, start, zusatzEnde = "") {
  const i = t.search(start);
  if (i < 0) return "";
  const rest = t.slice(i);
  const e = rest.slice(15).search(new RegExp(zusatzEnde ? `${THEMA_ENDE}|${zusatzEnde}` : THEMA_ENDE));
  return rest.slice(0, e >= 0 ? e + 15 : 3000);
}
const ersterBetrag = (seg) => { const m = seg.match(new RegExp(BETRAG)); return m ? euro(m[1]) : 0; };
const prozentAngabe = (seg) => { const m = seg.match(/(\d{1,3}(?:,\d{1,2})?)\s*(?:%|Prozent|v\.\s?H\.)/); return m ? euro(m[1]) : 0; };
const aktienZahl = (seg) => {
  const m = seg.match(/(\d{1,3}(?:\.\d{3})+|\d+)\s+(?:Stück\s*(?:[a-zäöü\-]*\s*)?|vinkulierte\s+)?(?:Stückaktien|Namensaktien|Inhaberaktien|Aktien|Stück)\b/);
  return m ? euro(m[1]) : 0;
};

// Beteiligungen je Rechtsform; setzt d.anteile, d.stammkapital (Bezugsgröße) und Hinweise in d.formHinweise
export function beteiligungLesen(t, d) {
  const h = [];
  const f = d.form;
  if (["egbr", "ohg", "partg"].includes(f)) {
    let sec = abschnitt(t, /(?:Gesellschafter|Partner)(?:in(?:nen)?)?\s+(?:der (?:Gesellschaft|Partnerschaft)\s+)?(?:sind|ist)\b|(?:Gesellschafter|Partner)(?:in(?:nen)?)?\s*:/);
    if (!sec) sec = t;
    const a = anteileAusAbschnitt(sec, d.personen, d.firma, prozentAngabe, true);
    if (a.length && a.every((x) => x.betrag > 0)) {
      d.stammkapital = 100;
    } else if (a.length) {
      for (const x of a) x.betrag = 1;
      d.stammkapital = 0;
      h.push(`Keine Beteiligungsverhältnisse genannt: Das Tool setzt gleiche Anteile an (§ 709 Abs. 3 BGB${f === "ohg" ? " i. V. m. § 105 Abs. 3 HGB" : ""}). Weicht der Gesellschaftsvertrag ab, bitte die Anteile anpassen.`);
    }
    d.anteile = a;
    // fiktive Berechtigte wären die geschäftsführenden Gesellschafter
    d.geschaeftsfuehrer = a.filter((x) => x.art === "person").map((x) => x.person);
  } else if (f === "kg" || f === "gmbhcokg") {
    const kompl = anteileAusAbschnitt(abschnitt(t, /[Pp]ersönlich haftende(?:r)? Gesellschafter(?:in)?|Komplementär(?:in)?\s+(?:ist|sind)/, "Kommanditist"), d.personen, d.firma, ersterBetrag, true);
    const kdt = anteileAusAbschnitt(abschnitt(t, /Kommanditist(?:in|en|innen)?\b/, "[Pp]ersönlich haftend|Komplementär"), d.personen, d.firma, ersterBetrag, true);
    d.anteile = [...kompl, ...kdt.filter((x) => !kompl.some((k) => k.name === x.name))];
    d.stammkapital = 0;
    if (d.anteile.length) h.push("Beteiligung nach den genannten Einlagen (Haftsummen) berechnet. Maßgeblich sind die Kapitalanteile und Stimmrechte laut Gesellschaftsvertrag – bitte prüfen.");
    for (const k of kompl.filter((x) => x.art === "gesellschaft")) {
      h.push(`${k.name} ist persönlich haftende Gesellschafterin und führt die Geschäfte. Wer sie beherrscht, kontrolliert die KG regelmäßig auf sonstige Weise und ist dann ebenfalls wirtschaftlich Berechtigter – bitte prüfen und ggf. mit „Kontrolle auf sonstige Weise“ ergänzen.`);
    }
    const natKompl = kompl.filter((x) => x.art === "person").map((x) => x.person);
    d.geschaeftsfuehrer = natKompl.length ? natKompl : geschaeftsfuehrerLesen(t, d.personen, /Geschäftsführer(?:in|innen|n)?\b/, /./);
  } else if (["ag", "se", "kgaa"].includes(f)) {
    const ges = t.match(/eingeteilt in\s+(\d{1,3}(?:\.\d{3})+|\d+)\s/);
    const sec = abschnitt(t, /(?:Von den Aktien übernehmen|Aktien (?:werden )?(?:wie folgt )?übernommen|übernehm(?:en|en die Gründer|e ich)\s+(?:sämtliche\s+)?(?:die\s+)?Aktien|Die Gründer übernehmen)/, "Vorstand");
    d.anteile = sec ? anteileAusAbschnitt(sec, d.personen, d.firma, aktienZahl) : [];
    d.stammkapital = ges ? euro(ges[1]) : 0;
    if (!d.anteile.length) h.push("Keine Aktienübernahme erkannt. Bei einer bestehenden AG ergeben sich die Aktionäre nicht aus der Anmeldung – bitte von Hand eintragen.");
    d.geschaeftsfuehrer = geschaeftsfuehrerLesen(t, d.personen, /Vorstand|Vorstandsmitglied/, /bestellt|Bestellung|\bsind\b|\bist\b|besteht/);
  } else if (f === "eg" || f === "ev") {
    const n = t.match(/von\s+(\d+)\s+(?:Gründungs)?[Mm]itgliedern|(\d+)\s+(?:Gründungs)?[Mm]itglieder\b/);
    const zahl = n ? Number(n[1] || n[2]) : 0;
    d.anteile = [];
    d.stammkapital = 0;
    d.geschaeftsfuehrer = geschaeftsfuehrerLesen(t, d.personen, /Vorstand|Vorstandsmitglied/, /bestellt|Bestellung|\bsind\b|\bist\b|besteht|gewählt/);
    if (zahl > 3) h.push(`${zahl} Mitglieder mit je einer Stimme (${f === "eg" ? "§ 43 Abs. 3 GenG" : "§ 32 BGB"}): Niemand hält mehr als 25 % der Stimmrechte. Fiktiv wirtschaftlich Berechtigte sind daher die Vorstandsmitglieder – sofern nicht jemand auf sonstige Weise kontrolliert (z. B. Mehrstimmrechte).`);
    else h.push(`Zahl der Mitglieder nicht sicher erkannt${zahl ? ` (${zahl})` : ""}. Bei höchstens drei Mitgliedern hat jedes mehr als 25 % der Stimmrechte und ist wirtschaftlich Berechtigter – bitte prüfen. Eingetragen sind sonst die Vorstandsmitglieder als fiktiv Berechtigte.`);
  }
  d.formHinweise = h;
}

// Wirtschaftlich Berechtigte nach § 3 Abs. 2 GwG aus den Anteilen ableiten
export function berechtigteErmitteln(d) {
  const hinweise = [];
  const kap = d.stammkapital || d.anteile.reduce((s, a) => s + a.betrag, 0);
  const wb = [];
  for (const a of d.anteile) {
    a.prozent = kap ? Math.ceil((a.betrag / kap) * 10000 - 1e-9) / 100 : 0; // zweite Nachkommastelle aufrunden (Vorgabe Register)
    if (a.prozent > 25 && a.art === "person") {
      wb.push({ ...a.person, art: "anteile", unmittelbar: true, kapital: a.prozent, stimmrechte: a.prozent, quelle: a.name });
    } else if (a.prozent > 25) {
      hinweise.push(`${a.name} hält ${zahlText(a.prozent)} %. Wer an ${a.name} mehr als 50 % hält oder sie sonst beherrscht, ist mittelbar wirtschaftlich Berechtigter. Bitte von Hand ergänzen.`);
    }
  }
  const genau = d.anteile.filter((a) => a.prozent === 25).map((a) => a.name);
  if (genau.length) hinweise.push(`${genau.join(", ")} ${genau.length > 1 ? "halten" : "hält"} genau 25 % – das ist nicht „mehr als 25 %“ und macht allein nicht zum wirtschaftlich Berechtigten.`);
  const summe = d.anteile.reduce((s, a) => s + a.betrag, 0);
  if (["gmbh", "ug", undefined].includes(d.form) && d.stammkapital && summe && Math.abs(summe - d.stammkapital) > 0.01) {
    hinweise.push(`Die erkannten Nennbeträge (${zahlText(summe)} €) ergeben nicht das Stammkapital (${zahlText(d.stammkapital)} €). Bitte Anteile prüfen.`);
  }
  const mittelbarOffen = d.anteile.some((a) => a.art === "gesellschaft" && a.prozent > 25);
  if (!wb.length && !mittelbarOffen && (d.anteile.length || ["eg", "ev"].includes(d.form))) {
    const rolle = { ag: "Vorstandsmitglieder", se: "Vorstandsmitglieder", eg: "Vorstandsmitglieder", ev: "Vorstandsmitglieder",
      egbr: "geschäftsführenden Gesellschafter", ohg: "geschäftsführenden Gesellschafter", partg: "Partner",
      kg: "Komplementäre bzw. die Geschäftsführer der Komplementärin", gmbhcokg: "Geschäftsführer der Komplementär-GmbH" }[d.form] || "Geschäftsführer";
    for (const g of d.geschaeftsfuehrer) wb.push({ ...g, art: "fiktiv", unmittelbar: false, kapital: "", stimmrechte: "", quelle: rolle });
    if (d.geschaeftsfuehrer.length && !["eg", "ev"].includes(d.form)) hinweise.push(`Niemand hält mehr als 25 %. Als fiktive wirtschaftlich Berechtigte gelten die ${rolle} (§ 3 Abs. 2 Satz 5 GwG) – sofern niemand die Gesellschaft auf sonstige Weise kontrolliert.`);
    else if (!d.geschaeftsfuehrer.length) hinweise.push(`Niemand hält mehr als 25 %. Fiktive wirtschaftlich Berechtigte wären die ${rolle} – sie wurden nicht erkannt, bitte von Hand eintragen.`);
  }
  hinweise.unshift(...(d.formHinweise || []));
  return { wb, hinweise };
}

// "Lindenallee 7a, 15230 Frankfurt (Oder)" -> Straße, Hausnummer, PLZ, Ort
export function anschriftZerlegen(s) {
  const a = { strasse: "", hausnummer: "", plz: "", ort: "" };
  const t = String(s || "").replace(/\s+/g, " ").trim();
  const n = t.match(/(?:PL[-\s]?)?(\d{5}|\d{2}-\d{3})\s+([^,;]+?)\s*(?:,|$)/);
  if (!n) return a;
  [, a.plz, a.ort] = n;
  // Teil vor der PLZ: letztes Komma-Stück ist Straße + Hausnummer ("c/o …, Lindenallee 7a")
  const vorne = t.slice(0, n.index).replace(/[,\s]+$/, "").replace(/\s+in$/, "").split(/\s*,\s*/).filter(Boolean);
  let str = vorne.pop() || "";
  // Straße steht hinter der PLZ ("15230 Frankfurt (Oder), Lindenallee 7")
  if (!str) str = t.slice(n.index + n[0].length).split(/\s*,\s*/)[0] || "";
  const m = str.match(/^(.*?\D)\s*(\d+\s*[a-zA-Z]?(?:\s*[-\/]\s*\d+\s*[a-zA-Z]?)?)$/);
  if (m) { a.strasse = m[1].trim(); a.hausnummer = m[2].replace(/\s+/g, ""); } else a.strasse = str.trim();
  return a;
}

export function zahlText(n) {
  return Number(n).toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// Alle Dokumente zusammen auswerten
export function auslesen(dokumente) {
  const d = {
    uvz: "", urkundsdatum: "", ab: "", firma: "", form: "", rechtsform: "Gesellschaft mit beschränkter Haftung", sitz: "",
    geschaeftsanschrift: "", registergericht: "", registerart: "HRB", registernummer: "", registerzusatz: "",
    stammkapital: 0, anteile: [], geschaeftsfuehrer: [], personen: [], berechtigte: [], hinweise: [],
  };
  const sortiert = [...dokumente].sort((a, b) => ["gruendung", "anmeldung", "eintragung", "sonstiges"].indexOf(a.art) - ["gruendung", "anmeldung", "eintragung", "sonstiges"].indexOf(b.art));
  for (const dok of sortiert) {
    const t = glaetten(dok.text);
    const vorher = { ...d };
    const neu = { ...d, firma: "", sitz: "", geschaeftsanschrift: "" };
    gesellschaftLesen(t, neu);
    for (const k of ["firma", "sitz", "rechtsform", "form"]) if (!d[k] || ((k === "rechtsform" || k === "form") && neu.firma)) d[k] = neu[k] || vorher[k];
    if (!d.firma) d.firma = neu.firma;
    anschriftLesen(t, neu);
    if (neu.geschaeftsanschrift) d.geschaeftsanschrift = neu.geschaeftsanschrift;
    if (dok.art === "gruendung") uvzLesen(t, d);
    else if (dok.art === "anmeldung") {
      // Registeranmeldung ohne Gründungsurkunde (z. B. GbR, OHG, KG): UVZ und Datum der Anmeldung
      const u = t.match(/(?:UVZ|UR|URNr)\.?-?\s*Nr\.?:?\s*(?:[A-Z]\s*)?(\d+)\s*(?:\/|für|fuer)\s*(\d{4})/);
      if (u && !d.uvz) d.uvz = `${u[1]}/${u[2]}`;
      const dm = t.match(new RegExp(`${ORT},?\\s+(?:den\\s+)?(${DATUM})(?!\\s*,?\\s*(?:wohnhaft|Anschrift))`));
      if (dm && !d.urkundsdatum && !/geb/.test(t.slice(Math.max(0, dm.index - 12), dm.index + 3))) d.urkundsdatum = datumIso(dm[1]);
    }
    registerLesen(t, d);
    for (const p of personenFinden(t)) {
      const alt = d.personen.find((x) => schluessel(x) === schluessel(p));
      if (!alt) d.personen.push(p);
      else for (const k of Object.keys(p)) if (!alt[k] && p[k]) alt[k] = p[k];
    }
    const kapital = ["gmbh", "ug", ""].includes(d.form);
    if (kapital && (dok.art === "gruendung" || (!d.anteile.length && /Stammkapital/.test(t)))) {
      d.stammkapital = d.stammkapital || stammkapitalLesen(t);
      if (!d.anteile.length) d.anteile = anteileLesen(t, d.personen, d.firma);
    }
    if (!kapital && !d.anteile.length) beteiligungLesen(t, d);
    if (kapital) for (const g of geschaeftsfuehrerLesen(t, d.personen)) {
      const alt = d.geschaeftsfuehrer.find((x) => schluessel(x) === schluessel(g));
      if (!alt) d.geschaeftsfuehrer.push(g);
      else for (const k of Object.keys(g)) if (!alt[k] && g[k]) alt[k] = g[k];
    }
  }
  // Angaben aus dem Urkundeneingang auf Geschäftsführer und Gesellschafter übertragen
  for (const g of d.geschaeftsfuehrer) {
    const p = d.personen.find((x) => schluessel(x) === schluessel(g));
    if (p) for (const k of Object.keys(p)) if (!g[k] && p[k]) g[k] = p[k];
  }
  // Staatsangehörigkeit auch aus späteren Stellen ("Frau Anna Kowalska, ausgewiesen durch polnischen Personalausweis")
  const alleTexte = sortiert.map((x) => glaetten(x.text)).join(" ");
  for (const p of [...d.personen, ...d.geschaeftsfuehrer]) {
    if (p.staatsangehoerigkeit || !p.vorname) continue;
    const name = `${p.vorname} ${p.nachname}`.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = alleTexte.match(new RegExp(`${name}[^;]{0,90}?(?:Personalausweis|Reisepass|Pass\\b|Identitätskarte|Staatsangehörig)`));
    if (m) p.staatsangehoerigkeit = staatsangehoerigkeit(m[0]);
  }
  d.ab = d.urkundsdatum;
  const { wb, hinweise } = berechtigteErmitteln(d);
  // fehlende Angaben der Berechtigten aus den erkannten Personen ergänzen (gleicher Name)
  for (const b of wb) {
    const p = d.personen.find((x) => schluessel(x) === schluessel(b))
      || d.personen.find((x) => x.nachname === b.nachname && (!b.vorname || x.vorname.split(" ")[0] === b.vorname.split(" ")[0]));
    if (p) for (const k of ["anrede", "titel", "vorname", "geburtsname", "geburtsdatum", "wohnort", "plz", "anschrift", "wohnsitzland", "staatsangehoerigkeit"]) if (!b[k] && p[k]) b[k] = p[k];
  }
  d.berechtigte = wb;
  d.hinweise = hinweise;
  if (!d.form) d.form = "gmbh";
  d.rechtsform = FORMEN[d.form].name;
  if (!d.anteile.length && ["gmbh", "ug"].includes(d.form)) d.hinweise.push("Keine Übernahme von Geschäftsanteilen erkannt. Bitte die Gründungsurkunde laden oder die Gesellschafter von Hand eintragen.");
  if (!d.anteile.length && ["egbr", "ohg", "partg", "kg", "gmbhcokg"].includes(d.form)) d.hinweise.push("Keine Gesellschafter erkannt. Bitte von Hand eintragen.");
  if (!d.registernummer) d.registerart = FORMEN[d.form].register;
  return d;
}
