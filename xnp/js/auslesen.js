// Liest die Daten einer Erbausschlagung aus dem Text der PDF-Urkunde.
// Läuft vollständig im Browser. Was nicht sicher erkannt wird, bleibt leer.

const MONATE = {
  januar: 1, februar: 2, märz: 3, maerz: 3, april: 4, mai: 5, juni: 6, juli: 7,
  august: 8, september: 9, oktober: 10, november: 11, dezember: 12,
};

const DATUM = String.raw`\d{1,2}\.\s?\d{1,2}\.\s?\d{4}`;
const DATUM_LANG = String.raw`\d{1,2}\.\s*[A-Za-zäÄ]+\s+\d{4}`;
const NAME = String.raw`[A-ZÄÖÜ][\wäöüßÄÖÜ\- ]+?`;

export function glaetten(text) {
  return text
    .replace(/\r/g, "")
    .replace(/_x000b_|\v/g, "\n")
    // Silbentrennung am Zeilenende: "Muster-\nfrau" -> "Musterfrau"
    .replace(/([\wäöüß])-\n([\wäöüß])/g, "$1$2")
    .replace(/[ \t]*\n[ \t]*/g, " ")
    .replace(/\s{2,}/g, " ")
    // Texterkennungsfehler "Kind l" -> "Kind 1"
    .replace(/\bKind [lI|](?=[\s:])/g, "Kind 1");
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

function nameTeilen(name) {
  const teile = name.trim().split(/\s+/);
  if (teile.length < 2) return ["", name.trim()];
  return [teile.slice(0, -1).join(" "), teile[teile.length - 1]];
}

function person(name, { geburtsdatum = "", geburtsname = "", anschrift = "", anrede = "" } = {}) {
  const [vorname, nachname] = nameTeilen(name);
  const p = {
    anrede: anrede.startsWith("Herr") ? "Herr" : anrede,
    vorname, nachname, geburtsname, geburtsdatum, strasse: "", plz: "", ort: "",
  };
  const m = anschrift.trim().match(/^(\d{5})\s+(.+?),\s*(.+)$/);
  if (m) [, p.plz, p.ort, p.strasse] = m;
  return p;
}

export function auslesen(roh) {
  const t = glaetten(roh);
  const d = {
    uvz_nr: "", uvz_jahr: "", urkundsdatum: "", notar: "", erblasser: null,
    gericht_aktenzeichen: "", gericht_ort: "",
    sterbedatum_von: "", sterbedatum_bis: "", sterbeort: "", letzter_wohnort: "",
    ausschlagende: [], kinder: [], unsicher: [],
  };

  let m = t.match(/UVZ\.?-?\s*Nr\.?:?\s*(\d+)\s*(?:für|\/|-)\s*(\d{4})/);
  if (m) [, d.uvz_nr, d.uvz_jahr] = m; else d.unsicher.push("UVZ-Nummer");

  // Aktenzeichen und Gericht, falls das Nachlassgericht schon geschrieben hat
  m = t.match(/Az\.?\s*(?:des\s+)?Nachlassgerichts:?\s*(.+?)\s+(?=UVZ|Ausschlagung)/);
  if (m) d.gericht_aktenzeichen = m[1].trim();
  m = t.match(/Schreiben des Amtsgerichts? (.+?) vom/);
  if (m) d.gericht_ort = m[1].trim();

  // Erblasser: mehrere übliche Formulierungen, die erste passende gewinnt
  const VOR = String.raw`(?:(?:meine[mrns]?|unsere[mrns]?|seine[mrns]?|ihre[mrns]?) [A-ZÄÖÜ][a-zäöüß]+,? )?(?:(?:de[mr]|des) )?(?:(?:am [^ ]+ )?(?:verstorbenen|verst\.) )?(?:(?:Herrn?|Frau) )?`;
  const GEB = String.raw`(?:,? geb(?:\.|orene|oren)? (${NAME}))?`;
  const ERBLASSER = [
    `(?:verstarb|verstorben ist|starb)(?: am (?:${DATUM}|${DATUM_LANG}))?(?: in [A-ZÄÖÜ][^,.;]*?)? ${VOR}(${NAME})${GEB},?\\s+(?:geboren|zuletzt|wohnhaft|am\\b|in\\b|mit\\b)`,
    `(?:Mit|Allein|Vor|Nach)?[Ee]rb(?:e|in|en) nach ${VOR}(${NAME})${GEB},?\\s+(?:geworden|bin|sei|ist|bzw|gemäß|nach|auf|aus|geboren|verstorben|zuletzt|wohnhaft)`,
    `[Ee]rbschaft nach ${VOR}(${NAME})${GEB},?\\s+(?:aus\\b|aus sämtlichen|aus allen|als|und|für)`,
    `Nachlass(?:sache)? ${VOR}(${NAME})${GEB},?\\s+(?:geboren|verstorben|zuletzt|ist|war|bin|als)`,
    `(?:Erblasser|Erblasserin|Verstorbene[rn]?)(?: ist| war|:)? ${VOR}(${NAME})${GEB},?\\s+(?:geboren|verstorben|zuletzt|ist|war|am)`,
  ];
  for (const muster of ERBLASSER) {
    m = t.match(new RegExp(muster));
    if (m) break;
  }
  if (m) {
    // Geburtsdatum: in der Nähe der ersten Erwähnung des Erblassers (nicht im Beglaubigungsvermerk)
    const nachname = m[1].trim().split(" ").pop();
    const erste = t.indexOf(nachname);
    const umfeld = t.slice(erste >= 0 ? Math.min(erste, m.index) : m.index, (erste >= 0 ? erste : m.index) + 200)
      .split(/Vorstehende|Unterschrift(?:en)? von/)[0];
    const g = umfeld.match(new RegExp(`geboren am (${DATUM_LANG}|${DATUM})`))
      || t.match(new RegExp(`Erblasser(?:in)?,?(?: ist| war)? geboren am (${DATUM_LANG}|${DATUM})`));
    d.erblasser = person(m[1], { geburtsname: m[2] || "", geburtsdatum: g ? datumIso(g[1]) : "" });
    if (!g) d.unsicher.push("Geburtsdatum Erblasser");
  } else {
    d.unsicher.push("Erblasser");
  }

  // Sterbedatum und -ort
  const ORT = String.raw`([A-ZÄÖÜ][^,.;]*?)`;
  if ((m = t.match(new RegExp(`zwischen dem (${DATUM}) und (?:dem )?(${DATUM}) in ${ORT} (?:verstorben|gestorben)`)))) {
    d.sterbedatum_von = datumIso(m[1]); d.sterbedatum_bis = datumIso(m[2]); d.sterbeort = m[3].trim();
  } else if ((m = t.match(new RegExp(`(?:am )?(${DATUM}|${DATUM_LANG}) in ${ORT} (?:verstorben|gestorben|verstarb)`)))
    || (m = t.match(new RegExp(`(?:verstorben|gestorben|verstarb|Sterbedatum:?)(?: am)? (${DATUM}|${DATUM_LANG})(?: in ${ORT}(?=[,.;]| und| zuletzt| wohnhaft))?`)))) {
    d.sterbedatum_von = d.sterbedatum_bis = datumIso(m[1]); d.sterbeort = (m[2] || "").trim();
  } else if ((m = t.match(new RegExp(`(${DATUM}|${DATUM_LANG}),? (?:verstarb|starb)(?: in ${ORT}(?=[,.;]| meine| mein| unser| der| die| Herr| Frau))?`)))) {
    d.sterbedatum_von = d.sterbedatum_bis = datumIso(m[1]); d.sterbeort = (m[2] || "").trim();
  } else if ((m = t.match(new RegExp(`am (${DATUM}|${DATUM_LANG}) (?:verstorben|gestorben)`)))) {
    d.sterbedatum_von = d.sterbedatum_bis = datumIso(m[1]);
  } else {
    d.unsicher.push("Sterbedatum/-ort");
  }

  // Letzter Wohnort
  m = t.match(new RegExp(`zuletzt (?:wohnhaft )?in ${ORT}(?: wohnhaft| gewohnt| gemeldet|,| und|\\.)`))
    || t.match(new RegExp(`(?:mit |seinem |ihrem )?letzte[mnr]? (?:gewöhnliche[mnr]? )?(?:Aufenthalt|Wohnsitz|Wohnort) in ${ORT}(?= verstorben|,|\\.| und|$)`))
    || t.match(new RegExp(`letzte[rn]? (?:gewöhnliche[rn]? )?(?:Wohnsitz|Wohnort|Aufenthalt)(?:es|s)?:? (?:war )?(?:in )?${ORT}(?=[,.;]| und|$)`));
  // Steht nach einem Hinweis auf den Wohnort eine Anschrift mit Postleitzahl („zuletzt wohnhaft in
  // 10115 Berlin, Musterstraße 1“ oder „… Musterstraße 1, 10115 Berlin“), gilt der Ort hinter der PLZ.
  const plzOrt = plzOrtNachHinweis(t);
  if (plzOrt) {
    d.letzter_wohnort = plzOrt;
  } else if (m) {
    d.letzter_wohnort = m[1].trim().replace(/^\d{5}\s+/, "");
  } else {
    // Notlösung: erste Anschrift mit PLZ in der Nähe des Erblassers (vor dem Beglaubigungsvermerk)
    const e = t.search(/Erblasser|verstorbene[nr]?\b|Verstorbene[nr]?\b|Nachlass(?:sache)? nach|verstarb|verstorben|gestorben/);
    const ende = t.search(/Hiermit schlage|schlage(?:n)? (?:ich|wir)|Unterschrift(?:en)? von|beglaubige/);
    const nah = e >= 0 ? plzOrtIn(t.slice(e, ende > e ? Math.min(ende, e + 600) : e + 600)) : "";
    if (nah) d.letzter_wohnort = nah;
    d.unsicher.push("letzter Wohnort");
  }

  // Beglaubigungsvermerk: Name, Geburtsname, Geburtsdatum, Anschrift der Unterzeichner.
  // Die Unterzeichner sind die Ausschlagenden; der Vermerk ist dafür die verlässlichste Quelle.
  const vermerk = {};
  const vStart = t.search(/vollzogene Unterschrift(?:\/?en)? von|Unterschrift(?:en)? von/);
  if (vStart >= 0) {
    let abschnitt = t.slice(vStart).replace(/^[^,]*? von /, "");
    abschnitt = abschnitt.split(/\(?jeweils\)? ausgewiesen|ausgewiesen durch|persönlich bekannt|wird\/?(?:werden)? hiermit|werden hiermit/)[0];
    let vorige = "";
    for (const teil of abschnitt.split(/(?=\b(?:Frau|Herrn?) [A-ZÄÖÜ])/)) {
      const k = teil.match(new RegExp(`^(Frau|Herrn?) (${NAME})(?:,|\\s+geb)`));
      if (!k) continue;
      const gebName = teil.match(new RegExp(`geb(?:\\.|orene)\\s+(?!am\\b)(${NAME})(?:,|\\s+geb|$)`));
      const gebDatum = teil.match(new RegExp(`geb(?:oren|\\.)? am (${DATUM_LANG}|${DATUM})`));
      let anschrift = (teil.match(/(?:Anschrift:?|wohnhaft(?: in)?)\s*(\d{5}\s+[^,]+?,\s*[^,]+?)\s*,?\s*$/)
        || teil.match(/(?:Anschrift:?|wohnhaft(?: in)?)\s*(\d{5}\s+[^,]+?,\s*[^,]+?)(?:,|$)/) || [, ""])[1].trim();
      if (!anschrift && /ebenda|ebendort|ebenso|dieselbe Anschrift/.test(teil)) anschrift = vorige;
      if (anschrift) vorige = anschrift;
      vermerk[k[2].trim()] = [gebDatum ? datumIso(gebDatum[1]) : "", anschrift, k[1], gebName ? gebName[1].trim() : ""];
    }
  }

  // Ausschlagende im Text: "Hiermit schlage ich, Frau/Herr <Name> …" (nur, wenn der Vermerk nichts liefert)
  const ausVermerk = Object.entries(vermerk);
  if (ausVermerk.length) {
    for (const [name, [geb, anschrift, anrede, geburtsname]] of ausVermerk) {
      d.ausschlagende.push(person(name, { geburtsdatum: geb, anschrift, anrede, geburtsname }));
      if (!geb || !anschrift) d.unsicher.push(`Geburtsdatum/Anschrift ${name}`);
    }
  } else {
    const gesehen = new Set();
    for (const a of t.matchAll(new RegExp(`schlagen? (?:ich|wir),? (Frau|Herrn?) (${NAME}),? (?:die Erbschaft|für|hiermit|als|und|aus)`, "g"))) {
      const name = a[2].trim();
      if (gesehen.has(name)) continue;
      gesehen.add(name);
      d.ausschlagende.push(person(name, { anrede: a[1] }));
      d.unsicher.push(`Geburtsdatum/Anschrift ${name}`);
    }
  }
  if (!d.ausschlagende.length) d.unsicher.push("Ausschlagende");

  // Minderjährige Kinder: nur die vor der Erklärung der Eltern aufgezählten
  const eltern = t.search(/für die vorgenannten minderjährigen Kinder/);
  if (eltern >= 0) {
    for (const k of t.slice(0, eltern).matchAll(new RegExp(`Kind (\\d+): (${NAME}), geboren am (${DATUM})`, "g"))) {
      d.kinder.push(person(k[2], { geburtsdatum: datumIso(k[3]) }));
    }
    if (!d.kinder.length) {
      const liste = t.slice(0, eltern).match(/Kinder,? nämlich:?\s*(.+?)\.(?:\s|$)/);
      if (liste) for (const n of liste[1].split(/,\s*|\s+und\s+/)) {
        const [name, geb] = n.split(/,?\s*geb(?:oren|\.)? am\s*/);
        if (/^[A-ZÄÖÜ]/.test(name.trim())) d.kinder.push(person(name.trim(), { geburtsdatum: datumIso(geb || "") }));
      }
    }
  }

  // Weitere Formulierungen: „für unser minderjähriges Kind Max Muster, geboren am …“, „für unsere minderjährige
  // Tochter …“, „als gesetzliche Vertreter unseres minderjährigen Sohnes …“. Gesucht wird nach jedem „minderjährig“
  // bzw. „gesetzliche Vertreter“ im Text bis zum Satzende; Ausschlagende und Erblasser zählen nicht als Kind.
  if (!d.kinder.length) {
    const schonDa = new Set([...d.ausschlagende.map((p) => `${p.vorname} ${p.nachname}`),
      d.erblasser ? `${d.erblasser.vorname} ${d.erblasser.nachname}` : ""]);
    const KIND = new RegExp(`(?:Kind(?:es)?|Kinder|Tochter|Töchter|Sohn(?:es)?|Söhne|nämlich|und|,)\\s+(?:(?:der|die|das|den|dem|des)\\s+)?`
      + `(${NAME}),?\\s+geb(?:oren|\\.)?\\s*(?:am\\s+)?(${DATUM}|${DATUM_LANG})`, "g");
    for (const h of t.matchAll(/minderjährig|gesetzliche[n]? Vertreter|elterliche[n]? Sorge/g)) {
      const satz = t.slice(h.index, h.index + 400).split(/(?<=\b(?:aus|ausschlagen))\.|Hiermit|Der Notar|Die Erschienenen/)[0];
      for (const k of satz.matchAll(KIND)) {
        const name = k[1].replace(/^(?:Frau|Herrn?)\s+/, "").trim();
        if (!name || schonDa.has(name) || /^(?:Kind|Tochter|Sohn|Erblasser|Notar)/.test(name)) continue;
        if (!d.kinder.some((c) => `${c.vorname} ${c.nachname}` === name)) d.kinder.push(person(name, { geburtsdatum: datumIso(k[2]) }));
      }
    }
  }

  m = t.match(new RegExp(`, (?:den )?(${DATUM_LANG})`)) || t.match(new RegExp(`[a-z)], (?:den )?(${DATUM})(?![\\d.])`));
  if (m) d.urkundsdatum = datumIso(m[1]);

  m = t.match(/([A-ZÄÖÜ][A-Za-zäöüßÄÖÜ\- ]+?), (Notar(?:assessor)?|Notarin)\b/);
  if (m) d.notar = `${m[1].trim()}, ${m[2]}`;

  kopfangaben(t, d, vermerk);
  return d;
}

// Kopfzeilen, die das Büro oben in die Urkunde schreibt. Sie haben Vorrang vor dem Fließtext:
//   Erblasser: Vorname Nachname, geb. Geburtsname, geboren am TT.MM.JJJJ
//   Ausschlagende: Vorname Nachname; Vorname Nachname
//   Nachlassgericht: Amtsgericht Ort, Az. 61 VI 123/26
const KOPF_ENDE = String.raw`(?=\s(?:Erblasser(?:in)?|Ausschlagende(?: Personen)?|Nachlassgericht|Az\.? des|UVZ\.?-?\s*Nr|Ausschlagung einer)\b|$)`;

// Ort hinter einer Postleitzahl („10365 Berlin“); bei Berlin bleibt die PLZ stehen,
// weil sie das zuständige Amtsgericht bestimmt.
const PLZ_ORT = /\b(\d{5}) ([A-ZÄÖÜ][\p{L}\-]*(?: (?:\([^)]*\)|[a-zäöü]{1,3}\.?|[A-ZÄÖÜ][\p{L}\-.]*))*?)(?= ?[,;\n)]| wohnhaft| verstorben| gewohnt| gemeldet| und|\.(?: |$)|$)/u;
const PLZ_ORT_KURZ = /\b(\d{5}) ([A-ZÄÖÜ][\p{L}\-]*(?: \([^)]*\))?)/u;
function plzOrtIn(text) {
  const x = text.replace(/\s+/g, " ");
  let m = x.match(PLZ_ORT);
  const k = x.match(PLZ_ORT_KURZ);
  // Folgt auf den Ort ohne Satzzeichen der nächste Satz, greift die kurze Form (nur ein Wort).
  if (k && (!m || k.index < m.index)) m = k;
  if (!m) return "";
  return /^Berlin\b/.test(m[2]) ? `${m[1]} ${m[2].trim()}` : m[2].trim();
}
const WOHNORT_HINWEIS = new RegExp([
  "zuletzt (?:wohnhaft|gemeldet|gewohnt|wohnend|ansässig)", "wohnte zuletzt", "wohnhaft gewesen",
  "[Ll]etzte[mnr]? (?:gewöhnliche[mnr]? )?(?:Aufenthalt|Wohnsitz|Wohnort|Anschrift|Wohnanschrift|Wohnung|Adresse)",
  "Wohnanschrift",
].join("|"), "g");
function plzOrtNachHinweis(t) {
  for (const h of t.matchAll(WOHNORT_HINWEIS)) {
    const fenster = t.slice(h.index, h.index + 160);
    // Nicht in den nächsten Satz oder zu den Ausschlagenden hinüberlesen
    const schluss = fenster.search(/Hiermit|schlage|Unterschrift|\.\s+[A-ZÄÖÜ][a-zäöü]+ (?:habe|hat|bin|ist|sind)\b/);
    const ort = plzOrtIn(schluss > 0 ? fenster.slice(0, schluss) : fenster);
    if (ort) return ort;
  }
  return "";
}

