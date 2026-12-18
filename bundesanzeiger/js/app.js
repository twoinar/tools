// Oberfläche „Bundesanzeiger: Liquidation und Kapitalherabsetzung“. Liest die Dateien im Browser, nichts verlässt den PC.
import * as pdfjs from "../vendor/pdf.min.mjs";
import { euro, anschriftZerlegen } from "./basis.js";
import {
  auslesen, dokumentArt, leer, pruefen, FORMEN, ANLAESSE, textVorschlag, unterzeichnerVorschlag, firmaAnzeige,
  sperrjahrEnde, datumText, zahlText, terminVorschlag,
} from "./bekanntmachung.js";
import { ausfuellenUrl } from "./ausfuellen.js";
import { lesezeichenUrl } from "./lesezeichen.js";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdf.worker.min.mjs", import.meta.url).href;

const VERSION = "1.5";
const $ = (s) => document.querySelector(s);
const zustand = { dokumente: [], d: null };
const DOKUMENTARTEN = { beschluss: "Beschluss", anmeldung: "Registeranmeldung", eintragung: "Registerausdruck / Eintragung", sonstiges: "sonstiges Dokument" };

function meldung(text, art = "") {
  const el = $("#meldung");
  el.textContent = text;
  el.className = `meldung ${art}`;
}

// ---------- Dateien lesen ----------
async function pdfText(buffer) {
  const doc = await pdfjs.getDocument({ data: buffer, isEvalSupported: false, disableFontFace: true, verbosity: 0 }).promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const inhalt = await (await doc.getPage(i)).getTextContent();
    for (const item of inhalt.items) text += item.str + (item.hasEOL ? "\n" : "");
    text += "\n";
  }
  await doc.destroy();
  return text;
}

async function docxText(buffer) {
  const zip = await window.JSZip.loadAsync(buffer);
  const datei = zip.file("word/document.xml");
  if (!datei) throw new Error("keine Word-Datei");
  const xml = new DOMParser().parseFromString(await datei.async("string"), "application/xml");
  const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const absaetze = [];
  for (const p of xml.getElementsByTagNameNS(W, "p")) {
    let s = "";
    for (const el of p.getElementsByTagNameNS(W, "*")) {
      if (el.localName === "t") s += el.textContent;
      else if (el.localName === "tab") s += " ";
      else if (el.localName === "br") s += "\n";
    }
    absaetze.push(s);
  }
  return absaetze.join("\n");
}

async function dateiText(datei) {
  const name = datei.name.toLowerCase();
  const buffer = await datei.arrayBuffer();
  if (name.endsWith(".pdf")) return pdfText(buffer);
  if (name.endsWith(".docx")) return docxText(buffer);
  if (name.endsWith(".txt")) return new TextDecoder("utf-8").decode(buffer);
  throw new Error(`${datei.name}: Dateityp wird nicht unterstützt (PDF, Word .docx oder Text).`);
}

async function laden(dateien) {
  const neue = [];
  for (const datei of dateien) {
    try {
      if (datei.name.toLowerCase().endsWith(".json")) {
        const j = JSON.parse(await datei.text());
        if (!j.d || !j.werkzeug?.startsWith("Bundesanzeiger")) throw new Error(`${datei.name} ist keine gespeicherte Bundesanzeiger-Datei.`);
        zustand.d = { ...leer(), ...j.d };
        zustand.dokumente = (j.dokumente || []).map((x) => ({ ...x, text: "" }));
        continue;
      }
      meldung(`Lese ${datei.name} …`);
      const text = await dateiText(datei);
      if (text.replace(/\s/g, "").length < 100) throw new Error(`${datei.name}: kaum Text gefunden – ist es ein reiner Scan? Bitte die PDF mit Text (aus ARNOtop/Word) verwenden.`);
      neue.push({ name: datei.name, art: dokumentArt(text), text });
    } catch (e) {
      meldung(e.message || `${datei.name} konnte nicht gelesen werden.`, "fehler");
      return;
    }
  }
  if (neue.length) {
    const alt = zustand.d;
    zustand.dokumente.push(...neue);
    const n = auslesen(zustand.dokumente.filter((x) => x.text));
    if (alt) {
      // Fortsetzen: nur leere Felder ergänzen, eigene Änderungen bleiben
      for (const [k, v] of Object.entries(n)) {
        const leerWert = alt[k] === "" || alt[k] === 0 || alt[k] == null || (Array.isArray(alt[k]) && !alt[k].length);
        if (leerWert && k !== "hinweise") alt[k] = v;
      }
      zustand.d = alt;
    } else zustand.d = n;
  }
  if (!zustand.d) return;
  anzeigen();
  const fehlt = fehlende().length;
  meldung(fehlt ? `Ausgelesen. ${fehlt} Angabe(n) fehlen noch – gelb markiert.` : "Ausgelesen. Alle Angaben vorhanden – bitte trotzdem kurz prüfen.", fehlt ? "warnung" : "erfolg");
}

