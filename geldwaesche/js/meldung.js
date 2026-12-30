// Verdachtsmeldung an die FIU vorbereiten. Läuft vollständig im Browser; Falldaten werden nicht gespeichert.
// Ausgabe in der Reihenfolge des GwG-Meldeportals der BNotK (XNP) bzw. goAML Web, jeweils zum Kopieren.
import { dateiLesen } from "./lesen.js";
import { erkennen, euro, ausschnitt } from "./erkennen.js";
import { PUNKTE } from "./regeln.js";
import { landZuCode, EU_EWR } from "./staaten.js";
import { goamlXml, indikatorVorschlag, INDIKATOREN } from "./goaml.js";

const $ = (s) => document.querySelector(s);
const z = { f: null, personen: [], zahlungen: [], gruende: new Set(), datei: "", indikatoren: null };

// ---------- kleine Helfer ----------
function el(tag, attrs = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, "");
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const k of kinder) if (k != null) e.append(k);
  return e;
}
function meldung(text, art = "") { const m = $("#meldung"); m.textContent = text; m.className = `meldung ${art}`; }
function merken(name, wert) {
  try { if (wert === undefined) return localStorage.getItem("gwm-" + name) || ""; localStorage.setItem("gwm-" + name, wert); } catch { /* privates Fenster */ }
  return "";
}
function zahl(s) {
  const t = String(s ?? "").replace(/[€\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : null;
}
function datumDe(iso) {
  if (!iso) return "";
  const [j, m, t] = iso.split("-");
  return `${t}.${m}.${j}`;
}
function heuteIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function liste(namen) {
  const n = namen.filter(Boolean);
  return n.length <= 1 ? n.join("") : `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]}`;
}
const v = (id) => ($("#" + id)?.value || "").trim();

// ---------- Feiertage und Frist § 46 Abs. 1 GwG ----------
function ostern(j) {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(j, monat - 1, tag));
}
function feiertage(j, land) {
  const iso = (d) => d.toISOString().slice(0, 10);
  const o = ostern(j);
  const plus = (n) => iso(new Date(o.getTime() + n * 864e5));
  const s = new Set([`${j}-01-01`, plus(-2), plus(1), `${j}-05-01`, plus(39), plus(50), `${j}-10-03`, `${j}-12-25`, `${j}-12-26`]);
  if (["BB", "MV", "SN", "ST", "TH"].includes(land)) s.add(`${j}-10-31`);
  if (land === "BE") s.add(`${j}-03-08`);
  if (land === "TH") s.add(`${j}-09-20`);
  if (land === "SN") { // Buß- und Bettag: Mittwoch vor dem 23. November
    const d = new Date(Date.UTC(j, 10, 22));
    while (d.getUTCDay() !== 3) d.setUTCDate(d.getUTCDate() - 1);
    s.add(iso(d));
  }
  if (land === "ST") s.add(`${j}-01-06`);
  return s;
}
// Dritter Werktag nach dem Abgangstag; Samstage sind keine Werktage (§ 46 Abs. 1 Satz 1 Nr. 2, Satz 2 GwG)
export function fristEnde(meldeIso, land) {
  if (!meldeIso) return "";
  const d = new Date(meldeIso + "T00:00:00Z");
  let n = 0;
  while (n < 3) {
    d.setUTCDate(d.getUTCDate() + 1);
    const tag = d.getUTCDay(), iso = d.toISOString().slice(0, 10);
    if (tag !== 0 && tag !== 6 && !feiertage(d.getUTCFullYear(), land).has(iso)) n++;
  }
  return d.toISOString().slice(0, 10);
}

// ---------- IBAN ----------
function ibanLand(iban) {
  const code = String(iban || "").replace(/\s/g, "").slice(0, 2).toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return landZuCode(code)?.name || (code === "DE" ? "Deutschland" : code);
}
function ibanSchoen(iban) { return String(iban || "").replace(/\s/g, "").toUpperCase().replace(/(.{4})/g, "$1 ").trim(); }
function ibanGueltig(iban) {
  const s = String(iban || "").replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
  const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => c.charCodeAt(0) - 55);
  let rest = 0;
  for (const ch of r) rest = (rest * 10 + Number(ch)) % 97;
  return rest === 1;
}

// ---------- Personen ----------
const ROLLEN = ["Verkäufer", "Käufer", "Vertreter", "Wirtschaftlich Berechtigter", "Zahlender Dritter", "Zahlungsempfänger (Dritter)", "Sonstiger Beteiligter"];

function anschriftZerlegen(s) {
  const a = { strasse: "", plz: "", ort: "", land: "Deutschland" };
  if (!s) return a;
  const teile = s.split(/,\s*/);
  for (const t of teile) {
    const m = t.match(/^(\d{5})\s+(.+)$/);
    if (m) { a.plz = m[1]; a.ort = m[2]; } else if (/\d/.test(t) && !a.strasse) a.strasse = t;
    else if (!a.ort) a.ort = t;
  }
  return a;
}

function personAus(p) {
  if (p.art === "Gesellschaft") {
    const a = anschriftZerlegen(p.sitz);
    return { art: "juristisch", rolle: p.rolle || "", firma: p.name, rechtsform: p.rechtsform || "", register: p.register || "", ...a, ort: a.ort || p.sitz || "", land: p.land?.name || (p.auslaendisch ? "" : "Deutschland") };
  }
  const teile = p.name.replace(/^(?:Dr\.|Prof\.)\s+/g, "").trim().split(/\s+/);
  const titel = (p.name.match(/^((?:Dr\.|Prof\.)\s*)+/) || [""])[0].trim();
  const nachname = teile.pop() || "";
  const geburtsname = (p.fund || "").match(new RegExp(`${nachname},?\\s+geb\\.\\s+([A-ZÄÖÜ][\\wäöüß\\-]+)`))?.[1] || "";
  return {
    art: "natuerlich", rolle: p.organ ? "Vertreter" : p.rolle || "", anrede: p.anrede || "", titel, vorname: teile.join(" "), nachname, geburtsname,
    geburtsdatum: p.geburtsdatum || "", geburtsort: "", staatsangehoerigkeit: p.staatsangehoerigkeit ? p.staatsangehoerigkeit.replace(/^(\w)/, (c) => c.toUpperCase()) : (p.land && !p.land.hochrisiko ? "" : "deutsch"),
    ...anschriftZerlegen(p.wohnort), beruf: "",
    ausweisart: /Reisepass/.test(p.ausweis) ? "Reisepass" : /Personalausweis/.test(p.ausweis) ? "Personalausweis" : (p.ausweis || ""), ausweisnr: "", behoerde: "", gueltig: "",
  };
}

