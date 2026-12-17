// Oberfläche „Anonymisieren für Claude“. Liest Dateien im Browser; nichts verlässt den PC (CSP connect-src 'none').
import * as pdfjs from "../vendor/pdf.min.mjs";
import { textPdf } from "./pdf.js";
import { erkennen, anwenden, zurueck, pruefhinweise, schluesselText, schluesselLesen, normalisieren, zaehlen, Register, KLAUDE_HINWEIS, PH_RE } from "./anonym.js";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdf.worker.min.mjs", import.meta.url).href;

const $ = (s) => document.querySelector(s);
const SPEICHER = "anonymisierung.zuordnungen";
const AUSNAHMEN = "anonymisierung.ausnahmen";
const TAGE = 30;
const z = { text: "", reg: null, datei: "", id: "", dateiSchluessel: null, ergebnis: "" };

function meldung(nr, text, art = "") {
  const el = $(`#meldung${nr}`);
  el.textContent = text;
  el.className = `meldung ${art}`;
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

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

async function zipXmlText(buffer, pfad, ns, absatzName) {
  const zip = await window.JSZip.loadAsync(buffer);
  const datei = zip.file(pfad);
  if (!datei) throw new Error("Datei nicht lesbar");
  const xml = new DOMParser().parseFromString(await datei.async("string"), "application/xml");
  const absaetze = [];
  for (const p of xml.getElementsByTagNameNS(ns, absatzName)) {
    let s = "";
    for (const el of p.getElementsByTagNameNS(ns, "*")) {
      if (el.localName === "t" && ns.includes("wordprocessingml")) s += el.textContent;
      else if (el.localName === "tab") s += "\t";
      else if (el.localName === "br" || el.localName === "line-break") s += "\n";
      else if (el.localName === "s") s += " ";
    }
    if (!ns.includes("wordprocessingml")) s = p.textContent;
    absaetze.push(s);
  }
  return absaetze.join("\n");
}
const docxText = (b) => zipXmlText(b, "word/document.xml", "http://schemas.openxmlformats.org/wordprocessingml/2006/main", "p");
const odtText = (b) => zipXmlText(b, "content.xml", "urn:oasis:names:tc:opendocument:xmlns:text:1.0", "p");

async function dateiLaden(datei) {
  const name = datei.name.toLowerCase();
  meldung(1, `Lese „${datei.name}“ …`);
  try {
    let text;
    if (name.endsWith(".pdf")) text = await pdfText(await datei.arrayBuffer());
    else if (name.endsWith(".docx")) text = await docxText(await datei.arrayBuffer());
    else if (name.endsWith(".odt")) text = await odtText(await datei.arrayBuffer());
    else if (name.endsWith(".doc")) throw new Error("Alte .doc-Dateien bitte in Word als .docx speichern.");
    else text = await datei.text();
    if (!text.trim()) throw new Error("Kein Text gefunden. Ist das PDF nur ein Scan (Bild)? Dann bitte zuerst Texterkennung (OCR) machen.");
    $("#eingabe").value = text.trim();
    z.datei = datei.name;
    $("#dateiname").textContent = datei.name;
    anonymisieren();
  } catch (e) {
    meldung(1, e.message || String(e), "fehler");
  }
}

// ---------- Ausnahmen und gespeicherte Zuordnungen (nur localStorage dieses Browsers) ----------
const ausnahmen = () => JSON.parse(localStorage.getItem(AUSNAHMEN) || "[]");
function ausnahmeSetzen(liste) { localStorage.setItem(AUSNAHMEN, JSON.stringify(liste)); zeigeVerwaltung(); }

function sitzungen() {
  const grenze = Date.now() - TAGE * 864e5;
  const alle = JSON.parse(localStorage.getItem(SPEICHER) || "[]");
  const gueltig = alle.filter((s) => s.zeit > grenze);
  if (gueltig.length !== alle.length) localStorage.setItem(SPEICHER, JSON.stringify(gueltig));
  return gueltig;
}
function sitzungSpeichern() {
  if (!z.reg) return;
  const eintraege = z.reg.eintraege.filter((e) => e.aktiv).map((e) => ({ ph: e.ph, wert: e.wert }));
  const liste = sitzungen().filter((s) => s.id !== z.id);
  const zeit = Date.now();
  const titel = `${new Date(zeit).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} – ${z.datei || "eingefügter Text"}`;
  liste.unshift({ id: z.id, titel, zeit, eintraege });
  localStorage.setItem(SPEICHER, JSON.stringify(liste.slice(0, 50)));
  zeigeSitzungsAuswahl(z.id);
  zeigeVerwaltung();
}

function zeigeSitzungsAuswahl(wahl) {
  const sel = $("#sitzung");
  const alt = wahl ?? sel.value;
  sel.innerHTML = "";
  if (z.dateiSchluessel) sel.add(new Option(`Datei: ${z.dateiSchluessel.name}`, "datei"));
  for (const s of sitzungen()) sel.add(new Option(`${s.titel} (${s.eintraege.length} Platzhalter)`, s.id));
  if (!sel.options.length) sel.add(new Option("– noch keine Zuordnung –", ""));
  if ([...sel.options].some((o) => o.value === alt)) sel.value = alt;
}

function zeigeVerwaltung() {
  const ul = $("#sitzungen");
  ul.innerHTML = "";
  for (const s of sitzungen()) {
    const li = document.createElement("li");
    li.textContent = `${s.titel} – ${s.eintraege.length} Platzhalter `;
    const b = document.createElement("button");
    b.className = "klein";
    b.textContent = "löschen";
    b.onclick = () => {
      localStorage.setItem(SPEICHER, JSON.stringify(sitzungen().filter((x) => x.id !== s.id)));
      zeigeSitzungsAuswahl();
      zeigeVerwaltung();
    };
    li.append(b);
    ul.append(li);
  }
  if (!ul.children.length) ul.innerHTML = "<li>keine</li>";
  const ua = $("#ausnahmen");
  ua.innerHTML = "";
  for (const a of ausnahmen()) {
    const li = document.createElement("li");
    li.textContent = a + " ";
    const b = document.createElement("button");
    b.className = "klein";
    b.textContent = "entfernen";
    b.onclick = () => ausnahmeSetzen(ausnahmen().filter((x) => x !== a));
    li.append(b);
    ua.append(li);
  }
  if (!ua.children.length) ua.innerHTML = "<li>keine</li>";
}

// ---------- Schritt 1/2: anonymisieren und prüfen ----------
function anonymisieren() {
  const text = $("#eingabe").value;
  if (!text.trim()) { meldung(1, "Bitte zuerst eine Datei laden oder Text einfügen.", "warnung"); return; }
  z.text = normalisieren(text);
  z.reg = erkennen(z.text, { datum: $("#opt-datum").checked, zahlen: $("#opt-zahlen").checked, ausnahmen: ausnahmen() }).reg;
  z.id = String(Date.now());
  $("#pruefen").hidden = false;
  zeigePruefung();
  sitzungSpeichern();
  meldung(1, `${z.reg.eintraege.filter((e) => e.aktiv).length} Angaben erkannt. Bitte in Schritt 2 prüfen.`, "erfolg");
  $("#pruefen").scrollIntoView({ behavior: "smooth", block: "start" });
}

const anonText = () => anwenden(z.text, z.reg.eintraege);

function zeigePruefung() {
  const anon = anonText();
  const phs = new Set(z.reg.eintraege.filter((e) => e.aktiv).map((e) => e.ph));
  const h = pruefhinweise(anon);
  let html = esc(anon).replace(PH_RE, (m) => (phs.has(m) ? `<mark>${m}</mark>` : m));
  // mögliche Reste orange markieren (nur außerhalb der gelben Platzhalter)
  if (h.length) {
    const re = new RegExp(h.map((x) => esc(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|"), "g");
    html = html.split(/(<mark>[^<]*<\/mark>)/).map((t) => (t.startsWith("<mark>") ? t : t.replace(re, (m) => `<mark class="pruefen">${m}</mark>`))).join("");
  }
  $("#vorschau").innerHTML = html;
  const tb = $("#liste tbody");
  tb.innerHTML = "";
  for (const e of z.reg.eintraege) {
    const tr = document.createElement("tr");
    if (!e.aktiv) tr.className = "aus";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = e.aktiv;
    cb.title = "Haken weg = Begriff bleibt stehen";
    cb.onchange = () => { e.aktiv = cb.checked; geaendert(); };
    const nie = document.createElement("button");
    nie.className = "klein";
    nie.textContent = "nie";
    nie.title = "Diesen Begriff künftig nie mehr ersetzen (z. B. Name des Notars)";
    nie.onclick = () => {
      const l = ausnahmen();
      if (!l.includes(e.wert)) l.push(e.wert);
      ausnahmeSetzen(l);
      e.aktiv = false;
      geaendert();
    };
    const tds = [cb, e.ph, e.wert, String(e.anzahl ?? ""), nie].map((x, i) => {
      const td = document.createElement("td");
      if (typeof x === "string") td.textContent = x; else td.append(x);
      if (i === 1) td.className = "ph";
      return td;
    });
    tr.append(...tds);
    tb.append(tr);
  }
  $("#anzahl").textContent = `(${z.reg.eintraege.filter((e) => e.aktiv).length})`;
  const hw = $("#hinweise");
  hw.innerHTML = "";
  if (h.length) {
    const t = document.createElement("strong");
    t.textContent = `⚠ Bitte prüfen: ${h.length} mögliche Reste (orange markiert). Klick = ersetzen, sonst stehen lassen: `;
    hw.append(t);
    for (const x of h) {
      const b = document.createElement("button");
      b.className = "klein";
      b.textContent = `+ ${x}`;
      b.title = "Als Begriff ersetzen";
      b.onclick = () => begriffHinzu(x, "Begriff");
      hw.append(b);
    }
  }
}

function geaendert() {
  zeigePruefung();
  sitzungSpeichern();
}

function begriffHinzu(wert, art) {
  wert = (wert || "").trim().replace(/\s+/g, " ");
  if (wert.length < 2) { meldung(2, "Bitte mindestens zwei Zeichen eingeben oder in der Vorschau markieren.", "warnung"); return; }
  if (/[\[\]]/.test(wert)) { meldung(2, "Bitte nur echten Text markieren, keinen Platzhalter.", "warnung"); return; }
  const ph = z.reg.begriff(wert, art);
  const e = z.reg.eintraege.find((x) => x.wert === wert);
  e.anzahl = zaehlen(z.text, wert);
  if (!e.anzahl) meldung(2, `„${wert}“ kommt im Text nicht vor (Groß-/Kleinschreibung und Leerzeichen prüfen).`, "warnung");
  else meldung(2, `„${wert}“ wird ${e.anzahl}× durch ${ph} ersetzt.`, "erfolg");
  $("#begriff").value = "";
  geaendert();
}

async function kopieren(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    document.body.append(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
}

// ---------- Word-Datei erzeugen (einfach, nur Absätze) ----------
async function wordSpeichern(text, name) {
  const xe = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  const absaetze = text.split("\n").map((z) => `<w:p><w:r><w:t xml:space="preserve">${xe(z)}</w:t></w:r></w:p>`).join("");
  const zip = new window.JSZip();
  zip.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file("word/document.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${absaetze}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1417" w:bottom="1134" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  const blob = await zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  herunterladen(blob, name);
}
function herunterladen(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
const basisName = () => (z.datei ? z.datei.replace(/\.[^.]+$/, "") : "Text");
const stempel = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`; };

// ---------- Schritt 3: zurückübersetzen ----------
function gewaehlteEintraege() {
  const v = $("#sitzung").value;
  if (v === "datei" && z.dateiSchluessel) return z.dateiSchluessel.eintraege;
  return sitzungen().find((s) => s.id === v)?.eintraege || null;
}

function zurueckUebersetzen() {
  const ant = $("#antwort").value;
  if (!ant.trim()) { meldung(3, "Bitte zuerst Claudes Antwort einfügen.", "warnung"); return; }
  const ein = gewaehlteEintraege();
  if (!ein) { meldung(3, "Keine Zuordnung gewählt. Bitte oben anonymisieren oder eine Zuordnungsdatei laden.", "warnung"); return; }
  const r = zurueck(ant, ein, true);
  z.ergebnis = r.text.replace(/[\u0002\u0003]/g, "");
  let h = esc(r.text).replace(/\u0002/g, '<mark class="echt">').replace(/\u0003/g, "</mark>");
  for (const u of r.unbekannt) h = h.split(esc(u)).join(`<mark class="fremd">${esc(u)}</mark>`);
  $("#ergebnis").innerHTML = h;
  $("#ergebnis-bereich").hidden = false;
  if (r.unbekannt.length) meldung(3, `${r.ersetzt} Platzhalter ersetzt. Unbekannt (rot umrandet, bitte von Hand korrigieren): ${r.unbekannt.join(", ")} – passt die gewählte Zuordnung?`, "warnung");
  else if (!r.ersetzt) meldung(3, "Keine Platzhalter gefunden. Passt die gewählte Zuordnung?", "warnung");
  else meldung(3, `${r.ersetzt} Platzhalter durch die echten Daten ersetzt (grün).`, "erfolg");
}

// ---------- Ereignisse ----------
$("#datei").addEventListener("change", (e) => { if (e.target.files[0]) dateiLaden(e.target.files[0]); e.target.value = ""; });
const ablage = $("#ablage");
ablage.addEventListener("dragover", (e) => { e.preventDefault(); ablage.classList.add("drueber"); });
ablage.addEventListener("dragleave", () => ablage.classList.remove("drueber"));
ablage.addEventListener("drop", (e) => { e.preventDefault(); ablage.classList.remove("drueber"); const f = e.dataTransfer.files[0]; if (f) dateiLaden(f); });
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener("drop", (e) => e.preventDefault());

$("#anonymisieren").onclick = anonymisieren;
$("#eingabe").addEventListener("input", () => { z.datei = ""; $("#dateiname").textContent = ""; });
$("#opt-datum").onchange = () => { if (z.reg) anonymisieren(); };
$("#opt-zahlen").onchange = () => { if (z.reg) anonymisieren(); };
$("#begriff-neu").onclick = () => begriffHinzu($("#begriff").value, $("#begriff-art").value);
$("#begriff").addEventListener("keydown", (e) => { if (e.key === "Enter") begriffHinzu($("#begriff").value, $("#begriff-art").value); });
$("#vorschau").addEventListener("mouseup", () => {
  const s = String(window.getSelection() || "").trim();
  if (s && s.length < 120 && !/[\[\]]/.test(s)) { $("#begriff").value = s; $("#begriff").focus(); }
});
// „Direkt nach Claude“: auf tools.notariat-woinar.de PDF speichern und im eigenen Claude-Fenster (gleiche Adresse)
// anhängen – Übergabe über localStorage „claude-anhang“, das Fenster holt sie ab und löscht sie. Anderswo (Kollegen):
// Text kopieren und claude.ai öffnen. Das Tool selbst sendet nichts.
const FENSTER = /(^|\.)notariat-woinar\.de$/.test(location.hostname) ? "/claude"
  : location.hostname === "localhost" ? new URL("../claude-starter/web/claude.html", location.href).href : "";
function base64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
$("#nach-claude").onclick = async () => {
  if (FENSTER) {
    const name = `Anonymisiert ${stempel()}.pdf`;
    const bytes = textPdf(anonText(), kopfAnon());
    herunterladen(new Blob([bytes], { type: "application/pdf" }), name);
    try {
      localStorage.setItem("claude-anhang", JSON.stringify({ name, pdf: base64(bytes), zeit: Date.now(), sitzung: z.id }));
    } catch {
      meldung(2, "Die PDF ist zu groß für die Übergabe. Sie liegt im Download-Ordner – bitte im Claude-Fenster von Hand anhängen.", "warnung");
      return;
    }
    window.open(FENSTER, "_blank");
    meldung(2, "PDF gespeichert und im Claude-Fenster angehängt (neuer Tab): dort nur noch die Anfrage eingeben. Unter Claudes Antwort setzt „Mit echten Daten kopieren“ die Namen wieder ein.", "erfolg");
    return;
  }
  await kopieren((kopfAnon() ? kopfAnon() + "\n\n" : "") + anonText());
  window.open("https://claude.ai/new", "_blank", "noopener");
  meldung(2, "Kopiert und Claude geöffnet: im neuen Tab Strg+V drücken, Auftrag dazuschreiben, Enter. Die Antwort dann unten in Schritt 3 einfügen.", "erfolg");
};
$("#kopieren").onclick = async () => {
  const t = ($("#opt-hinweis").checked ? KLAUDE_HINWEIS + "\n\n" : "") + anonText();
  await kopieren(t);
  meldung(2, "Kopiert. Jetzt in Claude einfügen (Strg+V). Claudes Antwort danach unten in Schritt 3 einfügen.", "erfolg");
};
// Dateien mit anonymisiertem Inhalt bekommen einen neutralen Namen (der Originalname kann echte Namen enthalten)
const kopfAnon = () => ($("#opt-hinweis").checked ? KLAUDE_HINWEIS : "");
$("#word-anon").onclick = () => wordSpeichern((kopfAnon() ? kopfAnon() + "\n\n" : "") + anonText(), `Anonymisiert ${stempel()}.docx`);
$("#pdf-anon").onclick = () => {
  herunterladen(new Blob([textPdf(anonText(), kopfAnon())], { type: "application/pdf" }), `Anonymisiert ${stempel()}.pdf`);
  meldung(2, "PDF gespeichert (im Download-Ordner). In Claude über die Büroklammer hochladen. Datei und Name enthalten nur Platzhalter.", "erfolg");
};
$("#schluessel-speichern").onclick = () => {
  herunterladen(new Blob([schluesselText(z.reg.eintraege)], { type: "text/plain;charset=utf-8" }), `Anonym_${stempel()}.txt`);
  meldung(2, "Zuordnung gespeichert. Achtung: Die Datei enthält die echten Daten – nur lokal aufbewahren, nicht an Claude geben.", "warnung");
};
$("#schluessel-datei").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  const eintraege = schluesselLesen(await f.text());
  if (!eintraege.length) { meldung(3, "Die Datei enthält keine Zuordnung (Zeilen „[Platzhalter]<Tab>Wert“).", "fehler"); return; }
  z.dateiSchluessel = { name: f.name, eintraege };
  zeigeSitzungsAuswahl("datei");
  meldung(3, `Zuordnung „${f.name}“ geladen (${eintraege.length} Platzhalter).`, "erfolg");
});
$("#zurueck").onclick = zurueckUebersetzen;
$("#ergebnis-kopieren").onclick = async () => { await kopieren(z.ergebnis); meldung(3, "Ergebnis mit echten Daten kopiert.", "erfolg"); };
$("#word-ergebnis").onclick = () => wordSpeichern(z.ergebnis, `${basisName()} Claude-Antwort.docx`);
$("#alle-loeschen").onclick = () => {
  localStorage.removeItem(SPEICHER);
  z.dateiSchluessel = null;
  zeigeSitzungsAuswahl();
  zeigeVerwaltung();
};

// Register wird für Tests auch global angeboten
window.__anonymisierung = { erkennen, anwenden, zurueck, Register };
zeigeSitzungsAuswahl();
zeigeVerwaltung();