// ---------- Anzeige ----------
function el(tag, attrs = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kinder) if (k != null) e.append(k);
  return e;
}

function fehlende() {
  const d = zustand.d;
  const f = [];
  for (const k of ["firma", "sitz", "registergericht", "registernummer"]) if (!String(d[k] || "").trim()) f.push(k);
  if (d.anlass === "liquidation" && !d.liquidatoren.some((p) => p.nachname)) f.push("liquidatoren");
  if (d.anlass === "herabsetzung") for (const k of ["kapitalAlt", "herabsetzung", "kapitalNeu", "beschlussdatum"]) if (!d[k]) f.push(k);
  return f;
}

// Text und Unterzeichner folgen den Angaben, solange sie nicht von Hand geändert wurden
function vorschlaege() {
  const d = zustand.d;
  if (!d.terminEigen) { d.termin = terminVorschlag(d); $("#termin").value = d.termin; }
  if (!d.textEigen) { d.text = textVorschlag(d); $("#text").value = d.text; }
  if (!d.unterzEigen) { d.unterzeichner = unterzeichnerVorschlag(d); $("#unterzeichner").value = d.unterzeichner; }
}

function geaendert() {
  pruefen(zustand.d);
  $("#hinweise").replaceChildren(...zustand.d.hinweise.map((h) => el("p", { class: "hinweis", text: h })));
  vorschlaege();
  datenblatt();
}

function anzeigen() {
  const d = zustand.d;
  $("#bereich").hidden = false;
  $("#dokumente").replaceChildren(...zustand.dokumente.map((x) => el("li", {}, el("span", { class: "art", text: DOKUMENTARTEN[x.art] || x.art }), x.name)));
  const an = $("#anlass");
  an.replaceChildren(...Object.entries(ANLAESSE).map(([k, v]) => el("option", { value: k, text: v, selected: k === d.anlass })));
  an.onchange = () => { d.anlass = an.value; teile(); geaendert(); };
  const fw = $("#form");
  fw.replaceChildren(...Object.entries(FORMEN).map(([k, v]) => el("option", { value: k, text: v.name, selected: k === d.form })));
  fw.onchange = () => { d.form = fw.value; liquidatorenZeigen(); geaendert(); };
  for (const i of document.querySelectorAll("[data-feld]")) {
    const f = i.dataset.feld;
    i.value = d[f] ?? "";
    const markieren = () => i.classList.toggle("leer", !i.value.trim() && !i.dataset.optional);
    markieren();
    i.oninput = () => { d[f] = i.value; markieren(); geaendert(); };
  }
  const kap = [["#kap-alt", "kapitalAlt"], ["#kap-um", "herabsetzung"], ["#kap-neu", "kapitalNeu"]];
  for (const [sel, k] of kap) {
    const i = $(sel);
    i.value = d[k] ? zahlText(d[k]) : "";
    i.classList.toggle("leer", !d[k]);
    i.oninput = () => {
      d[k] = euro(i.value) || 0;
      i.classList.toggle("leer", !d[k]);
      // dritten Betrag mitrechnen, wenn zwei bekannt sind
      if (k !== "kapitalNeu" && d.kapitalAlt && d.herabsetzung) { d.kapitalNeu = d.kapitalAlt - d.herabsetzung; $("#kap-neu").value = zahlText(d.kapitalNeu); $("#kap-neu").classList.remove("leer"); }
      else if (k === "kapitalNeu" && d.kapitalAlt && d.kapitalNeu) { d.herabsetzung = d.kapitalAlt - d.kapitalNeu; $("#kap-um").value = zahlText(d.herabsetzung); $("#kap-um").classList.remove("leer"); }
      geaendert();
    };
  }
  const v = $("#vereinfacht");
  v.checked = !!d.vereinfacht;
  v.onchange = () => { d.vereinfacht = v.checked; geaendert(); };
  const nn = $("#namen-nennen");
  nn.checked = !!d.namenNennen;
  nn.onchange = () => { d.namenNennen = nn.checked; geaendert(); };
  const te = $("#termin");
  te.value = d.termin || "";
  te.oninput = () => { d.termin = te.value; d.terminEigen = true; datenblatt(); };
  const t = $("#text");
  t.value = d.text || "";
  t.oninput = () => { d.text = t.value; d.textEigen = true; datenblatt(); };
  const u = $("#unterzeichner");
  u.value = d.unterzeichner || "";
  u.oninput = () => { d.unterzeichner = u.value; d.unterzEigen = true; datenblatt(); };
  teile();
  liquidatorenZeigen();
  geaendert();
}