const FELDER_N = [
  ["anrede", "Anrede"], ["titel", "Titel"], ["vorname", "Vorname(n)", true], ["nachname", "Nachname", true], ["geburtsname", "Geburtsname"],
  ["geburtsdatum", "Geburtsdatum", true, "date"], ["geburtsort", "Geburtsort", true], ["staatsangehoerigkeit", "Staatsangehörigkeit", true],
  ["strasse", "Straße, Hausnr.", true], ["plz", "PLZ", true], ["ort", "Ort", true], ["land", "Land", true], ["beruf", "Beruf"],
  ["ausweisart", "Ausweis", true], ["ausweisnr", "Ausweisnummer", true], ["behoerde", "Ausstellende Behörde", true], ["gueltig", "Gültig bis", false, "date"],
];
const FELDER_J = [
  ["firma", "Firma", true], ["rechtsform", "Rechtsform"], ["register", "Register, Nummer", true],
  ["strasse", "Straße, Hausnr.", true], ["plz", "PLZ", true], ["ort", "Sitz / Ort", true], ["land", "Land", true], ["vertreter", "Vertreten durch"],
];

function personenZeigen() {
  const ziel = $("#personen");
  ziel.replaceChildren();
  z.personen.forEach((p, i) => {
    const rolle = el("select", { "aria-label": "Rolle", onchange: (e) => { p.rolle = e.target.value; neu(); } });
    for (const r of ["", ...ROLLEN]) rolle.add(new Option(r || "Rolle wählen …", r, false, r === p.rolle));
    const art = el("select", { "aria-label": "Art", onchange: (e) => { p.art = e.target.value; personenZeigen(); neu(); } });
    art.add(new Option("natürliche Person", "natuerlich", false, p.art === "natuerlich"));
    art.add(new Option("Gesellschaft / juristische Person", "juristisch", false, p.art === "juristisch"));
    const weg = el("button", { type: "button", class: "klein", text: "entfernen", onclick: () => { z.personen.splice(i, 1); personenZeigen(); neu(); } });
    const raster = el("div", { class: "raster" });
    for (const [k, name, pflicht, typ] of p.art === "juristisch" ? FELDER_J : FELDER_N) {
      const inp = el("input", { type: typ || "text", value: p[k] || "" });
      inp.value = p[k] || "";
      if (pflicht && !inp.value) inp.classList.add("leer");
      inp.addEventListener("input", () => { p[k] = inp.value; inp.classList.toggle("leer", !!pflicht && !inp.value); neu(); });
      raster.append(el("label", {}, name, inp));
    }
    ziel.append(el("div", { class: "karte-person" },
      el("div", { class: "karte-kopf" }, el("span", { text: `Person ${i + 1}` }), el("span", { class: "zeile" }, rolle, art, weg)), raster));
  });
}

function personName(p) {
  if (!p) return "";
  return p.art === "juristisch" ? p.firma : [p.titel, p.vorname, p.nachname].filter(Boolean).join(" ");
}
const nachRolle = (r) => z.personen.filter((p) => p.rolle === r);

// ---------- Zahlungen ----------
const ZFELDER = [
  ["datum", "Datum der Zahlung", true, "date"], ["betrag", "Betrag (€)", true], ["verfahren", "Art", true, "select", ["Überweisung", "Echtzeitüberweisung", "Bareinzahlung", "Barzahlung", "Scheck", "Kryptowerte", "Sonstige"]],
  ["zahler", "Zahlender (Kontoinhaber)", true], ["zahlerIban", "IBAN Zahlender", true], ["zahlerBank", "Bank / BIC Zahlender"],
  ["empfaenger", "Empfänger (Kontoinhaber)", true], ["empfIban", "IBAN Empfänger", true], ["empfBank", "Bank / BIC Empfänger"],
  ["zweck", "Verwendungszweck"],
];

function zahlungenZeigen() {
  const ziel = $("#zahlungen");
  ziel.replaceChildren();
  z.zahlungen.forEach((zg, i) => {
    const raster = el("div", { class: "raster" });
    for (const [k, name, pflicht, typ, wahl] of ZFELDER) {
      let inp;
      if (typ === "select") {
        inp = el("select", {});
        for (const w of wahl) inp.add(new Option(w, w, false, w === zg[k]));
        inp.addEventListener("change", () => { zg[k] = inp.value; neu(); });
      } else {
        inp = el("input", { type: typ || "text" });
        inp.value = zg[k] || "";
        if (pflicht && !inp.value) inp.classList.add("leer");
        inp.addEventListener("input", () => { zg[k] = inp.value; inp.classList.toggle("leer", !!pflicht && !inp.value); hinweis(); neu(); });
      }
      raster.append(el("label", { class: /Iban|zweck/.test(k) ? "breit" : null }, name, inp));
    }
    const hp = el("p", { class: "hilfe" });
    const hinweis = () => {
      const t = [];
      for (const k of ["zahlerIban", "empfIban"]) if (zg[k] && !ibanGueltig(zg[k])) t.push(`${k === "zahlerIban" ? "IBAN des Zahlenden" : "IBAN des Empfängers"} hat keine gültige Prüfziffer – bitte vergleichen.`);
      for (const k of ["zahlerIban", "empfIban"]) {
        const c = String(zg[k] || "").replace(/\s/g, "").slice(0, 2).toUpperCase();
        if (/^[A-Z]{2}$/.test(c) && !EU_EWR.has(c)) t.push(`Konto in ${ibanLand(zg[k])} (Drittstaat): § 6 Abs. 1 Nr. 1 Buchst. d bzw. § 3 GwGMeldV-Immobilien prüfen.`);
      }
      hp.textContent = t.join(" ");
    };
    hinweis();
    ziel.append(el("div", { class: "karte-zahlung" },
      el("div", { class: "karte-kopf" }, el("span", { text: `Zahlung ${i + 1}` }), el("button", { type: "button", class: "klein", text: "entfernen", onclick: () => { z.zahlungen.splice(i, 1); zahlungenZeigen(); neu(); } })),
      raster, hp));
  });
}

