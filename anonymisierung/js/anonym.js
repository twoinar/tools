// Anonymisierung – Erkennung, Ersetzung und Rückübersetzung. Reine Funktionen, kein Netz, kein DOM.
// Platzhalter-Schema wie das Word-Makro „Anonymisierung“ (Anonymisierung.dotm):
//   Personen   [Vorname n] [Vorname n.k] [Nachname n] [Geburtsname n] [Geburtsdatum n] [Anschrift n] [Wohnort n] [Ausweis n]
//   Muster     [IBAN n] [E-Mail n] [Telefon n] [Datum n] [Blatt n] [Flurstück n] [UR-Nr.] [Vorgang]
//   von Hand   [Begriff n]
//   zusätzlich (nur Web): [Flur n] [Gemarkung n] [Ort n] [Firma n] [Register n] [Steuer-ID n]
// Schlüsseldatei im Format des Makros: Kopfzeile, dann je Zeile „Platzhalter<TAB>Wert“.

export const SCHLUESSEL_KOPF = "ANONYM-SCHLUESSEL (vertraulich, nicht weitergeben)";

const STOP = new Set(("Notar|Notarin|Notarvertreter|Notarvertreterin|Notariatsverwalter|Rechtsanwalt|Rechtsanwältin|Anwalt|Vorsitzende|Vorsitzender|Bürgermeister|Bürgermeisterin|Richter|Richterin|Professor|" +
  "Professorin|Doktor|Kollege|Kollegin|Pfarrer|Sohn|Tochter|Söhne|Töchter|Kind|Kinder|Enkel|Enkelin|Enkelkind|Enkelkinder|" +
  "Neffe|Nichte|Bruder|Schwester|Vater|Mutter|Eltern|Ehemann|Ehefrau|Ehegatte|Ehegattin|Ehegatten|Lebensgefährte|Lebensgefährtin|Partner|" +
  "Partnerin|Freund|Freundin|Onkel|Tante|Cousin|Cousine|Stiefsohn|Stieftochter|Patenkind|Schwiegersohn|Schwiegertochter|Mein|Meine|Meinen|" +
  "Meinem|Meiner|Unser|Unsere|Unseren|Unserem|Unserer|Sein|Seine|Seinen|Ihr|Ihre|Ihren|Der|Die|" +
  "Das|Den|Dem|Des|Ein|Eine|Einen|Erbe|Erben|Erbin|Erblasser|Erblasserin|Vermächtnisnehmer|Vermächtnisnehmerin|Testamentsvollstrecker|" +
  "Testamentsvollstreckerin|Vormund|Betreuer|Betreuerin|Bevollmächtigte|Bevollmächtigten|Bevollmächtigter|Vollmachtgeber|Vollmachtgeberin|Vollmacht|Testament|Urkunde|Erschienene|Erschienenen|Beteiligte|" +
  "Beteiligten|Käufer|Käuferin|Verkäufer|Verkäuferin|Eigentümer|Eigentümerin|Grundstück|Wohnung|Haus|Herr|Herrn|Frau|Und|Oder|" +
  "Am|Im|In|Zu|Von|Geboren|Wohnhaft|" +
  // zusätzlich für freien Text
  "Geschäftsführer|Geschäftsführerin|Gesellschafter|Gesellschafterin|Vorstand|Mitglied|Gläubiger|Schuldner|Bank|Sparkasse|" +
  "Amtsgericht|Grundbuch|Grundbuchamt|Notariat|Abteilung|Euro|EUR|Nr|Ausweis|Personalausweis|Reisepass|Staatsangehörigkeit|" +
  "Familie|Deutsch|Deutsche|Deutscher|Deutschland|Ledig|Verheiratet|Geschieden|Verwitwet|Bitte|Sehr|Geehrte|Geehrter|Liebe|Lieber|Mit|Für|Bei|Auf|Aus|Nach").split("|"));

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const PARTIKEL = new Set(["von", "van", "de", "der", "den", "zu", "zur", "vom", "di", "da", "du", "la", "le", "ten", "ter", "dos", "del"]);
const NICHT_ORT = /^(Euro|EUR|Stück|Quadratmeter|Prozent|Jahre|Jahren|Monate|Monaten|Tage|Tagen|Aktien|Anteile|Geschäftsanteile|Stimmen|Punkte|Seiten|Mitglieder)$/;

const L = "A-Za-zÄÖÜäöüßÀ-ÿ";               // Buchstaben für Wortgrenzen
const GROSS = "A-ZÄÖÜÀ-Þ";
const NAMEZ = `[${GROSS}][${L}'’\\-]+`;
const SP = "[ \\t]+";                       // Leerraum ohne Zeilenumbruch