function teile() {
  const d = zustand.d;
  $("#teil-liquidation").hidden = d.anlass !== "liquidation";
  $("#teil-herabsetzung").hidden = d.anlass !== "herabsetzung";
}

function liquidatorenZeigen() {
  const d = zustand.d;
  const wort = d.form === "ag" ? "Abwickler" : "Liquidator";
  $("#teil-liquidation legend").textContent = `${wort}en`;
  $("#liq-neu").textContent = `+ ${wort}`;
  $("#liquidatoren").replaceChildren(...d.liquidatoren.map((p, i) => {
    const feld = (k, ph, cls = "") => {
      const e = el("input", { value: p[k] || "", placeholder: ph, class: cls });
      e.classList.toggle("leer", k === "nachname" && !p[k]);
      e.oninput = () => { p[k] = e.value; if (k === "nachname") e.classList.toggle("leer", !e.value); geaendert(); };
      return e;
    };
    const anrede = el("select", {}, ...["", "Herr", "Frau"].map((a) => el("option", { value: a, text: a || "–", selected: (p.anrede || "") === a })));
    anrede.onchange = () => { p.anrede = anrede.value; geaendert(); };
    return el("div", { class: "zeile" }, anrede, feld("vorname", "Vorname"), feld("nachname", "Nachname"), feld("wohnort", "Wohnort"), feld("anschrift", "Anschrift (Rechnungsversand)"),
      el("button", { type: "button", class: "klein", text: "✕", title: "entfernen", onclick: () => { d.liquidatoren.splice(i, 1); liquidatorenZeigen(); geaendert(); } }));
  }));
}

function lesezeichenDaten() {
  const d = zustand.d;
  const a = anschriftZerlegen(d.geschaeftsanschrift);
  return {
    marke: "BANZ-AUSFUELLEN-1", firma: d.firma, firmaAnzeige: firmaAnzeige(d), sitz: d.sitz, rechtsform: FORMEN[d.form].name,
    registergericht: d.registergericht, registerart: d.registerart, registernummer: d.registernummer,
    register: [d.registerart, d.registernummer].filter(Boolean).join(" "),
    strasse: a.strasse, hausnummer: a.hausnummer, plz: a.plz, ort: a.ort, text: d.text, unterzeichner: d.unterzeichner,
    uvz: d.uvz, termin: datumText(d.termin), versand: versandAn(d),
    anlassText: d.anlass === "liquidation" ? "Liquidation" : "Kapitalherabsetzung",
    kategorie: { gmbh: "6-9", ug: "6-9", ag: "6-7", eg: "6-10" }[d.form], bereich: FORMEN[d.form].rubrik,
  };
}

async function kopieren(text, knopf) {
  try { await navigator.clipboard.writeText(text); } catch {
    const ta = el("textarea", {}); ta.value = text; document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
  }
  if (knopf) { const alt = knopf.textContent; knopf.textContent = "Kopiert ✓"; knopf.classList.add("kopiert"); setTimeout(() => { knopf.textContent = alt; knopf.classList.remove("kopiert"); }, 1500); }
}