// ---------- Meldegründe ----------
// Einfache Erklärung je Meldetatbestand, damit beim Abhaken klar ist, worum es geht
const EINFACH = {
  m3_1: "Ein Käufer, Verkäufer oder wirtschaftlich Berechtigter wohnt in einem Hochrisikostaat (EU-Liste) oder hat dorthin eine enge Verbindung.",
  m3_2: "Das Grundstück oder ein für die Zahlung benutztes Konto hat einen engen Bezug zu einem Hochrisikostaat.",
  m3_3: "Ein Beteiligter steht auf einer Sanktionsliste (finanz-sanktionsliste.de).",
  m4_1: "Ein Beteiligter verweigert Angaben oder Nachweise, die ich nach dem GwG verlangen muss (z. B. Ausweis, wirtschaftlich Berechtigter).",
  m4_2: "Es gibt Hinweise, dass jemand über seine Identität oder den wirtschaftlich Berechtigten bewusst falsch oder unvollständig informiert.",
  m4_3: "Jemand kauft oder hält das Grundstück als Treuhänder (Strohmann), ohne dass ein legitimer Zweck erkennbar ist.",
  m4_4: "Mir ist bekannt, dass gegen einen Beteiligten in den letzten fünf Jahren wegen einer Straftat ermittelt wurde, aus der Geldwäsche-Vermögen stammen kann.",
  m4_5: "Der Kauf passt offensichtlich nicht zu Einkommen und Vermögen des Käufers (z. B. Student kauft Mehrfamilienhaus ohne Finanzierung).",
  m4_6: "Der wirtschaftlich Berechtigte ist über eine Gesellschaft aus einem Drittstaat beteiligt, in dem er nicht lebt, ohne erkennbaren Grund.",
  m4_7: "Das Geschäft gehört zu einer meldepflichtigen grenzüberschreitenden Steuergestaltung.",
  m5_1: "Jemand handelt mit nur mündlicher Vollmacht und reicht die schriftliche auch zwei Monate nach Aufforderung nicht nach.",
  m5_2: "Eine vorgelegte Vollmacht ist gefälscht oder verfälscht.",
  m5_3: "Jemand handelt mit Vollmacht, aber es ist nicht erkennbar, warum (welches Rechtsverhältnis dahintersteht).",
  m5_4: "Die Vollmacht wurde bei einer deutschen Botschaft oder einem Konsulat in einem Hochrisikostaat beglaubigt.",
  m6_1_1: "Es wurde oder wird mit Bargeld, Kryptowerten, Gold, Platin oder Edelsteinen über 10.000 € gezahlt, oder über ein Konto in einem Hochrisikostaat, in dem der Zahlende nicht wohnt.",
  m6_1_2: "Der Kaufpreis liegt mehr als 25 % über oder unter dem tatsächlichen Verkehrswert, ohne dass eine Schenkung offengelegt ist.",
  m6_1_3: "Der Kaufpreis wurde schon vor der Beurkundung ganz oder teilweise gezahlt, mehr als 20.000 € (zeigt sich meist erst an vorgelegten Kontoauszügen, nicht an der Urkunde).",
  m6_1_4: "Jemand, der nicht Vertragspartei ist, zahlt den Kaufpreis oder bekommt ihn, mehr als 20.000 € (Ehegatten, nahe Verwandte und abzulösende Banken ausgenommen).",
  m6_1_5: "Der Kaufpreis soll erst mehr als ein Jahr nach dem Grundbuchantrag gezahlt werden, ohne nachvollziehbaren Grund.",
  m6_2: "Das Grundstück wird innerhalb von zwei Jahren zu einem stark abweichenden Preis weiterverkauft oder binnen drei Jahren an den Vorbesitzer zurückverkauft, ohne erkennbaren Grund.",
  m6_3: "Der Kaufpreis läuft über ein Anderkonto (nicht das des Notars), ohne dass ein Sicherungsinteresse erkennbar ist.",
  m6_4: "Ein Beteiligter legt trotz Aufforderung einen Nachweis nach dem GwG nicht vor, z. B. den Nachweis der unbaren Zahlung.",
  allg: "Sonstige Tatsachen deuten darauf hin, dass das Geld aus einer Straftat stammt oder der Terrorismusfinanzierung dient, auch wenn keiner der Fälle oben passt.",
};

const GRUENDE = [...PUNKTE.filter((p) => p.gruppe === "melde"), { id: "allg", norm: "§ 43 Abs. 1 GwG", titel: "Sonstige Tatsachen, die auf Geldwäsche oder Terrorismusfinanzierung hindeuten (ohne Tatbestand der GwGMeldV-Immobilien)" }];

function gruendeZeigen() {
  const ziel = $("#gruende");
  ziel.replaceChildren();
  const oben = el("div"), unten = el("div");
  // Zahlungsfälle zuerst: sie zeigen sich meist erst außerhalb der Urkunde
  const vorne = ["m6_1_3", "m6_1_4", "m6_1_1", "m6_4"];
  const reihe = [...GRUENDE].sort((a, b) => (vorne.includes(b.id) ? 1 : 0) - (vorne.includes(a.id) ? 1 : 0) || vorne.indexOf(a.id) - vorne.indexOf(b.id));
  for (const g of reihe) {
    const cb = el("input", { type: "checkbox", checked: z.gruende.has(g.id) });
    cb.addEventListener("change", () => { cb.checked ? z.gruende.add(g.id) : z.gruende.delete(g.id); ausnahmeZeigen(); neu(); });
    const marke = z.ausVertrag?.has(g.id) ? el("span", { class: "marke auto", text: "aus Vertrag erkannt" }) : null;
    const zeile = el("label", {}, cb, el("span", {}, el("strong", { text: EINFACH[g.id] || g.titel }), " ", marke, el("small", { text: `${g.norm} – ${g.titel}` })));
    (z.ausVertrag?.has(g.id) ? oben : unten).append(zeile);
  }
  if (!oben.childElementCount) oben.append(el("p", { class: "hilfe", text: z.f ? "Aus dem Vertrag selbst ergibt sich kein Meldetatbestand. Bitte unten abhaken, was Sie außerhalb der Urkunde erfahren haben." : "Bitte unten abhaken, was vorliegt." }));
  ziel.append(el("h3", { text: "Aus dem Vertrag erkannt" }), oben, el("h3", { text: "Ergibt sich nicht aus der Urkunde – bitte abhaken, was vorliegt" }), unten);
  ausnahmeZeigen();
}
function ausnahmeZeigen() { $("#ausnahme-zeile").hidden = !(z.gruende.has("m6_1_3") || z.gruende.has("m6_1_2")); }