function kopf(t, wort) {
  const m = t.match(new RegExp(`(?:^|\\s)${wort}\\s*:\\s*(.+?)${KOPF_ENDE}`));
  return m ? m[1].trim().replace(/[,;]$/, "") : "";
}

function ohne(d, ...eintraege) {
  d.unsicher = d.unsicher.filter((u) => !eintraege.some((e) => u.startsWith(e)));
}

function kopfangaben(t, d, vermerk) {
  const e = kopf(t, "Erblasser(?:in)?");
  if (e) {
    const name = e.split(",")[0].trim();
    const gebName = e.match(new RegExp(`geb(?:\\.|orene|oren)? (${NAME})(?:,|$)`));
    const gebDatum = e.match(new RegExp(`geboren am (${DATUM_LANG}|${DATUM})`));
    d.erblasser = person(name, {
      geburtsname: gebName ? gebName[1].trim() : (d.erblasser?.geburtsname || ""),
      geburtsdatum: gebDatum ? datumIso(gebDatum[1]) : (d.erblasser?.geburtsdatum || ""),
    });
    ohne(d, "Erblasser");
    if (!d.erblasser.geburtsdatum) d.unsicher.push("Geburtsdatum Erblasser");
    const ans = plzOrtIn(e.split(/Hiermit|schlage|Unterschrift/)[0]);
    if (ans && (!d.letzter_wohnort || d.unsicher.includes("letzter Wohnort"))) {
      d.letzter_wohnort = ans;
      ohne(d, "letzter Wohnort");
    }
  }

  const a = kopf(t, "Ausschlagende(?: Personen)?");
  if (a) {
    d.ausschlagende = a.split(/\s*;\s*|\s+und\s+/).filter(Boolean).map((roh) => {
      const anrede = (roh.match(/^(Frau|Herrn?)\s+/) || [, ""])[1];
      const name = roh.replace(/^(Frau|Herrn?)\s+/, "").split(",")[0].trim();
      const [geb, anschrift, anredeV] = vermerk[name] || ["", "", ""];
      return person(name, { geburtsdatum: geb, anschrift, anrede: anrede || anredeV || "" });
    });
    ohne(d, "Ausschlagende", "Geburtsdatum/Anschrift");
    for (const p of d.ausschlagende) if (!p.plz) d.unsicher.push(`Geburtsdatum/Anschrift ${p.vorname} ${p.nachname}`);
  }

  const g = kopf(t, "Nachlassgericht");
  if (g) {
    const az = g.match(/,?\s*(?:Az\.?|Aktenzeichen):?\s*(.+)$/);
    if (az) d.gericht_aktenzeichen = az[1].trim();
    d.gericht_ort = g.replace(/,?\s*(?:Az\.?|Aktenzeichen):?.*$/, "").replace(/^(?:Amtsgericht|AG)\s+/, "").trim();
  }
}