// Abweichende Adresse für den Rechnungsversand: Liquidator mit Anschrift (aus dem Beglaubigungsvermerk)
function versandAn(d) {
  if (d.anlass !== "liquidation") return null;
  const p = (d.liquidatoren || []).find((x) => x.nachname && x.anschrift);
  if (!p) return null;
  return { anrede: p.anrede, vorname: p.vorname, nachname: p.nachname, ...anschriftZerlegen(p.anschrift) };
}
function versandText(d) {
  const v = versandAn(d);
  return v ? `${[v.anrede, v.vorname, v.nachname].filter(Boolean).join(" ")}, ${[v.strasse, v.hausnummer].filter(Boolean).join(" ")}, ${v.plz} ${v.ort}` : "";
}

function datenblatt() {
  const d = zustand.d;
  const F = FORMEN[d.form];
  const a = anschriftZerlegen(d.geschaeftsanschrift);
  const keinAufruf = d.anlass === "herabsetzung" && (d.vereinfacht || d.form === "ag" || d.form === "eg");
  const art = d.anlass === "liquidation" ? "Liquidation (Gläubigeraufruf)" : "Kapitalherabsetzung";
  $("#weg").replaceChildren(keinAufruf
    ? el("strong", { text: "Nach den Hinweisen oben ist hier voraussichtlich keine Veröffentlichung im Bundesanzeiger nötig. Bitte prüfen." })
    : el("span", {}, "Weg auf der Publikations-Plattform: ", el("strong", { text: `Kunde anlegen (Kennzeichen = UVZ) › Veröffentlichen › Kunde wählen › ${F.rubrik} › Eine neue Veröffentlichung › ${art}` }), ". Ist die Gesellschaft dort noch nicht angelegt, die Angaben unten verwenden."));
  const zeilen = [
    ["Firma", d.firma], ["Firma mit Zusatz", firmaAnzeige(d) !== d.firma ? firmaAnzeige(d) : ""], ["Rechtsform", F.name], ["Sitz", d.sitz],
    ["Registergericht", d.registergericht ? `Amtsgericht ${d.registergericht}` : ""], ["Register", [d.registerart, d.registernummer].filter(Boolean).join(" ")],
    ["Straße / Hausnummer", [a.strasse, a.hausnummer].filter(Boolean).join(" ")], ["PLZ / Ort", [a.plz, a.ort].filter(Boolean).join(" ")],
    ["Beschluss vom", datumText(d.beschlussdatum)], ["Kennzeichen / Ihr Zeichen (UVZ)", d.uvz],
    ["Termin", d.termin ? `${datumText(d.termin)} (Auswahl eines Termins)` : "übliche Bearbeitungszeit"], ["Text", d.text], ["Unterzeichner", d.unterzeichner],
    ["Rechnung versenden an (Liquidator)", versandText(d)],
  ];
  const pflicht = ["Firma", "Sitz", "Registergericht", "Register", "Kennzeichen / Ihr Zeichen (UVZ)", "Text"];
  const tabelle = el("table", {}, ...zeilen.filter(([k, v]) => v || pflicht.includes(k)).map(([k, v]) => {
    const knopf = el("button", { type: "button", class: "klein", text: "Kopieren" });
    knopf.onclick = () => kopieren(v, knopf);
    return el("tr", {}, el("td", { text: k }), el("td", { class: `wert${v ? "" : " fehlt"}`, text: v || "fehlt" }), el("td", { class: "knopf-zelle" }, v ? knopf : null));
  }));
  $("#datenblatt").replaceChildren(el("div", { class: "blatt" }, el("h3", { text: `${ANLAESSE[d.anlass]} – ${firmaAnzeige(d) || "Gesellschaft"}` }), tabelle));
  $("#druck-kopf").textContent = `Bundesanzeiger – ${ANLAESSE[d.anlass]}${d.uvz ? ` – UVZ ${d.uvz}` : ""}`;
  // Sperrjahr
  const ende = sperrjahrEnde(d.veroeffentlicht);
  const s = $("#sperrjahr");
  s.hidden = !ende;
  if (ende) {
    s.textContent = d.anlass === "liquidation"
      ? `Sperrjahr (§ 73 GmbHG): Das Vermögen darf frühestens am ${datumText(ende)} verteilt werden; danach Schluss der Liquidation und Löschung anmelden.`
      : `Sperrjahr (§ 58 Abs. 1 Nr. 3 GmbHG): Die Herabsetzung darf frühestens am ${datumText(ende)} zum Handelsregister angemeldet werden.`;
  }
  $("#ics").disabled = !ende;
}