// ---------- Anlagen ----------
const ANLAGEN = [
  ["urkunde", "Urkunde (Kaufvertrag)", true], ["belege", "Vorgelegte Kontoauszüge / Überweisungsbelege", true],
  ["ausweise", "Ausweiskopien der Beteiligten", true], ["tr", "Transparenzregister-Auszug / Gesellschafterliste (bei Gesellschaften)", false],
  ["vermerk", "Vermerk der Geldwäscheprüfung", false],
];
function anlagenZeigen() {
  const ziel = $("#anlagen");
  ziel.replaceChildren();
  for (const [id, text, an] of ANLAGEN) {
    const cb = el("input", { type: "checkbox", id: "anl-" + id, checked: an });
    cb.addEventListener("change", neu);
    ziel.append(el("label", {}, cb, text));
  }
}

// ---------- Vertrag übernehmen ----------
function uebernehmen(text) {
  const f = text ? erkennen(text) : null;
  z.f = f;
  z.gruende = new Set();
  z.ausVertrag = new Set();
  z.indManuell = false;
  z.personen = [];
  z.zahlungen = [];
  if (f) {
    $("#uvz").value = f.uvz;
    $("#urkundsdatum").value = f.urkundsdatum;
    $("#vertragsart").value = f.vertragsart;
    $("#kaufpreis").value = f.kaufpreis != null ? f.kaufpreis.toLocaleString("de-DE", { minimumFractionDigits: 2 }) : "";
    $("#objektart").value = f.objektart;
    $("#grundbuch").value = f.grundbuch;
    $("#flurstueck").value = f.flurstueck;
    $("#lage").value = f.lage || (f.text.match(/(?:belegen|gelegen|Lage:?)\s+(?:in\s+)?((?:[A-ZÄÖÜ][\wäöüß.\-]*\s+){1,5}\d+\s*[a-z]?,\s*\d{5}\s+[A-ZÄÖÜ][\wäöüß\-]+(?:\s*\([^)]+\))?)/) || [])[1] || "";
    const gr = f.text.match(/(?:Größe|groß|Fläche)[^.;]{0,30}?(\d{1,3}(?:\.\d{3})*|\d+)\s*(?:m²|qm|Quadratmeter)/i);
    $("#groesse").value = gr ? gr[1] : "";
    const fm = f.text.match(/[^.]{0,120}Fälligkeitsmitteilung[^.]{0,80}/);
    $("#faelligkeit").value = fm ? "nach Zugang der Fälligkeitsmitteilung des Notars" + ((fm[0].match(/innerhalb\s+von\s+([\w\s]+?)\s+(?:Tagen|Wochen)/) || [])[0] ? ` (${fm[0].match(/innerhalb\s+von\s+[\w\s]+?\s+(?:Tagen|Wochen)/)[0]})` : "") : "";
    z.personen = f.beteiligte.map(personAus);
    // Meldegründe aus der Erkennung vorschlagen
    for (const p of PUNKTE.filter((x) => x.gruppe === "melde")) {
      try { if (p.auto?.(f, {})?.vorschlag === "ja") { z.gruende.add(p.id); z.ausVertrag.add(p.id); } } catch { /* Erkennung ohne Angaben */ }
    }
  }
  // Vorschlag aus der Geldwäscheprüfung (gleicher Tab)
  try {
    const mit = JSON.parse(sessionStorage.getItem("gw-meldegruende") || "null");
    if (mit) { for (const id of mit) z.gruende.add(id); sessionStorage.removeItem("gw-meldegruende"); }
  } catch { /* nichts */ }
  if (!z.personen.length) z.personen.push(personAus({ art: "Person", name: "", rolle: "Verkäufer" }), personAus({ art: "Person", name: "", rolle: "Käufer" }));
  const iban = f?.treffer.ibans[0]?.iban || "";
  const bank = iban && f ? (f.text.slice(Math.max(0, f.treffer.ibans[0].index - 80), f.treffer.ibans[0].index).match(/bei\s+der\s+([^,]+?),?\s*$/) || [])[1] || "" : "";
  z.zahlungen.push({
    datum: "", betrag: $("#kaufpreis").value, verfahren: "Überweisung",
    zahler: liste(nachRolle("Käufer").map(personName)), zahlerIban: "", zahlerBank: "",
    empfaenger: liste(nachRolle("Verkäufer").map(personName)), empfIban: iban ? ibanSchoen(iban) : "", empfBank: bank, zweck: "",
  });
  $("#aktenzeichen").value = $("#uvz").value ? `UVZ ${$("#uvz").value}` : "";
  $("#zweck").value = `Beurkundung und Vollzug des Kaufvertrags${$("#vertragsart").value && $("#vertragsart").value !== "Kaufvertrag" ? ` (${$("#vertragsart").value})` : ""}; Erwerb von Grundbesitz durch die Käuferseite`;
  $("#wb").value = "Die Vertragsparteien handeln nach ihren Angaben jeweils für eigene Rechnung; weitere wirtschaftlich Berechtigte sind nicht bekannt.";
  $("#entkraeftung").value = "Tatsachen, die den meldepflichtigen Sachverhalt entkräften, sind nicht ersichtlich.";
  $("#kenntnis-datum").value = $("#urkundsdatum").value || heuteIso();
  $("#meldedatum").value = heuteIso();
  for (const id of ["uvz", "urkundsdatum", "kaufpreis", "lage", "grundbuch"]) $("#" + id).classList.toggle("leer", !$("#" + id).value);
  personenZeigen();
  zahlungenZeigen();
  gruendeZeigen();
  anlagenZeigen();
  $("#formular").hidden = false;
  neu();
  if (f) meldung(`${z.datei || "Text"} übernommen: ${f.beteiligte.length} Beteiligte erkannt${f.kaufpreis ? `, Kaufpreis ${euro(f.kaufpreis)}` : ""}. Bitte Zahlungen (Abschnitt 6) und gelbe Felder ergänzen.`, "erfolg");
  else meldung("Leeres Formular. Bitte alle Angaben eintragen.", "");
}