function sauber(x) {
  return x.replace(/^[("„‚'«»“]+/, "").replace(/[,;:.)"“‘'!?«»”]+$/, "");
}
function istTitel(raw) {
  let l = raw.trim().toLowerCase().replace(/,$/, "");
  if (["herr", "herrn", "frau", "dr.", "rechtsanwalt", "rechtsanwältin", "steuerberater", "steuerberaterin", "notarassessor", "notarassessorin", "pfarrer", "pfarrerin", "bürgermeister", "bürgermeisterin", "professor", "professorin", "hauptkommissar", "architekt", "architektin", "prof.", "med.", "jur.", "rer.", "nat.", "phil.", "dent.", "vet.", "oec.", "pol.", "h.c.", "ing.", "mag.", "notar", "notarin"].includes(l)) return true;
  return l.startsWith("dipl.") || l.startsWith("dr.") || l.startsWith("prof.");
}
function istGeb(raw) {
  return ["geb.", "geb", "geborene", "geborener", "geb.:"].includes(raw.trim().toLowerCase());
}
function nameTok(x) {
  if (x.length < 2) return false;
  const c = x[0];
  if (c === c.toLowerCase()) return false;
  if (/\d/.test(x)) return false;
  if (/[\[\]()\/§@]/.test(x)) return false;
  if (x === x.toUpperCase()) return false;
  if (STOP.has(x)) return false;
  return true;
}
const zahl = (s) => (s.match(/\d/g) || []).length;
const nurBuchstaben = (s) => s.length > 0 && [...s].every((c) => c.toLowerCase() !== c.toUpperCase());
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const DATUM_RE = new RegExp(`(?<!\\d)(?:\\d{1,2}\\.\\s?\\d{1,2}\\.\\s?(?:\\d{4}|\\d{2})|\\d{1,2}\\.\\s(?:${MONATE.join("|")})\\s\\d{4})(?![\\d])`, "g");

function findeDatum(s) {
  DATUM_RE.lastIndex = 0;
  const m = DATUM_RE.exec(s);
  return m ? m[0] : "";
}

function strasse(st) {
  return st.length <= 45 && !/^(Flur|Flurstück|Flurstücke|Blatt|Bl\.|Nr\.?|Abs\.?|Abteilung|Seite|Band|Ziff\.?|Ziffer|Haus|Anlage|Paragraph)\b/.test(st) && /^[A-ZÄÖÜ][^,;:]{1,40}?\s\d{1,4}\s?[a-zA-Z]?(?:\s?[-–/]\s?\d{1,4}\s?[a-zA-Z]?)?$/.test(st);
}
function stripWohn(t) {
  t = t.trim();
  let ch;
  do {
    ch = false;
    const m = t.match(/^(wohnhaft in|wohnhaft|wohnh\.|derzeit|in|whft\.)\s+/i);
    if (m) { t = t.slice(m[0].length).trim(); ch = true; }
  } while (ch);
  return t.replace(/\s+in$/i, "").trim();
}

// ------------------------------------------------------------------
// Register der Platzhalter (wie gKeys/gRev/gNorm/gCnt im Makro)
// ------------------------------------------------------------------
export class Register {
  constructor() {
    this.eintraege = [];          // {wert, ph, kat, aktiv}
    this.rev = new Map();         // wert -> eintrag
    this.phs = new Map();         // ph -> erster Wert
    this.norm = new Map();        // kat|norm -> ph
    this.cnt = new Map();         // kat -> Zähler
  }
  _neu(wert, ph, kat) {
    const e = { wert, ph, kat, aktiv: true };
    this.eintraege.push(e);
    this.rev.set(wert, e);
    if (!this.phs.has(ph)) this.phs.set(ph, wert);
    return ph;
  }
  // fester Platzhalter, bei Kollision „[Anschrift 1 2]“ wie AN_Reg
  reg(ph, wert, kat) {
    wert = wert.trim();
    if (wert.length < 2) return null;
    if (this.rev.has(wert)) return this.rev.get(wert).ph;
    if (this.phs.has(ph)) {
      const base = ph.slice(0, -1);
      let k = 2;
      while (this.phs.has(`${base} ${k}]`)) k++;
      ph = `${base} ${k}]`;
    }
    return this._neu(wert, ph, kat);
  }
  // fortlaufender Platzhalter je Kategorie wie AN_PlaceFor
  platz(kat, wert, norm) {
    wert = wert.trim();
    if (wert.length < 2) return null;
    norm = norm ?? wert;
    const k = kat + "|" + norm;
    if (this.norm.has(k)) {
      const ph = this.norm.get(k);
      if (!this.rev.has(wert)) this._neu(wert, ph, kat);
      return ph;
    }
    if (this.rev.has(wert)) return this.rev.get(wert).ph;
    let n = (this.cnt.get(kat) || 0) + 1, ph;
    while (this.phs.has(ph = `[${kat} ${n}]`)) n++;
    this.cnt.set(kat, n);
    this.norm.set(k, ph);
    return this._neu(wert, ph, kat);
  }
  // „Begriff hinzufügen“
  begriff(wert, kat = "Begriff") {
    wert = wert.trim();
    if (!wert) return null;
    const alt = this.rev.get(wert);
    if (alt) { alt.aktiv = true; return alt.ph; }
    return this.platz(kat, wert);
  }
}

// ------------------------------------------------------------------
// Personen
// ------------------------------------------------------------------
function personNeu(personen, vor, nach, gebN) {
  if (!vor && !nach && !gebN) return null;
  for (const p of personen) {
    if (nach && p.nach === nach && (!vor || !p.vor || p.vor === vor)) {
      if (!p.vor && vor) p.vor = vor;
      if (!p.gebN && gebN) p.gebN = gebN;
      return p;
    }
  }
  const p = { n: personen.length + 1, vor: vor || "", nach: nach || "", gebN: gebN || "", gebD: "", gebO: "", str: "", ort: "", ausw: "" };
  personen.push(p);
  return p;
}

function wortListe(text) {
  // Wörter mit Position, Leerraum (auch Zeilenumbrüche) als Trenner
  const w = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(text))) w.push({ raw: m[0], i: m.index, e: m.index + m[0].length });
  return w;
}

// Angaben hinter der Nennung einer Person (wie AN_ParsePerson): „, geboren am …, wohnhaft …, ausgewiesen durch …“
function blockParsen(text, ab, p) {
  let rest = text.slice(ab, ab + 400);
  const stopp = rest.search(/\n\s*\n|;|\s(?:Herrn?|Frau)\s|\s(?:und|sowie)\s+(?:Herrn?|Frau)\s|\s-\s|\bnachstehend\b|\bnachfolgend\b|\bim Folgenden\b|\bhandelnd\b/);
  if (stopp >= 0) rest = rest.slice(0, stopp);
  // Satzende: Punkt + Leerraum + Großbuchstabe, aber nicht nach Abkürzungen
  const satz = rest.search(new RegExp(`(?<!\\d|\\b(?:geb|Nr|Str|str|Dr|Prof|Dipl|med|OT|Ing|bzw|ca|St|Pl|Weg|am|vom|Bl))\\.\\s+(?=[${GROSS}])`));
  if (satz >= 0) rest = rest.slice(0, satz);
  const seg = rest.split(/,|\n/);
  let leer = 0;
  for (let t of seg) {
    t = t.trim();
    if (!t) continue;
    const d = findeDatum(t);
    const plz = t.search(/(?<!\d)\d{5}(?!\d)/);
    let erkannt = true;
    if (d && /geb|\*|^am\b/i.test(t)) {
      if (!p.gebD) p.gebD = d;
      const go = t.slice(t.indexOf(d) + d.length).match(new RegExp(`^\\s+in\\s+(${NAMEZ}(?:[ \\t-]${NAMEZ}){0,2})`, "u"));
      if (go && !p.gebO && !STOP.has(go[1])) p.gebO = go[1];
    }
    else if (/ausweis|reisepass|pass\b/i.test(t)) {
      for (const w of t.split(/\s+/)) { const x = sauber(w); if (x.length >= 6 && /\d/.test(x)) { if (!p.ausw) p.ausw = x; break; } }
    } else if (plz >= 0) {
      if (plz > 0) {
        const st = stripWohn(t.slice(0, plz));
        if (strasse(st) && !p.str) p.str = st;
      }
      const o = t.slice(plz).replace(/\s+/g, " ").match(/^\d{5} [^,;(]+(?:\([^)]*\))?/);
      if (o && !p.ort) p.ort = sauber(o[0].trim());
    } else if (/^(wohnhaft|whft\.|wohnh\.)/i.test(t)) {
      const st = stripWohn(t);
      if (/\d/.test(st)) { if (!p.str && strasse(st)) p.str = st; }
      else if (st && !p.ort && st.length < 40 && !/^(ebenda|ebendort|dortselbst|daselbst|ebenso)\b/i.test(st)) p.ort = sauber(st);
    } else if (/\d/.test(t) && /[a-zäöüß]{2,}/i.test(t) && t.length < 50 && !d) {
      const st = stripWohn(t);
      if (!p.str && strasse(st)) p.str = st;
      else erkannt = false;
    } else if (istGeb(t.split(/\s+/)[0]) && t.includes(" ")) {
      const g = sauber(t.slice(t.indexOf(" ") + 1).trim());
      if (!p.gebN && nameTok(g.split(/\s+/)[0] || "")) p.gebN = g;
    } else if (d && !p.gebD && t.length < 30) {
      p.gebD = d;
    } else erkannt = false;
    if (!erkannt && ++leer >= 2) break;
  }
}

// Namen hinter Herr/Frau, vor „geb.“ / „geboren“ und „Eheleute A und B C“ (wie AN_Scan)
function personenFinden(text, personen) {
  const w = wortListe(text);
  for (let i = 0; i < w.length; i++) {
    const raw = w[i].raw;
    let x = sauber(raw);
    if (x === "Herr" || x === "Herrn" || x === "Frau" || /^(Familie|Notar|Notarin|Notarvertreter|Notarvertreterin|Notariatsverwalter|Notariatsverwalterin|Notarassessor|Notarassessorin)$/.test(x)) {
      const nm = [];
      let j = i + 1, ende = w[i].e;
      while (j < w.length && nm.length < 5) {
        const r = w[j].raw;
        if (nm.length === 0 && istTitel(r)) { j++; continue; }
        const y = sauber(r);
        if (nm.length > 0 && PARTIKEL.has(y) && j + 1 < w.length && nameTok(sauber(w[j + 1].raw))) { nm.push(y); ende = w[j].e; j++; continue; }
        if (!nameTok(y)) break;
        nm.push(y);
        ende = w[j].e;
        j++;
        if (y !== r) break;
      }
      if (nm.length === 0) continue;
      // Partikel gehören zum Nachnamen
      let k = nm.length - 1;
      while (k > 1 && PARTIKEL.has(nm[k - 1])) k--;
      const nach = nm.slice(k).join(" ");
      const vor = nm.slice(0, k).join(" ");
      // nur ein Wort, das als Vorname schon bekannt ist? dann ist es kein Nachname
      if (!vor && personen.some((p) => p.vor === nach)) continue;
      // Genitiv „Herr Mustermanns Ehefrau“
      if (!vor && /s$/.test(nach) && personen.some((p) => p.nach === nach.slice(0, -1))) continue;
      const p = personNeu(personen, vor, nach, "");
      if (p) blockParsen(text, ende, p);
    } else if (istGeb(raw) || /^geboren(e|er)?$/i.test(x)) {
      const gebWort = istGeb(raw) || /^geboren(e|er)$/i.test(x);
      const tmp = [];
      let j = i - 1;
      while (j >= 0 && tmp.length < 4) {
        const r = w[j].raw;
        const y = sauber(r);
        if (tmp.length > 0 && y !== r) break;
        if (!nameTok(y)) break;
        tmp.push(y);
        j--;
      }
      let geb = "";
      if (gebWort && i + 1 < w.length) {
        const y = sauber(w[i + 1].raw);
        if (nameTok(y) && !/^am$/i.test(y)) geb = y;
      }
      if (tmp.length >= 2 || geb) {
        tmp.reverse();
        let vor = "", nach = "";
        if (tmp.length >= 2) { nach = tmp[tmp.length - 1]; vor = tmp.slice(0, -1).join(" "); }
        else if (tmp.length === 1) nach = tmp[0];
        const p = personNeu(personen, vor, nach, geb);
        if (p) blockParsen(text, w[i].i, p);
      }
    }
  }
  const ehe = new RegExp(`\\b(?:Eheleute|Ehegatten|Geschwister)\\s+(?:(?:Herrn?|Frau)\\s+)?(?:Dr\\.\\s+)?(${NAMEZ})\\s+und\\s+(?:(?:Herrn?|Frau)\\s+)?(?:Dr\\.\\s+)?(${NAMEZ})\\s+(${NAMEZ})`, "gu");
  for (const m of text.matchAll(ehe)) {
    if (!nameTok(m[1]) || !nameTok(m[2]) || !nameTok(m[3])) continue;
    personNeu(personen, m[1], m[3], "");
    personNeu(personen, m[2], m[3], "");
  }
}

function personenRegistrieren(reg, personen) {
  for (const p of personen) {
    const n = p.n;
    if (p.vor) {
      reg.reg(`[Vorname ${n}]`, p.vor, "Person");
      const teile = p.vor.split(" ");
      if (teile.length > 1) teile.forEach((t, k) => { if (t.length >= 2 && !PARTIKEL.has(t)) reg.reg(`[Vorname ${n}.${k + 1}]`, t, "Person"); });
    }
    if (p.nach) reg.reg(`[Nachname ${n}]`, p.nach, "Person");
    if (p.gebN) reg.reg(`[Geburtsname ${n}]`, p.gebN, "Person");
    if (p.gebD) reg.reg(`[Geburtsdatum ${n}]`, p.gebD, "Person");
    if (p.gebO) reg.reg(`[Geburtsort ${n}]`, p.gebO, "Person");
    if (p.str) reg.reg(`[Anschrift ${n}]`, p.str, "Person");
    if (p.ort) reg.reg(`[Wohnort ${n}]`, p.ort, "Person");
    if (p.ausw) reg.reg(`[Ausweis ${n}]`, p.ausw, "Person");
  }
}

// ------------------------------------------------------------------
// Muster (wie AN_Muster, erweitert)
// ------------------------------------------------------------------
function muster(text, reg, opt) {
  const alle = (re, f) => { for (const m of text.matchAll(re)) f(m); };

  alle(/\bDE\d{2}(?:[ ]?\d){16,20}\b/g, (m) => { if (zahl(m[0]) >= 18) reg.platz("IBAN", m[0], m[0].replace(/\s/g, "")); });
  alle(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g, (m) => reg.platz("E-Mail", m[0], m[0].toLowerCase()));
  const tel = (m) => {
    const t = m[1].replace(/[ /\-]+$/, "");
    const z = zahl(t);
    if (z < 7 || z > 16) return;
    reg.platz("Telefon", t, t.replace(/[\s/\-()]/g, ""));
  };
  alle(/(?<![\w.,]|\d )(\+\d{2}[ \-]?(?:\(0\))?[ \-]?\d{2,5}[ \-\/]?\d{3,12}(?:[ \-]\d{1,6})?)/g, tel);
  alle(/(?<![\w.,])(\(0\d{2,5}\)\s?\d{3,12}(?:[ \-]\d{1,6})?)/g, tel);
  alle(/(?<![\w.,\/]|\d )(0\d{2,5}(?:\s?\/\s?|[ \-])\d{3,12}(?:[ \-]\d{1,6})?)(?![\d\/.])/g, tel);
  alle(/\b(?:Steuer-?ID|Steueridentifikationsnummer|Steuer-Identifikationsnummer|Identifikationsnummer|IdNr\.?)\s*(?:Nr\.?)?:?\s*(\d{2}\s?\d{3}\s?\d{3}\s?\d{3})\b/gi,
    (m) => reg.platz("Steuer-ID", m[1], m[1].replace(/\s/g, "")));
  alle(/\b(?:Personalausweis|Reisepass|Ausweis|Pass)(?:es|nummer|nr\.?)?(?:\s+(?:Nr\.?|Nummer))?\s*:?\s+([A-Z0-9]{6,10})\b/g, (m) => { if (/\d/.test(m[1])) reg.platz("Ausweis", m[1]); });
  // Urkundenrolle
  alle(/\b(?:UR|UVZ|URNr|UR-Nr|UVZ-Nr|Urk\.-?R)\.?(?:-?Nr\.?)?\s*:?\s*(\d{1,5}\s?\/\s?(?:\d{4}|\d{2}))(?:\s?[A-Z]{1,2}\b)?/g, (m) => reg.reg("[UR-Nr.]", m[1], "Urkunde"));
  alle(/\bNr\.\s*(\d{1,5}\/\d{4})\s+der\s+Urkundenrolle/g, (m) => reg.reg("[UR-Nr.]", m[1], "Urkunde"));
  alle(/\bVorgang(?:snummer|snr\.?|-Nr\.?|s-Nr\.?)?\s*:?\s*(\d{4,6})\b/g, (m) => reg.reg("[Vorgang]", m[1], "Urkunde"));
  // Register
  alle(/\b(?:HR\s?[AB]|GnR|PR|VR|GsR)\s?\d{1,7}(?:\s?[A-Z]{1,2}\b)?/g, (m) => reg.platz("Register", m[0], m[0].replace(/\s/g, "")));
  // Grundbuch
  alle(/\b(?:Blatt|Bl\.)\s*(?:Nr\.?\s*)?(\d{1,6}[a-zA-Z]?)\b/g, (m) => (m[1].length < 3 ? reg.platz("Blatt", m[0].replace(/\s+/g, " ")) : reg.platz("Blatt", m[1])));
  alle(/\bFlurst(?:ück|\.)(?:e|en|s)?\s*(?:Nr\.?\s*|Nrn\.?\s*)?(\d{1,6}(?:\/\d{1,4})?(?:\s*(?:,|und|u\.|sowie)\s*\d{1,6}(?:\/\d{1,4})?)*)/g,
    (m) => {
      const f = m[1].split(/\s*(?:,|und|u\.|sowie)\s*/).filter(Boolean);
      if (f.length === 1 && f[0].length < 3) reg.platz("Flurstück", m[0].replace(/\s+/g, " "));
      else for (const x of f) reg.platz("Flurstück", x.trim());
    });
  alle(/\bFlur\s+(?:Nr\.?\s*)?(\d{1,4})\b/g, (m) => reg.platz("Flur", m[0].replace(/\s+/g, " ")));
  const ortName = `${NAMEZ}(?:${SP}(?:bei|an der|am|im|OT|${NAMEZ})${SP}?${NAMEZ}?)?(?:${SP}\\([${L}. ]{1,25}\\))?`;
  alle(new RegExp(`\\b(?:Gemarkung|Grundbuch von|Grundbuchbezirk|Grundbuch für)${SP}(${ortName})`, "gu"), (m) => {
    const g = m[1].replace(/\s+/g, " ");
    if (!STOP.has(g)) reg.platz("Gemarkung", g);
  });
  // Firmen
  const rf = "GmbH\\s*&\\s*Co\\.\\s*KG|UG\\s*\\(haftungsbeschränkt\\)|gGmbH|GmbH|mbH|AG|KGaA|KG|OHG|GbR|eGbR|eG|e\\.\\s?V\\.|e\\.\\s?K\\.|PartG(?:\\s?mbB)?|SE";
  alle(new RegExp(`((?:[${GROSS}][${L}\\d&+'’.\\-]*\\s+){0,3}[${GROSS}][${L}\\d&+'’.\\-]*)\\s+(${rf})(?![${L}])`, "gu"), (m) => {
    let teile = m[1].split(/\s+/);
    while (teile.length && (STOP.has(teile[0]) || /^(Firma|Fa\.|Gesellschaft|Name|Satzung|Gründung|Neugründung|Anmeldung)$/.test(teile[0]))) teile.shift();
    if (!teile.length) return;
    reg.platz("Firma", `${teile.join(" ")} ${m[2]}`.replace(/\s+/g, " "));
  });
  // Straßen
  const nr = "\\d{1,4}\\s?[a-zA-Z]?(?:\\s?[-–/]\\s?\\d{1,4}\\s?[a-zA-Z]?)?(?![\\d,.]\\d)";
  const endung = "straße|strasse|str\\.|weg|allee|platz|ring|damm|gasse|chaussee|ufer|pfad|steig|zeile|promenade|graben|berg|hof|markt|siedlung|anger|winkel|stieg|twete|kamp|wall|brücke|park|tor";
  alle(new RegExp(`(?<![${L}])((?:[${GROSS}][${L}\\-]+(?:${endung})|(?:[${GROSS}][${L}]+(?:er|sche|scher)\\s+)?(?:Straße|Strasse|Str\\.|Weg|Allee|Platz|Ring|Damm|Chaussee|Gasse|Ufer|Markt|Landstraße)(?:\\s+(?:der|des|am|an der|zum|zur)\\s+${NAMEZ})?|(?:Am|An der|An den|Auf dem|Auf der|Im|In den|In der|Zum|Zur|Unter den|Hinter der|Hinter dem|Vor dem|Alte|Alter|Neue|Neuer)\\s+${NAMEZ})\\s+(${nr}))(?![${L}])`, "gu"), (m) => {
    reg.platz("Anschrift", m[1].replace(/\s+/g, " "));
  });
  // PLZ Ort
  alle(new RegExp(`(?<![\\d.,])(?:D-)?(\\d{5})${SP}(${ortName})`, "gu"), (m) => {
    if (NICHT_ORT.test(m[2].split(/\s/)[0])) return;
    reg.platz("Ort", m[0].replace(/\s+/g, " "));
  });
  // Urkundenverzeichnis ohne Kürzel: „Nummer 62/2026 P des Urkundenverzeichnisses“, „62/2026 P“
  alle(/\b(?:Nummer|Nr\.)\s*(\d{1,5}\s?\/\s?20\d{2})(?:\s?[A-Z]{1,2}\b)?\s+(?:des|im)\s+Urkunden(?:verzeichnisses|verzeichnis|rolle)/g, (m) => reg.reg("[UR-Nr.]", m[1], "Urkunde"));
  alle(/\bUrkunden(?:verzeichnis|rolle)(?:nummer|-Nr\.?|\s+Nr\.?)?\s*:?\s*(\d{1,5}\s?\/\s?20\d{2})/g, (m) => reg.reg("[UR-Nr.]", m[1], "Urkunde"));
  alle(/\bUVZ-?Nummer\s*:?\s*(\d{1,5}\s?\/\s?20\d{2})/g, (m) => reg.reg("[UR-Nr.]", m[1], "Urkunde"));
  alle(/(?<![\d\/])(\d{1,5}\s?\/\s?20\d{2})\s?[A-Z]{1,2}\b/g, (m) => reg.reg("[UR-Nr.]", m[1], "Urkunde"));
  // Vorgangsnummer „VG 40999“, „VG-Nr. 40999“, „Vg.40999“
  alle(/\bV[Gg]\.?[\s\-:]*(?:Nr\.?\s*)?(\d{3,6})\b/g, (m) => reg.reg("[Vorgang]", m[1], "Urkunde"));
  // Firmen in Großbuchstaben oder ausgeschrieben
  const rf2 = "GMBH\\s*&\\s*CO\\.\\s*KG|GMBH|Gesellschaft mit beschränkter Haftung|Aktiengesellschaft|Kommanditgesellschaft|Genossenschaft|Partnerschaftsgesellschaft";
  alle(new RegExp(`((?:[${GROSS}][${L}\\d&+'’.\\-]*\\s+){0,3}[${GROSS}][${L}\\d&+'’.\\-]*)\\s+(${rf2})(?![${L}])`, "gu"), (m) => {
    let teile = m[1].split(/\s+/);
    while (teile.length && (STOP.has(teile[0]) || /^(Firma|Fa\.|Gesellschaft|Name|DIE|DER)$/.test(teile[0]))) teile.shift();
    if (!teile.length) return;
    reg.platz("Firma", `${teile.join(" ")} ${m[2]}`.replace(/\s+/g, " "));
  });
  // Banken: „Sparkasse Testland“, „Volksbank Musterland eG“, „Mittelbrandenburgische Sparkasse“
  alle(new RegExp(`\\b((?:[${GROSS}][${L}\\-]+\\s+)?(?:Sparkasse|Kreissparkasse|Stadtsparkasse|Volksbank|Raiffeisenbank|VR-Bank|VR Bank|Landesbank|Investitionsbank)(?:\\s+(?!in\\b|zu\\b|mit\\b)${NAMEZ}){0,3})`, "gu"), (m) => {
    const w = m[1].trim();
    if (!/^(Sparkasse|Volksbank|Raiffeisenbank|Landesbank)$/.test(w)) reg.platz("Bank", w);
  });
  // Gericht, Sitz, Amtssitz: der Ort
  alle(new RegExp(`\\b(?:Amtsgerichts?|Landgerichts?|Oberlandesgerichts?|Grundbuchamts?|Grundbuchamtes|Finanzamts?|Finanzamtes)\\s+(?:in\\s+|zu\\s+)?(${NAMEZ}(?:[ \\t-](?:an der|am|im)?[ \\t]?${NAMEZ})?)`, "gu"), (m) => {
    if (!STOP.has(m[1])) reg.platz("Ort", m[1]);
  });
  alle(new RegExp(`\\b(?:Amtssitz|Sitz|Geschäftssitz|Wohnsitz)\\s+(?:in|zu)\\s+(${NAMEZ}(?:[ \\t-]${NAMEZ})?)`, "gu"), (m) => { if (!STOP.has(m[1])) reg.platz("Ort", m[1]); });
  alle(new RegExp(`\\b(?:Verhandelt|Geschehen|Beurkundet)\\s+(?:zu|in)\\s+(${NAMEZ}(?:[ \\t-]${NAMEZ})?)`, "gu"), (m) => { if (!STOP.has(m[1])) reg.platz("Ort", m[1]); });
  alle(new RegExp(`\\bGrundbuch(?:\\s+des\\s+Amtsgerichts\\s+${NAMEZ})?\\s+von\\s+(${NAMEZ})`, "gu"), (m) => { if (!STOP.has(m[1])) reg.platz("Gemarkung", m[1]); });
  // Anschriften ohne Straßen-Endung, aus dem Zusammenhang: vor „, PLZ“, nach „PLZ Ort,“, nach wohnhaft/belegen/Lage/…fläche,
  const adr = `${NAMEZ}(?:[ \\t]+(?:${NAMEZ}|am|an|im|in|zum|zur|der|die|das|den|dem|des|auf|bei|unter|vor|hinter|alte[nmrs]?|neue[nmrs]?|lange[nmrs]?|hohe[nmrs]?|kleine[nmrs]?|große[nmrs]?|grüne[nmrs]?)){0,4}[ \\t]+${nr}`;
  const adrOk = (w) => strasse(w) && !STOP.has(w.split(/\s+/)[0]) && !/^(Blatt|Flur|Nr|UVZ|UR|Abteilung|Anlage|Seite|Band|Ziffer|Ziff|Teil|Rang|Paragraph|Absatz|Satz|Jahr|Jahre|Monate|Tage|Euro|EUR)\b/.test(w);
  for (const re of [
    new RegExp(`(?<![${L}])(${adr})(?=[ \\t]*,?[ \\t]*(?:D-)?\\d{5}[ \\t]+[${GROSS}])`, "gu"),
    new RegExp(`(?<!\\d)\\d{5}[ \\t]+${NAMEZ}(?:[ \\t-]${NAMEZ}){0,2}(?:[ \\t]+(?:OT|Ortsteil)[ \\t]+${NAMEZ})?[ \\t]*,[ \\t]*(${adr})(?![${L}\\d])`, "gu"),
    new RegExp(`\\b(?:wohnhaft(?:[ \\t]+in)?|whft\\.|belegen|gelegen|Lage|Lagebezeichnung|Anschrift|Objektanschrift|Postanschrift|[a-zäöü]fläche|Hof- und Gebäudefläche|Ortsteil|OT)[ \\t]*[:,]?[ \\t]+(${adr})(?![${L}\\d])`, "gu"),
  ]) alle(re, (m) => { const w = m[1].replace(/\s+/g, " ").trim(); if (adrOk(w)) reg.platz("Anschrift", w); });
  // Flächen und Beträge
  if (opt.zahlen) {
    alle(/(?<![\d.,])(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?)\s?(?:m²|m2|qm|Quadratmeter|ha|Hektar)(?![\w])/g, (m) => reg.platz("Fläche", m[0], m[0].replace(/\s/g, "")));
    alle(/(?<![\d.,])(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{2}|,-{1,2})?\s?(?:€|EUR|Euro)(?![\w])|(?:€|EUR)\s?\d{1,3}(?:\.\d{3})*(?:,\d{2})?(?![\d])/g, (m) => reg.platz("Betrag", m[0], m[0].replace(/\s/g, "")));
    alle(/\bin Worten:?\s*([a-zäöüß][a-zäöüß\- ]{5,}?)\s*(?:Euro|EUR)\b/gi, (m) => reg.platz("Betrag in Worten", m[1]));
  }
  // Datum in Worten: „siebzehnten Dezember zweitausendsechsundzwanzig“
  if (opt.datum) alle(new RegExp(`\\b[A-Za-zäöüß]+(?:ten|sten)\\s+(?:${MONATE.join("|")})\\s+(?:zweitausend[a-zäöüß]*|neunzehnhundert[a-zäöüß]*|\\d{4})\\b`, "g"), (m) => reg.platz("Datum", m[0]));
  // Datum (Geburtsdaten haben schon ihren Platzhalter)
  if (opt.datum) alle(DATUM_RE, (m) => reg.platz("Datum", m[0], m[0].replace(/\s/g, "")));
}

// ------------------------------------------------------------------
// Öffentliche Funktionen
// ------------------------------------------------------------------
export function normalisieren(text) {
  return text.replace(/\r\n?/g, "\n").replace(/[\u00a0\u2007\u202f]/g, " ").replace(/\u00ad/g, "").replace(/[ \t]+\n/g, "\n");
}

// erkennt alles und liefert ein Register; ausnahmen = Werte, die nie ersetzt werden
export function erkennen(text, opt = {}) {
  opt = { datum: true, zahlen: true, ausnahmen: [], ...opt };
  text = normalisieren(text);
  const reg = new Register();
  const personen = [];
  personenFinden(text, personen);
  personenRegistrieren(reg, personen);
  muster(text, reg, opt);
  const aus = new Set(opt.ausnahmen.map((a) => a.trim().toLowerCase()));
  for (const e of reg.eintraege) if (aus.has(e.wert.toLowerCase())) e.aktiv = false;
  // Treffer zählen (nicht gefundene, z. B. durch Normalisierung, ausblenden)
  for (const e of reg.eintraege) e.anzahl = zaehlen(text, e.wert);
  reg.eintraege = reg.eintraege.filter((e) => e.anzahl > 0);
  // Verweise der entfernten Einträge löschen, sonst findet „Begriff hinzufügen“ sie noch
  reg.rev = new Map(reg.eintraege.map((e) => [e.wert, e]));
  reg.phs = new Map();
  for (const e of reg.eintraege) if (!reg.phs.has(e.ph)) reg.phs.set(e.ph, e.wert);
  for (const [k, ph] of reg.norm) if (!reg.phs.has(ph)) reg.norm.delete(k);
  return { reg, personen, text };
}

function muster1(wert) {
  // Suchmuster für einen Wert: Leerraum flexibel, Wortgrenzen je nach Art
  const teile = wert.trim().split(/\s+/).map(escRe);
  let p = teile.join("\\s+");
  const anf = /^[\p{L}]/u.test(wert) ? `(?<![\\p{L}\\p{N}])` : /^\d/.test(wert) ? `(?<![\\p{N}])` : "";
  const end = /[\p{L}]$/u.test(wert) ? `(?![\\p{L}\\p{N}])` : /\d$/.test(wert) ? `(?![\\p{N}]|[.,]\\d)` : "";
  return anf + p + end;
}
function regexFuer(wert) {
  const ci = wert.length >= 4;
  let p = muster1(wert);
  // Genitiv-s: „Mustermanns“ -> „[Nachname 1]s“ (wie AN_ErsetzeEintrag)
  if (nurBuchstaben(wert) && !/s$/i.test(wert)) p = `${muster1(wert).replace(/\(\?!\[\\p\{L\}\\p\{N\}\]\)$/, "")}(s?)(?![\\p{L}\\p{N}])`;
  return new RegExp(p, "gu" + (ci ? "i" : ""));
}
export function zaehlen(text, wert) {
  try { return [...text.matchAll(regexFuer(wert))].length; } catch { return 0; }
}

// ersetzt alle aktiven Einträge, längste zuerst; schon ersetzte Stellen werden geschützt
export function anwenden(text, eintraege) {
  text = normalisieren(text);
  const liste = eintraege.filter((e) => e.aktiv).sort((a, b) => b.wert.length - a.wert.length);
  const marken = [];
  for (const e of liste) {
    const re = regexFuer(e.wert);
    text = text.replace(re, (...args) => {
      const gen = typeof args[1] === "string" ? args[1] : "";
      marken.push(e.ph + gen);
      return `\u0000${marken.length - 1}\u0001`;
    });
  }
  return text.replace(/\u0000(\d+)\u0001/g, (_, i) => marken[+i]);
}

export const PH_RE = /\[(?:[A-ZÄÖÜ][\p{L}\-]*\.?(?: [\p{L}\-]+)?) ?(?:\d+(?:\.\d+)?(?: \d+)?)?\]/gu;

// Antwort zurückübersetzen: Platzhalter -> echte Werte (längste Platzhalter zuerst)
export function zurueck(text, eintraege, marke = false) {
  const karte = new Map();
  for (const e of eintraege) if (!karte.has(e.ph)) karte.set(e.ph, e.wert);
  const phs = [...karte.keys()].sort((a, b) => b.length - a.length);
  let n = 0;
  const marken = [];
  for (const ph of phs) {
    const re = new RegExp(escRe(ph), "g");
    text = text.replace(re, () => { n++; marken.push(karte.get(ph)); return `\u0000${marken.length - 1}\u0001`; });
  }
  const unbekannt = [...new Set([...text.matchAll(PH_RE)].map((m) => m[0]).filter((x) => /\d|UR-Nr|Vorgang/.test(x)))];
  text = text.replace(/\u0000(\d+)\u0001/g, (_, i) => (marke ? `\u0002${marken[+i]}\u0003` : marken[+i]));
  return { text, ersetzt: n, unbekannt };
}

// Zahl-/Namensreste, die nach dem Anonymisieren noch auffallen
export function pruefhinweise(anon) {
  const h = new Set();
  const frei = (x) => x && !STOP.has(x) && !/^(Dr|Prof|Dipl|Nr|Abs|Ziff|Satz|Seite|Anlage|Abteilung|Teil|Rang|Flur|Blatt|Flurstück|Flurstücke|Paragraph|Artikel|Art|Worten|Folgenden|Zukunft|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)$/.test(x);
  // längere Zahlen und Nummern mit Schrägstrich
  for (const m of anon.matchAll(/(?<![\[\w\/.,])(?:\d{4,}|\d{1,6}\/\d{1,4})(?![\w\]\/])/g)) if (!/^(19|20)\d{2}$/.test(m[0])) h.add(m[0]);
  // Name + Hausnummer (mögliche Anschrift)
  for (const m of anon.matchAll(new RegExp(`(?<![§\\[\\w])(${NAMEZ}(?:[ \\t]${NAMEZ})?)[ \\t](\\d{1,4}[a-z]?)(?![\\d,\\]\\w]|\\.\\d)`, "gu"))) if (frei(m[1].split(" ")[0])) h.add(m[0]);
  // Namen und Orte hinter typischen Wörtern
  for (const m of anon.matchAll(new RegExp(`\\b(?:Herrn?|Frau|geb\\.|geborene|wohnhaft in|wohnhaft|in|aus|nach|bei|zu|von|Firma|Notar|Notarin)[ \\t]+(${NAMEZ})`, "gu"))) if (frei(m[1])) h.add(m[1]);
  // Wörter ganz in Großbuchstaben (Namen in Urkunden), außer Abkürzungen bis 3 Buchstaben
  for (const m of anon.matchAll(new RegExp(`(?<![\\[\\w])[${GROSS}]{4,}(?:[ \\t-][${GROSS}]{2,})*(?![\\w\\]])`, "gu"))) if (!/^(GMBH|EUR|IBAN|BIC|BGB|GBO|UVZ|DSGVO|GNOTKG|BEURKG|BNOTO|NOTAR|NOTARIN|URKUNDE|KAUFVERTRAG|TESTAMENT|VOLLMACHT)$/.test(m[0].toUpperCase())) h.add(m[0]);
  return [...h].slice(0, 40);
}

// Schlüsseldatei im Format des Word-Makros
export function schluesselText(eintraege) {
  const zeilen = [SCHLUESSEL_KOPF];
  const gesehen = new Set();
  for (const e of eintraege) {
    if (!e.aktiv || gesehen.has(e.ph)) continue;
    gesehen.add(e.ph);
    zeilen.push(`${e.ph}\t${e.wert.replace(/[\r\n]+/g, " ")}`);
  }
  return zeilen.join("\r\n") + "\r\n";
}
export function schluesselLesen(txt) {
  const eintraege = [];
  for (const z of txt.replace(/^\ufeff/, "").split(/\r?\n/)) {
    const i = z.indexOf("\t");
    if (i > 1 && z.startsWith("[")) eintraege.push({ ph: z.slice(0, i), wert: z.slice(i + 1), kat: "Schlüssel", aktiv: true, anzahl: 0 });
  }
  return eintraege;
}

export const KLAUDE_HINWEIS = "Hinweis: Der folgende Text ist anonymisiert. Platzhalter in eckigen Klammern wie [Vorname 1], [Nachname 2] oder [Flurstück 1] bitte unverändert übernehmen, nicht auflösen, nicht erraten und nicht umformulieren.";