function ics() {
  const d = zustand.d;
  const ende = sperrjahrEnde(d.veroeffentlicht).replace(/-/g, "");
  const tagDanach = new Date(Date.UTC(+ende.slice(0, 4), +ende.slice(4, 6) - 1, +ende.slice(6) + 1)).toISOString().slice(0, 10).replace(/-/g, "");
  const was = d.anlass === "liquidation" ? "Sperrjahr abgelaufen: Verteilung/Löschung" : "Sperrjahr abgelaufen: Kapitalherabsetzung anmelden";
  const esc = (s) => String(s).replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const inhalt = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Notariat//Bundesanzeiger-Tool//DE", "BEGIN:VEVENT",
    `UID:${Date.now()}-banz@notariat`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${ende}`, `DTEND;VALUE=DATE:${tagDanach}`,
    `SUMMARY:${esc(`${was} – ${firmaAnzeige(d)}${d.uvz ? ` (UVZ ${d.uvz})` : ""}`)}`,
    `DESCRIPTION:${esc(`Veröffentlicht im Bundesanzeiger am ${datumText(d.veroeffentlicht)}.`)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  speichernAls(new Blob([inhalt], { type: "text/calendar" }), `${dateiname()} Sperrjahr.ics`);
}

function dateiname() {
  const d = zustand.d;
  return [d.uvz ? d.uvz.replace("/", "-") : "", d.firma || "Gesellschaft"].filter(Boolean).join(" ").replace(/[\\/:*?"<>|]/g, "");
}
function speichernAls(blob, name) {
  const a = el("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- Start ----------
$("#version").textContent = `Version ${VERSION}`;
$("#lesezeichen-ausfuellen").href = ausfuellenUrl();
$("#lesezeichen").href = lesezeichenUrl();
for (const a of document.querySelectorAll("a.lesezeichen")) a.addEventListener("click", (e) => { e.preventDefault(); meldung("Bitte das Lesezeichen in die Lesezeichenleiste ziehen – hier anklicken bewirkt nichts.", "warnung"); });
$("#datei").addEventListener("change", (e) => { laden([...e.target.files]); e.target.value = ""; });
const ablage = $("#ablage");
ablage.addEventListener("dragover", (e) => { e.preventDefault(); ablage.classList.add("ueber"); });
ablage.addEventListener("dragleave", () => ablage.classList.remove("ueber"));
ablage.addEventListener("drop", (e) => { e.preventDefault(); ablage.classList.remove("ueber"); laden([...e.dataTransfer.files]); });
$("#ohne").addEventListener("click", () => { zustand.d = { ...leer(), anlass: "liquidation", liquidatoren: [{ anrede: "", vorname: "", nachname: "", wohnort: "", anschrift: "" }] }; anzeigen(); });
$("#liq-neu").addEventListener("click", () => { zustand.d.liquidatoren.push({ anrede: "", vorname: "", nachname: "", wohnort: "", anschrift: "" }); liquidatorenZeigen(); geaendert(); });
$("#text-neu").addEventListener("click", () => { zustand.d.textEigen = false; zustand.d.unterzEigen = false; vorschlaege(); datenblatt(); });
$("#text-kopieren").addEventListener("click", (e) => kopieren(zustand.d.text, e.target));
$("#unterz-kopieren").addEventListener("click", (e) => kopieren(zustand.d.unterzeichner, e.target));
$("#lz-daten").addEventListener("click", (e) => kopieren(JSON.stringify(lesezeichenDaten()), e.target));
$("#ics").addEventListener("click", ics);
$("#drucken").addEventListener("click", () => print());
$("#speichern").addEventListener("click", () => {
  const j = { werkzeug: `Bundesanzeiger ${VERSION}`, gespeichert: new Date().toISOString(), d: zustand.d, dokumente: zustand.dokumente.map(({ name, art }) => ({ name, art })) };
  speichernAls(new Blob([JSON.stringify(j, null, 1)], { type: "application/json" }), `${dateiname()} Bundesanzeiger.json`);
});