// ---------- Text erzeugen ----------
function beteiligteSatz(rolle, mehrzahl) {
  const p = nachRolle(rolle);
  if (!p.length) return "";
  const t = p.map((x) => {
    if (x.art === "juristisch") return `${x.firma}${x.ort ? `, ${x.ort}` : ""}${x.register ? ` (${x.register})` : ""}`;
    return `${personName(x)}${x.geburtsdatum ? `, geb. ${datumDe(x.geburtsdatum)}` : ""}${x.ort ? `, wohnhaft in ${x.ort}` : ""}`;
  });
  return `${p.length > 1 ? mehrzahl : rolle}: ${t.join("; ")}.`;
}

function zahlungSatz(zg) {
  const betrag = zahl(zg.betrag);
  const art = zg.verfahren === "Überweisung" || zg.verfahren === "Echtzeitüberweisung" ? "überwiesen" : zg.verfahren === "Barzahlung" || zg.verfahren === "Bareinzahlung" ? "in bar gezahlt" : `gezahlt (${zg.verfahren})`;
  const von = zg.zahler ? ` vom Konto von ${zg.zahler}${zg.zahlerIban ? ` (IBAN ${ibanSchoen(zg.zahlerIban)}${zg.zahlerBank ? `, ${zg.zahlerBank}` : ""})` : ""}` : "";
  const an = zg.empfaenger ? ` auf das Konto von ${zg.empfaenger}${zg.empfIban ? ` (IBAN ${ibanSchoen(zg.empfIban)}${zg.empfBank ? `, ${zg.empfBank}` : ""})` : ""}` : "";
  return `Am ${zg.datum ? datumDe(zg.datum) : "[Datum]"} wurde ein Betrag von ${betrag != null ? euro(betrag) : "[Betrag]"}${von}${an} ${art}${zg.zweck ? ` (Verwendungszweck: „${zg.zweck}“)` : ""}.`;
}

const KENNTNIS = {
  beurkundung: (b) => `Bei der Beurkundung legten die Beteiligten ${b} vor.`,
  nach: (b) => `Nach der Beurkundung legten die Beteiligten ${b} vor.`,
  vorher: (b) => `Vor der Beurkundung legten die Beteiligten ${b} vor.`,
  mitteilung: () => "Die Beteiligten teilten mir mit, dass der Kaufpreis bereits gezahlt worden sei.",
  bank: (b) => `Mir liegen ${b} vor.`,
};

export function sachverhalt() {
  const s = [];
  const ud = v("urkundsdatum");
  const objekt = [v("objektart"), v("grundbuch") && `eingetragen im Grundbuch von ${v("grundbuch")}`, v("flurstueck"), v("lage") && `Lage: ${v("lage")}`].filter(Boolean).join(", ");
  s.push(`Am ${ud ? datumDe(ud) : "[Datum]"} habe ich unter UVZ-Nr. ${v("uvz") || "[UVZ]"} einen ${v("vertragsart") || "Kaufvertrag"} beurkundet${objekt ? ` über folgenden Grundbesitz: ${objekt}` : ""}.`);
  const vk = beteiligteSatz("Verkäufer", "Verkäufer"), kf = beteiligteSatz("Käufer", "Käufer");
  if (vk) s.push(vk);
  if (kf) s.push(kf);
  const vt = nachRolle("Vertreter").map(personName);
  if (vt.length) s.push(`Als Vertreter traten auf: ${liste(vt)}.`);
  const kp = zahl(v("kaufpreis"));
  s.push(`Der vereinbarte Kaufpreis beträgt ${kp != null ? euro(kp) : "[Kaufpreis]"}.${v("faelligkeit") ? ` Nach dem Vertrag ist er ${v("faelligkeit")} zu zahlen.` : ""}`);
  let abs1 = s.join(" ");

  const t = [];
  const bekannt = z.zahlungen.filter((zg) => zg.datum || zg.zahlerIban);
  if (bekannt.length) {
    t.push(KENNTNIS[v("kenntnis-weg")](v("belege") || "Zahlungsbelege") + (v("kenntnis-datum") && v("kenntnis-datum") !== ud ? ` (am ${datumDe(v("kenntnis-datum"))})` : "") + " Daraus ergibt sich Folgendes:");
    for (const zg of bekannt) t.push(zahlungSatz(zg));
    const summe = bekannt.reduce((a, zg) => a + (zahl(zg.betrag) || 0), 0);
    const vorher = ud ? bekannt.filter((zg) => zg.datum && zg.datum < ud) : [];
    if (vorher.length) {
      const sv = vorher.reduce((a, zg) => a + (zahl(zg.betrag) || 0), 0);
      const tage = Math.round((Date.parse(ud) - Date.parse(vorher.map((x) => x.datum).sort()[0])) / 864e5);
      t.push(`Die Zahlung${vorher.length > 1 ? "en erfolgten" : " erfolgte"} damit ${tage === 1 ? "einen Tag" : `${tage} Tage`} vor Abschluss des Rechtsgeschäfts${kp && Math.abs(sv - kp) < 0.01 ? "; der Kaufpreis war bei der Beurkundung bereits vollständig gezahlt" : kp ? `; vor der Beurkundung gezahlt waren ${euro(sv)} von ${euro(kp)}` : ""}.`);
    } else if (kp && summe && Math.abs(summe - kp) < 0.01) t.push("Der Kaufpreis ist damit vollständig gezahlt.");
  }
  let abs2 = t.join(" ");

  const g = [];
  for (const id of z.gruende) {
    if (id === "m6_1_3") g.push(`Die Gegenleistung wurde damit ganz oder teilweise vor Abschluss des Rechtsgeschäfts erbracht; der Betrag übersteigt 20.000 € (§ 6 Abs. 1 Nr. 3 GwGMeldV-Immobilien).${$("#ausnahme").checked ? " Der Veräußerer gehört nicht zu den in § 6 Abs. 1 Nr. 2 Buchst. a bis e GwGMeldV-Immobilien genannten Personen." : ""}`);
    else if (id === "allg") g.push("Es liegen Tatsachen vor, die darauf hindeuten, dass der Vermögensgegenstand aus einer strafbaren Handlung stammen könnte (§ 43 Abs. 1 GwG).");
    else { const p = GRUENDE.find((x) => x.id === id); if (p) g.push(`Meldepflichtiger Sachverhalt nach ${p.norm}: ${p.titel.replace(/\s*\((?:Ausnahmen|ohne)[^)]*\)\s*$/, "")}.`); }
  }
  if (v("erklaerung")) g.push(`Zur Zahlung erklärten die Beteiligten: ${v("erklaerung").replace(/\.?$/, ".")}`);
  if (v("entkraeftung")) g.push(`${v("entkraeftung").replace(/\.?$/, "")} (§ 7 GwGMeldV-Immobilien).`);
  if (v("verdacht")) g.push(`Darüber hinaus: ${v("verdacht").replace(/\.?$/, ".")}`);
  else if (!z.gruende.has("allg")) g.push("Über den genannten Sachverhalt hinaus liegen mir keine Anhaltspunkte für Geldwäsche oder Terrorismusfinanzierung vor; die Meldung erfolgt aufgrund der Meldepflicht nach der GwGMeldV-Immobilien.");
  let abs3 = g.join(" ");

  const w = [];
  if (v("zweck")) w.push(`Zweck und Art der Geschäftsbeziehung: ${v("zweck").replace(/\.?$/, ".")}`);
  if (v("wb")) w.push(`Wirtschaftlich Berechtigte: ${v("wb").replace(/\.?$/, ".")}`);
  if (v("strafanzeige")) w.push(`Strafanzeige / Auskunftsersuchen: ${v("strafanzeige").replace(/\.?$/, ".")}`);
  if ($("#vollzug-angehalten").checked) w.push(`Den Vollzug der Urkunde halte ich bis zum Ablauf der Frist nach § 46 Abs. 1 GwG an.`);
  return [abs1, abs2, abs3, w.join(" ")].filter(Boolean).join("\n\n");
}

