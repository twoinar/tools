// Lesezeichen „BAnz ausfüllen“: läuft auf der Publikations-Plattform des Bundesanzeigers und setzt die Werte,
// die das Tool vorher in die Zwischenablage kopiert hat. Nichts wird gesendet oder gespeichert; abgeschickt wird
// nur von Hand. Zwei Wege: „Automatisch“ sucht die Felder über ihre Beschriftung; sonst ins Feld klicken und im
// Fenster beim passenden Wert „einsetzen“ drücken (funktioniert in jedem Feld, auch im Text-Editor).

function banzAusfuellen() {
  const MARKE = "BANZ-AUSFUELLEN-1";
  const norm = (s) => String(s || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
  const sichtbar = (e) => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
  let box = null, protokoll = null, letztes = null;

  // ---------- zuletzt angeklicktes Feld merken (auch in Editor-iframes) ----------
  const istFeld = (e) => e && (e.matches?.("input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=file]), textarea, select, [contenteditable=''], [contenteditable=true]") || e.isContentEditable || e.tagName === "IFRAME");
  function merken(e) { if (e.target && !e.target.closest?.("#banz-ausfuellen") && istFeld(e.target)) letztes = e.target; }
  if (!window.__banzWache) { document.addEventListener("focusin", (e) => merken(e), true); window.__banzWache = true; }

  // ---------- Werte setzen ----------
  function tippen(e, wert) {
    if (e.tagName === "IFRAME") {
      const doc = e.contentDocument;
      if (!doc) return false;
      const ziel = doc.activeElement && doc.activeElement !== doc.documentElement ? doc.activeElement : doc.body;
      return editorSetzen(ziel, wert, doc);
    }
    if (e.tagName === "SELECT") {
      const o = [...e.options].find((x) => norm(x.text) === norm(wert)) || [...e.options].find((x) => norm(x.text).startsWith(norm(wert)) || norm(wert).startsWith(norm(x.text)) && norm(x.text));
      if (!o) return false;
      e.value = o.value;
      e.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    if (e.isContentEditable) return editorSetzen(e, wert, e.ownerDocument);
    const proto = e.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    e.focus();
    Object.getOwnPropertyDescriptor(proto, "value").set.call(e, wert);
    for (const t of ["input", "change"]) e.dispatchEvent(new Event(t, { bubbles: true }));
    e.dispatchEvent(new Event("blur", { bubbles: true }));
    return true;
  }
  function editorSetzen(ziel, wert, doc) {
    // Rich-Text-Editoren (TinyMCE, CKEditor …): Inhalt markieren und per insertText ersetzen, damit der Editor es merkt
    ziel.focus();
    const sel = doc.getSelection();
    const r = doc.createRange();
    r.selectNodeContents(ziel);
    sel.removeAllRanges();
    sel.addRange(r);
    const zeilen = String(wert).split("\n");
    let ok = doc.execCommand("insertText", false, zeilen[0]);
    for (const z of zeilen.slice(1)) { doc.execCommand("insertParagraph"); ok = doc.execCommand("insertText", false, z) && ok; }
    if (!ok) { ziel.textContent = wert; ziel.dispatchEvent(new Event("input", { bubbles: true })); }
    return true;
  }

  // ---------- Felder über die Beschriftung finden ----------
  function bezeichnung(e) {
    const doc = e.ownerDocument;
    let t = "";
    if (e.id) { const l = doc.querySelector(`label[for="${CSS.escape(e.id)}"]`); if (l) t = l.textContent; }
    if (!t && e.closest("label")) t = e.closest("label").textContent;
    if (!t && e.getAttribute("aria-labelledby")) t = e.getAttribute("aria-labelledby").split(/\s+/).map((i) => (doc.getElementById(i) || {}).textContent || "").join(" ");
    if (!t) t = e.getAttribute("aria-label") || e.getAttribute("placeholder") || e.getAttribute("title") || "";
    if (!t) {
      const ff = e.closest("mat-form-field, .form-group, .form-row, .field, .row, tr");
      const l = ff && ff.querySelector("label, mat-label, th, .label, legend");
      if (l && !l.contains(e)) t = l.textContent;
    }
    if (!t) { const td = e.closest("td"); if (td && td.previousElementSibling) t = td.previousElementSibling.textContent; }
    if (!t) t = e.getAttribute("name") || e.id || "";
    return norm(t);
  }
  function kandidaten() {
    const docs = [document];
    for (const f of document.querySelectorAll("iframe")) { try { if (f.contentDocument) docs.push(f.contentDocument); } catch { /* fremd */ } }
    const liste = [];
    for (const doc of docs) {
      for (const e of doc.querySelectorAll("input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=file]):not([type=radio]):not([type=checkbox]), textarea, select")) {
        if (sichtbar(e) && !e.closest("#banz-ausfuellen")) liste.push(e);
      }
    }
    return liste;
  }
  function feld(texte, nicht = []) {
    const alle = kandidaten().filter((e) => !nicht.some((n) => bezeichnung(e).includes(norm(n))));
    for (const t of texte.map(norm)) {
      const f = alle.find((e) => bezeichnung(e) === t) || alle.find((e) => bezeichnung(e).startsWith(t)) || alle.find((e) => bezeichnung(e).includes(t));
      if (f) return f;
    }
    return null;
  }
  function textFeld() {
    // großes Textfeld oder Editor
    const docs = [document];
    for (const f of document.querySelectorAll("iframe")) { try { if (f.contentDocument?.body?.isContentEditable || f.contentDocument?.designMode === "on") return f; } catch { /* fremd */ } }
    const ed = [...document.querySelectorAll("[contenteditable=''], [contenteditable=true]")].filter((e) => sichtbar(e) && !e.closest("#banz-ausfuellen"));
    if (ed.length) return ed.sort((a, b) => b.offsetHeight - a.offsetHeight)[0];
    const ta = [...docs[0].querySelectorAll("textarea")].filter((e) => sichtbar(e) && !e.closest("#banz-ausfuellen") && !/unterzeich|unterschr/.test(bezeichnung(e)));
    return ta.sort((a, b) => b.offsetHeight - a.offsetHeight)[0] || null;
  }

  function log(text, ok = true) {
    const p = document.createElement("div");
    p.textContent = (ok ? "✓ " : "✗ ") + text;
    p.style.color = ok ? "#1a7f37" : "#b42318";
    protokoll.append(p);
  }

  const FELDER = [
    ["firma", "Firma", ["Firma", "Firmenname", "Name der Gesellschaft", "Name des Unternehmens", "Unternehmen", "Gesellschaft", "Name"], ["Vorname", "Nachname", "Benutzer"]],
    ["sitz", "Sitz", ["Sitz", "Sitz der Gesellschaft"], []],
    ["rechtsform", "Rechtsform", ["Rechtsform"], []],
    ["registergericht", "Registergericht", ["Registergericht", "Amtsgericht", "Gericht"], []],
    ["registerart", "Registerart", ["Registerart", "Registertyp", "Register Art"], []],
    ["registernummer", "Registernummer", ["Registernummer", "Register Nr", "Registernr", "Handelsregisternummer", "HRB"], []],
    ["strasse", "Straße", ["Strasse", "Straße und Hausnummer"], []],
    ["hausnummer", "Hausnummer", ["Hausnummer", "Hausnr", "Nr"], []],
    ["plz", "PLZ", ["Postleitzahl", "PLZ"], []],
    ["ort", "Ort", ["Ort", "Stadt"], ["Sitz", "Wohnort"]],
    ["unterzeichner", "Unterzeichner", ["Unterzeichner", "Unterzeichnung", "Unterschrift", "Gezeichnet"], []],
  ];

  function automatisch(d) {
    protokoll.replaceChildren();
    for (const [k, titel, texte, nicht] of FELDER) {
      if (!d[k]) continue;
      const f = feld(texte, nicht);
      if (f && tippen(f, d[k])) log(`${titel} eingetragen`);
      else if (["firma", "sitz", "unterzeichner"].includes(k)) log(`${titel}: Feld nicht gefunden – ins Feld klicken und unten „einsetzen“`, false);
    }
    const t = textFeld();
    if (t && d.text) { tippen(t, d.text); log("Text eingetragen – bitte lesen"); }
    else if (d.text) log("Text: Feld nicht gefunden – ins Textfeld klicken und unten „einsetzen“", false);
    log("Bitte alles prüfen. Absenden/Bestellen machen Sie selbst.");
  }

  // ---------- Fenster ----------
  function fenster(d) {
    document.getElementById("banz-ausfuellen")?.remove();
    box = document.createElement("div");
    box.id = "banz-ausfuellen";
    box.setAttribute("style", "position:fixed;z-index:2147483647;bottom:16px;right:16px;width:360px;max-height:85vh;overflow:auto;background:#fff;color:#000;border:2px solid #1f5f99;border-radius:8px;padding:10px;font:13px/1.4 system-ui,sans-serif;box-shadow:0 4px 20px rgba(0,0,0,.3)");
    const kopf = document.createElement("div");
    kopf.setAttribute("style", "display:flex;align-items:center;gap:6px;font-weight:600;margin:-10px -10px 6px;padding:6px 10px;background:#1f5f99;color:#fff;cursor:move;user-select:none;border-radius:5px 5px 0 0");
    kopf.title = "Zum Verschieben ziehen";
    const titel = document.createElement("span");
    titel.textContent = `Bundesanzeiger: ${d.firmaAnzeige || d.firma}`;
    titel.setAttribute("style", "flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap");
    const mini = document.createElement("button");
    mini.textContent = "–";
    mini.title = "Einklappen / Aufklappen";
    mini.setAttribute("style", "flex:none;width:26px;padding:0 4px;font-weight:700;cursor:pointer;background:#fff;color:#1f5f99;border:0;border-radius:3px");
    const inhalt = document.createElement("div");
    mini.onclick = (e) => {
      e.stopPropagation();
      const zu = inhalt.style.display !== "none";
      inhalt.style.display = zu ? "none" : "";
      mini.textContent = zu ? "+" : "–";
      box.style.width = zu ? "220px" : "360px";
      window.__banzMini = zu;
    };
    kopf.append(titel, mini);
    kopf.addEventListener("pointerdown", (e) => {
      if (e.target === mini) return;
      const r = box.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      kopf.setPointerCapture(e.pointerId);
      const ziehen = (ev) => {
        box.style.inset = `${Math.max(0, Math.min(innerHeight - 30, ev.clientY - dy))}px auto auto ${Math.max(0, Math.min(innerWidth - 60, ev.clientX - dx))}px`;
        window.__banzPos = box.style.inset;
      };
      const los = () => { kopf.removeEventListener("pointermove", ziehen); kopf.removeEventListener("pointerup", los); };
      kopf.addEventListener("pointermove", ziehen);
      kopf.addEventListener("pointerup", los);
      e.preventDefault();
    });
    // Knöpfe nehmen den Fokus nicht weg, damit das angeklickte Feld das Ziel bleibt
    const knopf = (text, fn, stil = "") => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.setAttribute("style", `cursor:pointer;padding:4px 8px;${stil}`);
      b.addEventListener("mousedown", (e) => e.preventDefault());
      b.onclick = () => { try { fn(); } catch (err) { log(`Fehler: ${err.message}`, false); } };
      return b;
    };
    const auto = knopf("Automatisch ausfüllen", () => automatisch(d), "display:block;width:100%;margin:2px 0 8px;font-weight:600;background:#1f5f99;color:#fff;border:0;border-radius:4px;padding:7px");
    const erkl = document.createElement("div");
    erkl.textContent = "Oder: ins Feld der Plattform klicken, dann hier „einsetzen“.";
    erkl.setAttribute("style", "color:#555;margin-bottom:4px");
    const tabelle = document.createElement("div");
    const werte = [["firma", "Firma"], ["firmaAnzeige", "Firma mit Zusatz"], ["sitz", "Sitz"], ["rechtsform", "Rechtsform"], ["registergericht", "Registergericht"], ["register", "Register"],
      ["registernummer", "Registernummer"], ["strasse", "Straße"], ["hausnummer", "Hausnummer"], ["plz", "PLZ"], ["ort", "Ort"], ["text", "Text"], ["unterzeichner", "Unterzeichner"]];
    for (const [k, name] of werte) {
      if (!d[k] || (k === "firmaAnzeige" && d.firmaAnzeige === d.firma)) continue;
      const z = document.createElement("div");
      z.setAttribute("style", "display:flex;gap:6px;align-items:flex-start;border-top:1px solid #eee;padding:3px 0");
      const l = document.createElement("div");
      l.setAttribute("style", "flex:1;min-width:0");
      const b = document.createElement("div"); b.textContent = name; b.setAttribute("style", "color:#555;font-size:12px");
      const w = document.createElement("div"); w.textContent = String(d[k]).length > 90 ? String(d[k]).slice(0, 90) + " …" : d[k]; w.setAttribute("style", "white-space:pre-wrap;overflow-wrap:anywhere");
      l.append(b, w);
      z.append(l, knopf("einsetzen", () => {
        if (!letztes || !letztes.isConnected) return log("Erst in ein Feld der Plattform klicken.", false);
        log(tippen(letztes, d[k]) ? `${name} eingesetzt` : `${name}: Wert passt in diese Auswahl nicht`, true);
      }, "flex:none"));
      tabelle.append(z);
    }
    protokoll = document.createElement("div");
    protokoll.setAttribute("style", "margin-top:6px;border-top:1px solid #ccc;padding-top:6px");
    const zu = knopf("Schließen", () => { box.remove(); delete window.__banzDaten; }, "margin-top:6px");
    inhalt.append(auto, erkl, tabelle, protokoll, zu);
    box.append(kopf, inhalt);
    document.body.append(box);
    if (window.__banzPos) box.style.inset = window.__banzPos;
    if (window.__banzMini) mini.click();
  }

  function datenPruefen(text) {
    const j = JSON.parse(text);
    if (j.marke !== MARKE) throw new Error("falsche Daten");
    return j;
  }
  async function start() {
    if (!/(?:^|\.)(?:publikations-plattform\.de|bundesanzeiger\.de|unternehmensregister\.de)$/.test(location.hostname) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.protocol !== "file:") {
      alert("Bitte auf der Publikations-Plattform des Bundesanzeigers anklicken (Veröffentlichung erfassen).");
      return;
    }
    if (window.__banzDaten) return fenster(window.__banzDaten);
    let d = null;
    try { d = datenPruefen(await navigator.clipboard.readText()); } catch { /* keine Berechtigung oder andere Daten */ }
    if (d) { window.__banzDaten = d; return fenster(d); }
    document.getElementById("banz-ausfuellen")?.remove();
    const b = document.createElement("div");
    b.id = "banz-ausfuellen";
    b.setAttribute("style", "position:fixed;z-index:2147483647;bottom:16px;right:16px;width:340px;background:#fff;color:#000;border:2px solid #1f5f99;border-radius:8px;padding:10px;font:13px system-ui,sans-serif");
    const t = document.createElement("div");
    t.textContent = "Daten aus dem Tool hier einfügen (Strg+V):";
    t.setAttribute("style", "font-weight:600;margin-bottom:6px");
    const ta = document.createElement("textarea");
    ta.setAttribute("style", "width:100%;height:60px");
    ta.addEventListener("input", () => { try { const j = datenPruefen(ta.value); window.__banzDaten = j; fenster(j); } catch { ta.style.borderColor = "#b42318"; } });
    b.append(t, ta);
    document.body.append(b);
    ta.focus();
  }
  start();
}

export function ausfuellenUrl() {
  return "javascript:" + encodeURIComponent(`(${banzAusfuellen.toString()})();void 0`);
}

export { banzAusfuellen };
