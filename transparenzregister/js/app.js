// Oberfläche „Transparenzregister nach Gründung“ (alle Rechtsformen). Liest die Dateien im Browser, nichts verlässt den PC.
import * as pdfjs from "../vendor/pdf.min.mjs";
import { auslesen, dokumentArt, berechtigteErmitteln, zahlText, euro, anschriftZerlegen, FORMEN } from "./auslesen.js";
import { ausfuellenUrl } from "./ausfuellen.js";
import { lesezeichenUrl } from "./lesezeichen.js";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdf.worker.min.mjs", import.meta.url).href;

const VERSION = "2.0";
const $ = (s) => document.querySelector(s);
const zustand = { dokumente: [], d: null, bearbeitet: false, pdf: null };

const ARTEN = {
  anteile: "Halten von Kapitalanteilen",
  stimmrechte: "Kontrolle von Stimmrechten",
  sonstig: "Kontrolle auf sonstige Weise",
  fiktiv: "Fiktiver wirtschaftlich Berechtigter (gesetzlicher Vertreter, § 3 Abs. 2 Satz 5 GwG)",
};
const DOKUMENTARTEN = { gruendung: "Gründungsurkunde", anmeldung: "Registeranmeldung", eintragung: "Eintragung / Registerausdruck", sonstiges: "sonstiges Dokument" };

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
        if (!j.d || !j.werkzeug?.startsWith("Transparenzregister")) throw new Error(`${datei.name} ist keine gespeicherte Transparenzregister-Datei.`);
        zustand.d = j.d;
        zustand.dokumente = (j.dokumente || []).map((x) => ({ ...x, text: "" }));
        zustand.bearbeitet = true;
        continue;
      }
      meldung(`Lese ${datei.name} …`);
      const text = await dateiText(datei);
      if (text.replace(/\s/g, "").length < 200) throw new Error(`${datei.name}: kaum Text gefunden – ist es ein reiner Scan? Bitte die PDF mit Text (aus ARNOtop/Word) verwenden.`);
      const art = dokumentArt(text);
      neue.push({ name: datei.name, art, text });
      // Gründungsurkunde als PDF merken: das Lesezeichen lädt sie im Register selbst hoch
      if (art === "gruendung" && datei.name.toLowerCase().endsWith(".pdf") && !zustand.pdf) zustand.pdf = datei;
    } catch (e) {
      meldung(e.message || `${datei.name} konnte nicht gelesen werden.`, "fehler");
      return;
    }
  }
  if (zustand.bearbeitet && zustand.d && neue.length) {
    // Arbeit fortsetzen: aus neuen Dokumenten (z. B. Eintragungsnachricht) nur leere Felder ergänzen
    const n = auslesen(neue);
    for (const k of ["firma", "sitz", "geschaeftsanschrift", "registergericht", "registernummer", "registerzusatz", "uvz"]) {
      if (!zustand.d[k] && n[k]) zustand.d[k] = n[k];
    }
    zustand.dokumente.push(...neue);
  } else if (neue.length) {
    zustand.dokumente.push(...neue);
    zustand.d = auslesen(zustand.dokumente.filter((x) => x.text));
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

function geaendert() {
  zustand.bearbeitet = true;
  datenblatt();
}

function eingabe(obj, feld, attrs = {}) {
  const i = el("input", { ...attrs, value: obj[feld] ?? "" });
  const markieren = () => i.classList.toggle("leer", !String(i.value).trim() && !attrs.optional);
  markieren();
  i.addEventListener("input", () => {
    obj[feld] = attrs.type === "number" ? (i.value === "" ? "" : Number(i.value)) : i.value;
    markieren();
    geaendert();
  });
  return i;
}

function anzeigen() {
  const d = zustand.d;
  $("#bereich").hidden = false;
  const liste = $("#dokumente");
  liste.replaceChildren(...zustand.dokumente.map((x) => el("li", {}, el("span", { class: "art", text: DOKUMENTARTEN[x.art] || x.art }), x.name,
    zustand.pdf && x.name === zustand.pdf.name ? " – wird vom Lesezeichen im Register hochgeladen" : "")));

  $("#hinweise").replaceChildren(...(d.hinweise || []).map((h) => el("p", { class: "hinweis", text: h })));

  for (const i of document.querySelectorAll("[data-feld]")) {
    const f = i.dataset.feld;
    i.value = d[f] ?? "";
    const optional = ["registernummer", "uvz", "registergericht", "registerart"].includes(f);
    i.classList.toggle("leer", !i.value.trim() && !optional);
    i.oninput = () => { d[f] = i.value; i.classList.toggle("leer", !i.value.trim() && !optional); geaendert(); };
  }
  if (!d.form || !FORMEN[d.form]) d.form = /UG\s*\(/.test(d.firma) ? "ug" : "gmbh";
  const fw = $("#form");
  fw.replaceChildren(...Object.entries(FORMEN).map(([k, v]) => el("option", { value: k, text: v.name, selected: k === d.form })));
  fw.onchange = () => { d.form = fw.value; d.rechtsform = FORMEN[d.form].name; formTexte(); geaendert(); };
  formTexte();
  const sk = $("#stammkapital");
  sk.value = d.stammkapital ? zahlText(d.stammkapital) : "";
  sk.oninput = () => { d.stammkapital = euro(sk.value) || 0; prozenteNeu(); };

  anteileZeigen();
  berechtigteZeigen();
  datenblatt();
}

// Spaltenkopf und Bezugsgröße passend zur Rechtsform
function formTexte() {
  const f = zustand.d.form;
  $("#einheit").textContent = FORMEN[f]?.einheit || "Anteil";
  $("#bezug-text").textContent = ["gmbh", "ug"].includes(f) ? "Stammkapital (€)" : ["ag", "se", "kgaa"].includes(f) ? "Aktien insgesamt (Stück)" : "Bezugsgröße";
}

function prozenteNeu() {
  const d = zustand.d;
  const kap = d.stammkapital || d.anteile.reduce((s, a) => s + (Number(a.betrag) || 0), 0);
  for (const a of d.anteile) a.prozent = kap ? Math.ceil(((Number(a.betrag) || 0) / kap) * 10000 - 1e-9) / 100 : 0;
  for (const z of document.querySelectorAll("#anteile tbody tr")) {
    const a = d.anteile[z.dataset.i];
    if (a) z.querySelector(".prozent").textContent = `${zahlText(a.prozent)} %`;
  }
  geaendert();
}

function anteileZeigen() {
  const d = zustand.d;
  const tbody = $("#anteile tbody");
  tbody.replaceChildren(...d.anteile.map((a, i) => {
    const name = el("input", { value: a.name || "" });
    name.oninput = () => { a.name = name.value; geaendert(); };
    const betrag = el("input", { value: a.betrag ? zahlText(a.betrag) : "", class: "kurz", inputmode: "decimal" });
    betrag.oninput = () => { a.betrag = euro(betrag.value) || 0; prozenteNeu(); };
    const art = el("select", {},
      el("option", { value: "person", text: "natürliche Person", selected: a.art === "person" }),
      el("option", { value: "gesellschaft", text: "Gesellschaft (mittelbar prüfen)", selected: a.art === "gesellschaft" }));
    art.onchange = () => { a.art = art.value; geaendert(); };
    const weg = el("button", { type: "button", class: "klein", text: "✕", title: "Zeile entfernen", onclick: () => { d.anteile.splice(i, 1); anteileZeigen(); prozenteNeu(); } });
    return el("tr", { "data-i": i },
      el("td", {}, name, art),
      el("td", {}, betrag),
      el("td", { class: "prozent", text: `${zahlText(a.prozent || 0)} %` }),
      el("td", {}, weg));
  }));
}

function leererBerechtigter() {
  return { anrede: "", titel: "", vorname: "", nachname: "", geburtsdatum: "", wohnort: "", wohnsitzland: "Deutschland", staatsangehoerigkeit: "", art: "anteile", unmittelbar: true, kapital: "", stimmrechte: "", sonstiges: "" };
}

function berechtigteZeigen() {
  const d = zustand.d;
  const box = $("#berechtigte");
  if (!d.berechtigte.length) {
    box.replaceChildren(el("p", { class: "hinweis", text: "Noch kein wirtschaftlich Berechtigter erkannt. Bitte hinzufügen." }));
    return;
  }
  box.replaceChildren(...d.berechtigte.map((b, i) => {
    const art = el("select", {}, ...Object.entries(ARTEN).map(([k, v]) => el("option", { value: k, text: v, selected: b.art === k })));
    art.onchange = () => { b.art = art.value; berechtigteZeigen(); geaendert(); };
    const weise = el("select", {},
      el("option", { value: "1", text: "unmittelbar", selected: b.unmittelbar !== false }),
      el("option", { value: "0", text: "mittelbar", selected: b.unmittelbar === false }));
    weise.onchange = () => { b.unmittelbar = weise.value === "1"; geaendert(); };
    const staat = eingabe(b, "staatsangehoerigkeit", { list: "staaten" });
    const deutsch = el("button", { type: "button", class: "klein", text: "Deutschland", onclick: () => { b.staatsangehoerigkeit = "Deutschland"; staat.value = "Deutschland"; staat.classList.remove("leer"); geaendert(); } });
    const fiktiv = b.art === "fiktiv";
    return el("div", { class: "wb" },
      el("div", { class: "wb-kopf" }, el("span", { text: `${i + 1}. ${[b.titel, b.vorname, b.nachname].filter(Boolean).join(" ") || "neu"}` }),
        el("button", { type: "button", class: "klein", text: "Entfernen", onclick: () => { d.berechtigte.splice(i, 1); berechtigteZeigen(); geaendert(); } })),
      el("div", { class: "raster" },
        el("label", {}, "Vorname(n)", eingabe(b, "vorname")),
        el("label", {}, "Nachname", eingabe(b, "nachname")),
        el("label", {}, "Titel", eingabe(b, "titel", { optional: true })),
        el("label", {}, "Geburtsdatum", eingabe(b, "geburtsdatum", { type: "date" })),
        el("label", {}, "Wohnort", eingabe(b, "wohnort")),
        el("label", {}, "Wohnsitzland", eingabe(b, "wohnsitzland", { list: "staaten" })),
        el("label", {}, el("span", {}, "Staatsangehörigkeit ", deutsch), staat),
        el("label", { class: "breit" }, "Art des wirtschaftlichen Interesses", art),
        fiktiv ? null : el("label", {}, "Beteiligung", weise),
        fiktiv ? null : el("label", {}, "Kapitalanteile in %", eingabe(b, "kapital", { type: "number", step: "0.01", optional: b.art !== "anteile" })),
        fiktiv ? null : el("label", {}, "Stimmrechte in %", eingabe(b, "stimmrechte", { type: "number", step: "0.01", optional: true })),
        b.art === "sonstig" || b.unmittelbar === false ? el("label", { class: "breit" }, "Erläuterung (z. B. Beteiligungskette, Treuhand, Stimmbindung)", eingabe(b, "sonstiges")) : null,
      ));
  }));
}

// ---------- Datenblatt ----------
function datumDeutsch(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso || "";
}

function zeilen(titel, paare) {
  const tbody = el("tbody");
  for (const [bez, wert, optional] of paare) {
    if (optional && !wert) continue;
    const w = String(wert ?? "").trim();
    const knopf = el("button", { type: "button", class: "klein", text: "Kopieren", disabled: !w });
    knopf.onclick = async () => {
      try { await navigator.clipboard.writeText(w); } catch {
        const t = el("textarea", {}, w); document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
      }
      document.querySelectorAll("button.kopiert").forEach((b) => { b.classList.remove("kopiert"); b.textContent = "Kopieren"; });
      knopf.classList.add("kopiert");
      knopf.textContent = "Kopiert ✓";
    };
    tbody.append(el("tr", {}, el("td", { text: bez }), el("td", { class: w ? "wert" : "wert fehlt", text: w || "fehlt" }), el("td", { class: "knopf-zelle" }, knopf)));
  }
  return el("div", { class: "blatt" }, el("h3", { text: titel }), el("table", {}, tbody));
}

function prozent(v) {
  return v === "" || v == null ? "" : zahlText(v);
}

function fiktivMitteilung(d) {
  return d.berechtigte.length > 0 && d.berechtigte.every((b) => b.art === "fiktiv");
}

function datenblatt() {
  const d = zustand.d;
  const adr = anschriftZerlegen(d.geschaeftsanschrift);
  const teile = [zeilen("Schritt 1 – Angaben zur Rechtseinheit", [
    ["Staat des Sitzes", "Deutschland"],
    ["Sitz", d.sitz],
    ["Rechtsform", d.rechtsform],
    ["Offizieller Name der Rechtseinheit", d.firma],
    ["Straße", adr.strasse],
    ["Hausnummer", adr.hausnummer],
    ["Postleitzahl", adr.plz],
    ["Ort", adr.ort],
    ["Staat", "Deutschland"],
    ["Registergericht", d.registergericht ? `Amtsgericht ${d.registergericht}` : "", true],
    ["Registernummer", d.registernummer ? `${d.registerart} ${d.registernummer}` : "", true],
  ]), zeilen("Schritt 3 – Zeitraum und Art", [
    ["Datum (von)", datumDeutsch(d.ab)],
    ["Art der wirtschaftlich Berechtigten", fiktivMitteilung(d) ? "Fiktiv wirtschaftlich Berechtigte" : "Tatsächlich wirtschaftlich Berechtigte"],
  ])];
  d.berechtigte.forEach((b, i) => {
    const fiktiv = b.art === "fiktiv";
    teile.push(zeilen(`Schritt 4 – Wirtschaftlich Berechtigter ${i + 1}: ${[b.vorname, b.nachname].filter(Boolean).join(" ")}`, [
      ["Titel", b.titel, true],
      ["Alle Vornamen", b.vorname],
      ["Nachname", b.nachname],
      ["Geburtsdatum", datumDeutsch(b.geburtsdatum)],
      ["Ort des Hauptwohnsitzes", b.wohnort],
      ["Wohnsitzland", b.wohnsitzland],
      ["Staatsangehörigkeit", b.staatsangehoerigkeit],
      ["Art", ARTEN[b.art] || b.art],
      ["Beteiligung", fiktiv ? "" : (b.unmittelbar === false ? "mittelbar" : "unmittelbar"), fiktiv],
      ["Umfang in Prozent", fiktiv ? "" : prozent(umfang(b)), true],
      ["Erläuterung", b.sonstiges, true],
    ]));
  });
  const kopf = el("p", { class: "nur-druck", text: `Transparenzregister – Datenblatt ${d.firma || ""}${d.uvz ? ` (Gründung UVZ ${d.uvz})` : ""}, erstellt ${new Date().toLocaleDateString("de-DE")}` });
  $("#datenblatt").replaceChildren(kopf, ...teile);
}

function umfang(b) {
  if (b.art === "stimmrechte") return b.stimmrechte;
  return b.kapital !== "" && b.kapital != null ? b.kapital : b.stimmrechte;
}

// Daten für das Lesezeichen „TR ausfüllen“ (Zwischenablage)
const ART_WAHL = {
  anteile: ["Kapitalanteile", "Kapitalanteil", "Anteil"],
  stimmrechte: ["Stimmrechte", "Stimmrecht"],
  sonstig: ["Kontrolle auf sonstige Weise", "sonstige Weise", "sonstig", "Kontrolle"],
  fiktiv: ["Geschäftsführer", "gesetzlicher Vertreter", "Vertreter"],
};
// Optionstexte der Auswahlliste „Rechtsform“ im Register (der erste Treffer gilt); "Sonstige" als Ausweg
const SONSTIGE = ["Sonstige Rechtsform", "Sonstige", "sonstig", "andere"];
const RECHTSFORM_WAHL = {
  gmbh: { wahl: ["Gesellschaft mit beschränkter Haftung", "GmbH"] },
  ug: { wahl: ["Unternehmergesellschaft", ...SONSTIGE], text: "Unternehmergesellschaft (haftungsbeschränkt)" },
  ag: { wahl: ["Aktiengesellschaft", "AG"] },
  se: { wahl: ["Europäische Aktiengesellschaft", "Europaeische Gesellschaft", "SE"] },
  kgaa: { wahl: ["Kommanditgesellschaft auf Aktien", "KGaA", ...SONSTIGE], text: "Kommanditgesellschaft auf Aktien" },
  kg: { wahl: ["Kommanditgesellschaft", "KG"] },
  gmbhcokg: { wahl: ["GmbH & Co. KG", "Kommanditgesellschaft", "KG"] },
  ohg: { wahl: ["Offene Handelsgesellschaft", "OHG", ...SONSTIGE], text: "Offene Handelsgesellschaft" },
  egbr: { wahl: ["eingetragene Gesellschaft bürgerlichen Rechts", "Gesellschaft bürgerlichen Rechts", "eGbR", "GbR", ...SONSTIGE], text: "eingetragene Gesellschaft bürgerlichen Rechts (eGbR)" },
  partg: { wahl: ["Partnerschaftsgesellschaft", "Partnerschaft", ...SONSTIGE], text: "Partnerschaftsgesellschaft" },
  eg: { wahl: ["eingetragene Genossenschaft", "Genossenschaft"] },
  ev: { wahl: ["eingetragener Verein", "Verein"] },
};
async function fuerLesezeichen() {
  const d = zustand.d;
  const adr = anschriftZerlegen(d.geschaeftsanschrift);
  const w = RECHTSFORM_WAHL[d.form] || RECHTSFORM_WAHL.gmbh;
  const daten = {
    marke: "TR-AUSFUELLEN-1", firma: d.firma, sitz: d.sitz, rechtsform: FORMEN[d.form]?.name || d.rechtsform,
    rechtsformWahl: w.wahl,
    // Kennt das Register die Rechtsform nicht (z. B. UG) → "Sonstige" wählen, Bezeichnung ins Zusatzfeld
    rechtsformText: w.text || "",
    ...adr, ab: datumDeutsch(d.ab), fiktiv: fiktivMitteilung(d),
    personen: d.berechtigte.map((b) => ({
      titel: b.titel, vorname: b.vorname, nachname: b.nachname, geburtsdatum: datumDeutsch(b.geburtsdatum),
      wohnort: b.wohnort, wohnsitzland: b.wohnsitzland, staatsangehoerigkeit: b.staatsangehoerigkeit,
      artWahl: ART_WAHL[b.art] || [], artText: ARTEN[b.art] || "", umfang: b.art === "fiktiv" ? "" : umfang(b),
      erlaeuterung: b.sonstiges || "",
    })),
  };
  if (zustand.pdf) {
    const bytes = new Uint8Array(await zustand.pdf.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    daten.pdf = { name: zustand.pdf.name, inhalt: btoa(bin) };
  }
  const text = JSON.stringify(daten);
  try { await navigator.clipboard.writeText(text); } catch {
    const t = el("textarea", {}, text); document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
  }
  meldung("Daten kopiert. Jetzt im Transparenzregister auf das Lesezeichen „TR ausfüllen“ klicken.", "erfolg");
  $("#meldung").scrollIntoView({ block: "center" });
}

function fehlende() {
  const d = zustand.d;
  const f = [];
  for (const k of ["firma", "sitz", "registergericht"]) if (!d[k]) f.push(k);
  if (!d.berechtigte.length) f.push("berechtigte");
  for (const b of d.berechtigte) for (const k of ["vorname", "nachname", "geburtsdatum", "wohnort", "wohnsitzland", "staatsangehoerigkeit"]) if (!b[k]) f.push(k);
  return f;
}

// ---------- Speichern / Drucken ----------
function speichern() {
  const d = zustand.d;
  const daten = {
    werkzeug: `Transparenzregister ${VERSION}`, gespeichert: new Date().toISOString(),
    dokumente: zustand.dokumente.map(({ name, art }) => ({ name, art })), d,
  };
  const blob = new Blob([JSON.stringify(daten, null, 1)], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: `${d.uvz ? d.uvz.replace("/", "-") + " " : ""}${(d.firma || "Gesellschaft").replace(/[\\/:*?"<>|]/g, "")} Transparenzregister.json` });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ---------- Start ----------
function staatenListe() {
  const staaten = ["Deutschland", "Polen", "Österreich", "Schweiz", "Niederlande", "Frankreich", "Italien", "Spanien", "Dänemark", "Tschechien", "Türkei", "Ukraine", "Russische Föderation", "Vereinigtes Königreich", "Vereinigte Staaten", "Belgien", "Luxemburg", "Schweden", "Rumänien", "Bulgarien", "Ungarn", "Griechenland", "Portugal", "Kroatien", "Litauen", "Vietnam", "China", "Syrien", "Indien"];
  document.body.append(el("datalist", { id: "staaten" }, ...staaten.map((s) => el("option", { value: s }))));
}

function start() {
  staatenListe();
  const ablage = $("#ablage");
  $("#datei").addEventListener("change", (e) => { laden([...e.target.files]); e.target.value = ""; });
  ablage.addEventListener("dragover", (e) => { e.preventDefault(); ablage.classList.add("ziel"); });
  ablage.addEventListener("dragleave", () => ablage.classList.remove("ziel"));
  ablage.addEventListener("drop", (e) => { e.preventDefault(); ablage.classList.remove("ziel"); laden([...e.dataTransfer.files]); });
  $("#anteil-neu").onclick = () => { zustand.d.anteile.push({ art: "person", name: "", betrag: 0, prozent: 0 }); anteileZeigen(); geaendert(); };
  $("#neu-ermitteln").onclick = () => {
    const d = zustand.d;
    // Namen der Anteilszeilen mit bekannten Personen verbinden
    for (const a of d.anteile) {
      if (a.art !== "person") continue;
      const p = (d.personen || []).find((x) => a.name && a.name.includes(x.nachname) && a.name.includes(x.vorname.split(" ")[0]));
      a.person = p || a.person || (() => { const t = a.name.trim().split(/\s+/); return { vorname: t.slice(0, -1).join(" "), nachname: t.at(-1) || "" }; })();
    }
    const { wb, hinweise } = berechtigteErmitteln(d);
    d.berechtigte = wb;
    d.hinweise = hinweise;
    anzeigen();
  };
  $("#wb-neu").onclick = () => { zustand.d.berechtigte.push(leererBerechtigter()); berechtigteZeigen(); geaendert(); };
  $("#speichern").onclick = speichern;
  $("#drucken").onclick = () => window.print();
  $("#lz-daten").onclick = fuerLesezeichen;
  const af = $("#lesezeichen-ausfuellen");
  af.href = ausfuellenUrl();
  af.addEventListener("click", (e) => { e.preventDefault(); meldung("Bitte den Knopf in die Lesezeichenleiste ziehen, nicht anklicken.", "warnung"); });
  const lz = $("#lesezeichen");
  lz.href = lesezeichenUrl();
  lz.addEventListener("click", (e) => { e.preventDefault(); meldung("Bitte den Knopf in die Lesezeichenleiste ziehen, nicht anklicken.", "warnung"); });
  const v = el("p", { class: "stand", text: `Version ${VERSION}` });
  document.body.append(v);
}

start();