function blockTexte() {
  const b = [];
  const gruende = [...z.gruende].map((id) => GRUENDE.find((x) => x.id === id)).filter(Boolean);
  b.push(["Allgemeine Angaben", [
    `Art der Meldung: ${v("vormeldung") ? `Nachmeldung zu ${v("vormeldung")}` : "Erstmeldung"}`,
    `Meldender: ${v("notar") || "[Notar]"}${v("amtssitz") ? `, Notar mit dem Amtssitz in ${v("amtssitz")}` : ""} (Verpflichteter nach § 2 Abs. 1 Nr. 10 GwG)`,
    `Aktenzeichen / UVZ: ${v("aktenzeichen") || v("uvz")}`,
    `Meldegrund: ${gruende.map((g) => g.norm).join("; ") || "[bitte wählen]"}`,
    ...gruende.map((g) => `  – ${g.titel}`),
  ].join("\n")]);
  b.push(["Sachverhalt (Freitext)", sachverhalt(), true]);
  const kp = zahl(v("kaufpreis"));
  const zl = z.zahlungen[0];
  b.push(["Angaben zum Rechtsgeschäft", [
    `Art des Rechtsgeschäfts: ${v("vertragsart") || "Kaufvertrag"}${v("objektart") ? ` (${v("objektart")})` : ""}`,
    `Abschlussstatus: abgeschlossen (beurkundet am ${datumDe(v("urkundsdatum")) || "[Datum]"})`,
    `Kaufpreis in Euro (ohne Leerzeichen): ${kp != null ? kp.toFixed(2).replace(".", ",") : ""}`,
    `Art der Zahlung: ${zl?.verfahren || ""}`,
    ...(zl ? [`Konto Zahlender: ${zl.zahler}${zl.zahlerIban ? `, IBAN ${ibanSchoen(zl.zahlerIban)}` : ""}${zl.zahlerBank ? `, ${zl.zahlerBank}` : ""}`,
      `Konto Empfänger: ${zl.empfaenger}${zl.empfIban ? `, IBAN ${ibanSchoen(zl.empfIban)}` : ""}${zl.empfBank ? `, ${zl.empfBank}` : ""}`] : []),
  ].join("\n")]);
  const lage = anschriftZerlegen(v("lage"));
  b.push(["Grundstück und Grundbuch", [
    `Anschrift: ${v("lage") || "[unbekannt]"}`, lage.strasse && `  Straße, Hausnr.: ${lage.strasse}`, lage.plz && `  PLZ: ${lage.plz}`, lage.ort && `  Ort: ${lage.ort}`,
    `Grundbuch: ${v("grundbuch")}`, `Flurstück(e): ${v("flurstueck")}`, v("groesse") && `Größe: ${v("groesse")} m²`,
    `Eigentümer (eingetragen): ${liste(nachRolle("Verkäufer").map(personName))}`,
    `Wert / Kaufpreis: ${kp != null ? euro(kp) : ""}`,
  ].filter(Boolean).join("\n")]);
  b.push(["Geschäftsbeziehung", `Beginn (Erstkontakt): ${datumDe(v("erstkontakt")) || "[Datum des ersten Kontakts]"}\nBeendigung: noch nicht beendet (Vollzug offen)\nZweck und Art: ${v("zweck")}`]);
  z.personen.forEach((p, i) => {
    const felder = p.art === "juristisch" ? FELDER_J : FELDER_N;
    const zeilen = [`Rolle: ${p.rolle || "[Rolle]"}`, `Personentyp: ${p.art === "juristisch" ? "juristische Person" : "natürliche Person"}`];
    for (const [k, name, , typ] of felder) if (p[k]) zeilen.push(`${name}: ${typ === "date" ? datumDe(p[k]) : p[k]}`);
    const fehlt = felder.filter(([k, , pflicht]) => pflicht && !p[k]).map(([, n]) => n);
    if (fehlt.length) zeilen.push(`[fehlt noch: ${fehlt.join(", ")}]`);
    b.push([`Beteiligter ${i + 1}: ${personName(p) || "[Name]"}`, zeilen.join("\n")]);
  });
  z.zahlungen.filter((zg) => zg.datum || zg.zahlerIban || zg.empfIban).forEach((zg, i) => {
    const betrag = zahl(zg.betrag);
    b.push([`Transaktion ${i + 1}`, [
      `Datum: ${datumDe(zg.datum) || "[Datum]"}`, `Betrag: ${betrag != null ? betrag.toFixed(2).replace(".", ",") : ""} EUR`, `Verfahren: ${zg.verfahren}`,
      `Von: ${zg.zahler}${zg.zahlerIban ? `, IBAN ${ibanSchoen(zg.zahlerIban)} (${ibanLand(zg.zahlerIban)})` : ""}${zg.zahlerBank ? `, ${zg.zahlerBank}` : ""}`,
      `An: ${zg.empfaenger}${zg.empfIban ? `, IBAN ${ibanSchoen(zg.empfIban)} (${ibanLand(zg.empfIban)})` : ""}${zg.empfBank ? `, ${zg.empfBank}` : ""}`,
      zg.zweck && `Verwendungszweck: ${zg.zweck}`,
    ].filter(Boolean).join("\n")]);
  });
  b.push(["Ergänzende Informationen", [
    `Eilfall: ${v("eilfall") === "ja" ? "ja" : "nein"}`,
    `Strafanzeige erstattet: ${v("strafanzeige") ? v("strafanzeige") : "nein / nicht bekannt"}`,
    `Auskunftsersuchen einer Behörde: ${v("strafanzeige") ? "siehe oben" : "nicht bekannt"}`,
  ].join("\n")]);
  const anl = ANLAGEN.filter(([id]) => $("#anl-" + id)?.checked).map(([id, t]) => id === "urkunde" ? `${t}${v("uvz") ? `, UVZ ${v("uvz")}` : ""}` : t);
  if (v("anlagen-weitere")) anl.push(v("anlagen-weitere"));
  b.push(["Dokumente (Anlagen)", anl.map((x, i) => `${i + 1}. ${x}`).join("\n") || "keine"]);
  return b;
}


// ---------- goAML-Importdatei ----------
function bankTeilen(s) {
  const t = String(s || "");
  let m = t.match(/\bBIC:?\s*([A-Za-z0-9]{8}(?:[A-Za-z0-9]{3})?)\b/i);
  if (!m) m = [...t.matchAll(/\b([A-Z]{4}([A-Z]{2})[A-Z0-9]{2}(?:[A-Z0-9]{3})?)\b/g)].find((x) => x[1].length === 11 || /\d/.test(x[1]) || EU_EWR.has(x[2]));
  if (!m) return { bic: "", bank: t.trim() };
  const bank = t.replace(m[0], "").replace(/[,;/\s]+$/, "").replace(/^[,;/\s]+/, "").trim();
  return { bic: m[1].toUpperCase(), bank };
}
function inhaberFinden(text, rolle) {
  const t = String(text || "");
  const treffer = z.personen.filter((p) => personName(p) && t.includes(p.art === "juristisch" ? p.firma : p.nachname) && (p.art === "juristisch" || t.includes(p.vorname.split(" ")[0])));
  if (treffer.length) return treffer;
  if (!t.trim()) return nachRolle(rolle);
  return t.split(/\s+und\s+|,\s*/).filter(Boolean).map((n) => {
    const teile = n.trim().split(/\s+/);
    return { art: "natuerlich", vorname: teile.slice(0, -1).join(" "), nachname: teile.pop() };
  });
}
function xmlDaten() {
  const lage = anschriftZerlegen(v("lage"));
  return {
    rentityId: v("rentity"), benutzer: v("benutzer"), aktenzeichen: v("aktenzeichen") || v("uvz"), vormeldung: v("vormeldung"),
    meldedatum: v("meldedatum") || heuteIso(), sachverhalt: sachverhalt(), hinweise: massnahmenText(),
    indikatoren: [...(z.indikatoren || [])],
    zahlungen: z.zahlungen.filter((zg) => zg.datum).map((zg, i) => ({
      nr: `${(v("uvz") || "Meldung").replace(/[^\w-]/g, "-")}-${i + 1}`, datum: zg.datum, betrag: zahl(zg.betrag),
      bar: /bar/i.test(zg.verfahren || ""), zweck: zg.zweck,
      von: { iban: zg.zahlerIban, ...bankTeilen(zg.zahlerBank), inhaber: inhaberFinden(zg.zahler, "Käufer"), inhaberText: zg.zahler },
      an: { iban: zg.empfIban, ...bankTeilen(zg.empfBank), inhaber: inhaberFinden(zg.empfaenger, "Verkäufer"), inhaberText: zg.empfaenger },
    })),
    objekt: (v("grundbuch") || v("flurstueck") || v("lage")) ? {
      beschreibung: [v("objektart"), v("flurstueck"), v("lage") && `Lage: ${v("lage")}`].filter(Boolean).join(", "),
      eigentuemer: liste(nachRolle("Verkäufer").map(personName)), wert: zahl(v("kaufpreis")), groesse: v("groesse"),
      grundbuch: v("grundbuch") && `Grundbuch von ${v("grundbuch")}`, flurstueck: v("flurstueck"),
      adresse: lage.strasse || lage.ort ? lage : null,
    } : null,
  };
}
function massnahmenText() {
  const ende = fristEnde(v("meldedatum"), $("#land").value);
  return [
    $("#vollzug-angehalten").checked ? `Der Vollzug der Urkunde (Anträge beim Grundbuchamt, Fälligkeitsmitteilung) wird bis zum Ablauf der Frist nach § 46 Abs. 1 GwG${ende ? ` (${datumDe(ende)})` : ""} angehalten.` : "",
    "Die Beteiligten werden über die Meldung nicht informiert (§ 47 Abs. 1 GwG).",
  ].filter(Boolean).join(" ");
}
function indikatorenZeigen() {
  if (!z.indManuell) z.indikatoren = indikatorVorschlag(z.gruende, { eilig: v("eilfall") === "ja", nachmeldung: !!v("vormeldung"), verdacht: !!v("verdacht") });
  const ziel = $("#indikatoren");
  ziel.replaceChildren();
  for (const [code, text] of Object.entries(INDIKATOREN)) {
    const cb = el("input", { type: "checkbox", checked: z.indikatoren.has(code) });
    cb.addEventListener("change", () => { z.indManuell = true; cb.checked ? z.indikatoren.add(code) : z.indikatoren.delete(code); });
    const zeile = el("label", {}, cb, el("span", {}, `${code} – ${text}`));
    if (!z.indikatoren.has(code) && !/^(A1000|A1001|A4000|B2101|B2104|B1305|B1304|C1015|D1014|D1019|D1020|B2401)$/.test(code)) zeile.classList.add("selten");
    ziel.append(zeile);
  }
}
function xmlErzeugen() {
  const { xml, fehler } = goamlXml(xmlDaten());
  $("#xml-meldung").textContent = fehler.length ? `Noch nicht vollständig: ${fehler.join("; ")}.` : "Datei ist vollständig. Bitte in goAML als Entwurf öffnen und prüfen.";
  $("#xml-meldung").className = fehler.length ? "meldung warnung" : "meldung erfolg";
  return fehler.length ? null : xml;
}

function fristZeigen() {
  const ende = fristEnde(v("meldedatum"), $("#land").value);
  $("#frist").textContent = ende ? `Frist § 46 Abs. 1 GwG: Ablauf des ${datumDe(ende)} (dritter Werktag nach Abgang der Meldung am ${datumDe(v("meldedatum"))}; Samstage und Feiertage zählen nicht). Vollzug danach nur, wenn die FIU oder die Staatsanwaltschaft ihn nicht untersagt hat.` : "";
  return ende;
}

function neu() {
  const ende = fristZeigen();
  indikatorenZeigen();
  const ziel = $("#bloecke");
  ziel.replaceChildren();
  const bl = blockTexte();
  for (const [titel, text, zaehlen] of bl) {
    const pre = el("pre", { text });
    const knopf = el("button", { type: "button", class: "klein", text: "Kopieren" });
    knopf.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(pre.textContent); knopf.textContent = "Kopiert ✓"; setTimeout(() => (knopf.textContent = "Kopieren"), 1500); } catch { meldung("Kopieren nicht möglich; bitte Text markieren und Strg+C.", "warnung"); }
    });
    const kopf = el("div", { class: "block-kopf" }, el("h3", { text: titel }), knopf);
    const box = el("div", { class: "block" }, kopf, pre);
    if (zaehlen) {
      const n = text.length;
      box.append(el("p", { class: `zaehler${n > 4000 ? " zu-lang" : ""}`, text: `${n.toLocaleString("de-DE")} Zeichen${n > 4000 ? " – sehr lang; ggf. kürzen und Einzelheiten in die Anlagen" : ""}` }));
    }
    ziel.append(box);
  }
  // Druckfassung
  const d = $("#druck");
  d.replaceChildren(
    el("h1", { text: "Entwurf Verdachtsmeldung (§ 43 GwG) – nur für die Akte" }),
    el("p", { class: "klein", text: `${v("notar")}${v("amtssitz") ? `, ${v("amtssitz")}` : ""} · ${v("aktenzeichen")} · erstellt am ${datumDe(heuteIso())}${ende ? ` · Frist § 46 GwG bis ${datumDe(ende)}` : ""}` }),
    ...bl.flatMap(([t, x]) => [el("h2", { text: t }), el("pre", { text: x })]),
    el("p", { class: "klein", text: "Abgabe über goAML durch den Notar. Den Beteiligten nicht mitteilen (§ 47 GwG)." }),
  );
  z.text = bl.map(([t, x]) => `${t.toUpperCase()}\n${x}`).join("\n\n");
}

// ---------- Ereignisse ----------
async function laden(datei) {
  meldung(`Lese ${datei.name} …`);
  try {
    const text = await dateiLesen(datei);
    if (text.replace(/\s/g, "").length < 200) { meldung("Im Dokument wurde kaum Text gefunden (Scan ohne Texterkennung?). Bitte Text einfügen oder ohne Vertrag ausfüllen.", "warnung"); return; }
    z.datei = datei.name;
    uebernehmen(text);
  } catch (e) { meldung(e.message || "Die Datei konnte nicht gelesen werden.", "fehler"); }
}

$("#datei").addEventListener("change", (e) => e.target.files[0] && laden(e.target.files[0]));
const ablage = $("#ablage");
ablage.addEventListener("dragover", (e) => { e.preventDefault(); ablage.classList.add("ueber"); });
ablage.addEventListener("dragleave", () => ablage.classList.remove("ueber"));
ablage.addEventListener("drop", (e) => { e.preventDefault(); ablage.classList.remove("ueber"); e.dataTransfer.files[0] && laden(e.dataTransfer.files[0]); });
$("#text-pruefen").addEventListener("click", () => { z.datei = ""; uebernehmen($("#eingabe").value); });
$("#leer-start").addEventListener("click", () => { z.datei = ""; uebernehmen(""); });
$("#person-neu").addEventListener("click", () => { z.personen.push(personAus({ art: "Person", name: "", rolle: "" })); personenZeigen(); neu(); });
$("#zahlung-neu").addEventListener("click", () => { z.zahlungen.push({ verfahren: "Überweisung", betrag: "" }); zahlungenZeigen(); neu(); });
for (const inp of document.querySelectorAll("#formular input:not([data-merken]), #formular textarea, #formular select")) {
  if (inp.closest("#personen, #zahlungen, #gruende, #anlagen")) continue;
  inp.addEventListener("input", neu);
  inp.addEventListener("change", neu);
}
for (const inp of document.querySelectorAll("[data-merken]")) {
  inp.value = merken(inp.id);
  inp.addEventListener("input", () => { merken(inp.id, inp.value); neu(); });
}
$("#drucken").addEventListener("click", () => { neu(); window.print(); });
$("#speichern").addEventListener("click", () => {
  neu();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + z.text], { type: "text/plain;charset=utf-8" }));
  a.download = `Verdachtsmeldung ${(v("uvz") || "Entwurf").replace(/[\\/:*?"<>|]/g, "-")}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("#alles-kopieren").addEventListener("click", async () => {
  neu();
  try { await navigator.clipboard.writeText(z.text); meldung("Gesamter Entwurf in die Zwischenablage kopiert.", "erfolg"); } catch { meldung("Kopieren nicht möglich; bitte „Als Textdatei speichern“ verwenden.", "warnung"); }
});

// Aus der Geldwäscheprüfung übergebener Vertragstext (gleicher Tab, nur für diesen Aufruf)
try {
  const t = sessionStorage.getItem("gw-vertragstext");
  if (t) { sessionStorage.removeItem("gw-vertragstext"); z.datei = sessionStorage.getItem("gw-dateiname") || "Vertrag aus der Geldwäscheprüfung"; sessionStorage.removeItem("gw-dateiname"); uebernehmen(t); }
} catch { /* nichts */ }

$("#xml-speichern").addEventListener("click", () => {
  neu();
  const xml = xmlErzeugen();
  if (!xml) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([xml], { type: "application/xml;charset=utf-8" }));
  a.download = `goAML Verdachtsmeldung ${(v("uvz") || "Entwurf").replace(/[\\/:*?"<>|]/g, "-")}.xml`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("#xml-kopieren").addEventListener("click", async () => {
  neu();
  const { xml } = goamlXml(xmlDaten());
  try { await navigator.clipboard.writeText(xml); $("#xml-meldung").textContent = "XML kopiert. In goAML unter „XML-Schema Validator“ einfügen und „Prüfen“ klicken."; } catch { meldung("Kopieren nicht möglich.", "warnung"); }
});
$("#alle-codes").addEventListener("change", (e) => $("#indikatoren").classList.toggle("alle", e.target.checked));
