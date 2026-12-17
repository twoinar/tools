// Lesezeichen „TR ausfüllen“: läuft auf transparenzregister.de (Eintragungsstrecke) und füllt die Felder
// mit den Daten, die das Tool vorher in die Zwischenablage kopiert hat. Nichts wird gesendet oder gespeichert;
// abgeschickt wird nur von Hand im Register. Es erscheint ein kleines Fenster mit Knöpfen je Formularschritt.

function trAusfuellen() {
  const MARKE = "TR-AUSFUELLEN-1";
  const norm = (s) => String(s || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
  const warte = (ms) => new Promise((r) => setTimeout(r, ms));
  const sichtbar = (e) => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));

  // ---------- Felder finden ----------
  function bezeichnung(e) {
    const ff = e.closest("mat-form-field, .mat-mdc-form-field");
    let t = "";
    if (ff) {
      const l = ff.querySelector("mat-label, label, .mdc-floating-label");
      if (l) t = l.textContent;
    }
    if (!t && e.id) {
      const l = document.querySelector(`label[for="${CSS.escape(e.id)}"]`);
      if (l) t = l.textContent;
    }
    if (!t && e.getAttribute("aria-labelledby")) {
      t = e.getAttribute("aria-labelledby").split(/\s+/).map((i) => (document.getElementById(i) || {}).textContent || "").join(" ");
    }
    if (!t) t = e.getAttribute("aria-label") || e.getAttribute("placeholder") || "";
    return norm(t);
  }
  function kandidaten() {
    return [...document.querySelectorAll("input:not([type=hidden]):not([type=file]):not([type=radio]):not([type=checkbox]), textarea, mat-select, [role=combobox]")]
      .filter((e) => sichtbar(e) && !(e.matches("input") && e.closest("mat-select")));
  }
  // erstes sichtbares Feld, dessen Bezeichnung mit einem der Texte beginnt (oder ihn enthält)
  function feld(...texte) {
    const alle = kandidaten();
    for (const t of texte.map(norm)) {
      const f = alle.find((e) => bezeichnung(e).startsWith(t)) || alle.find((e) => bezeichnung(e).includes(t));
      if (f) return f;
    }
    return null;
  }

  // ---------- Werte setzen ----------
  function tippen(e, wert) {
    const proto = e.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(e, wert);
    e.dispatchEvent(new Event("input", { bubbles: true }));
    e.dispatchEvent(new Event("change", { bubbles: true }));
    e.dispatchEvent(new Event("blur", { bubbles: true }));
    e.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  }
  function optionenSuchen(e) {
    // Angular CDK legt das Auswahlfenster je nach Version in .cdk-overlay-container oder als Popover
    // neben das Feld; daher zuerst über aria-controls, sonst alle sichtbaren Optionen der Seite.
    const id = e.getAttribute("aria-controls") || e.getAttribute("aria-owns");
    const panel = id && document.getElementById(id);
    let liste = panel ? [...panel.querySelectorAll("mat-option, [role=option]")] : [];
    if (!liste.length) liste = [...document.querySelectorAll("mat-option, [role=option]")].filter((o) => sichtbar(o) && !o.closest("#tr-ausfuellen"));
    return liste;
  }
  const offen = (e) => e.getAttribute("aria-expanded") === "true";
  async function oeffnen(e) {
    const ausloeser = e.querySelector(".mat-mdc-select-trigger") || e;
    e.scrollIntoView({ block: "center" });
    for (const versuch of [
      () => { ausloeser.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); ausloeser.dispatchEvent(new MouseEvent("mouseup", { bubbles: true })); ausloeser.click(); },
      () => { e.focus(); e.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", code: "ArrowDown", keyCode: 40, altKey: true, bubbles: true })); },
      () => { e.focus(); e.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, bubbles: true })); },
    ]) {
      versuch();
      for (let i = 0; i < 10; i++) {
        await warte(100);
        const o = optionenSuchen(e);
        if (o.length && (offen(e) || o.some(sichtbar))) return o;
      }
    }
    return [];
  }
  async function schliessen(e) {
    if (!offen(e) && !optionenSuchen(e).some(sichtbar)) return;
    e.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true }));
    await warte(150);
    if (offen(e)) { (document.querySelector(".cdk-overlay-backdrop") || document.body).click(); await warte(150); }
  }
  // gibt { ok, angebot } zurück; angebot = die ersten Optionstexte, falls nichts passte
  async function auswaehlen(e, ...wuensche) {
    const optionen = await oeffnen(e);
    if (!optionen.length) return { ok: false, angebot: "Auswahlliste öffnet sich nicht" };
    let treffer = null;
    for (const w of wuensche.map(norm).filter(Boolean)) {
      treffer = optionen.find((o) => norm(o.textContent) === w)
        || optionen.find((o) => norm(o.textContent).startsWith(w))
        || optionen.find((o) => new RegExp(`\\b${w}`).test(norm(o.textContent)));
      if (treffer) break;
    }
    if (treffer && treffer.getAttribute("aria-selected") !== "true") {
      treffer.scrollIntoView({ block: "nearest" });
      treffer.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      treffer.click();
    }
    await warte(200);
    const angebot = optionen.slice(0, 8).map((o) => o.textContent.replace(/\s+/g, " ").trim()).join(" · ");
    await schliessen(e);
    return { ok: !!treffer, gewaehlt: treffer ? treffer.textContent.replace(/\s+/g, " ").trim() : "", angebot: treffer ? "" : `angeboten: ${angebot}${optionen.length > 8 ? " …" : ""}` };
  }

  // ---------- Protokoll im Fenster ----------
  let protokoll;
  const log = (text, ok = true) => {
    const z = document.createElement("div");
    z.textContent = (ok ? "✓ " : "✗ ") + text;
    z.style.color = ok ? "#1a7f37" : "#b42318";
    protokoll.append(z);
  };
  async function setze(art, beschreibung, texte, wert, wuensche) {
    if (wert === undefined || wert === null || wert === "") return;
    const e = feld(...texte);
    if (!e) return log(`${beschreibung}: Feld nicht gefunden`, false);
    if (art === "auswahl" || e.tagName === "MAT-SELECT" || e.getAttribute("role") === "combobox" && e.tagName !== "INPUT") {
      const r = await auswaehlen(e, ...(wuensche || [wert]));
      return log(`${beschreibung}: ${r.ok ? r.gewaehlt || wert : `„${wert}“ bitte von Hand wählen (${r.angebot})`}`, r.ok);
    }
    tippen(e, String(wert));
    log(`${beschreibung}: ${wert}`);
  }

  // ---------- Schritte ----------
  async function schritt1(d) {
    protokoll.replaceChildren();
    const suche = feld("Name der Rechtseinheit");
    if (suche && !feld("Offizieller Name")) {
      tippen(suche, d.firma);
      return log(`Suche: ${d.firma} – jetzt „Rechtseinheit suchen“ klicken. Nicht gefunden? Dann „in Gründung“ wählen und erneut ausfüllen.`);
    }
    await setze("auswahl", "Staat des Sitzes", ["Staat des Sitzes"], "Deutschland");
    await setze("text", "Sitz", ["Sitz"], d.sitz);
    await setze("auswahl", "Rechtsform", ["Rechtsform"], d.rechtsform, d.rechtsformWahl);
    // "Sonstige Rechtsform" blendet das Feld "Bezeichnung Rechtsform" ein (z. B. für die UG)
    let bez = null;
    const sonstige = d.rechtsformText && /sonstig|andere/i.test(feld("Rechtsform")?.textContent || "");
    for (let i = 0; i < (sonstige ? 15 : 1) && !bez; i++) { bez = feld("Bezeichnung Rechtsform"); if (!bez) await warte(100); }
    if (bez) { tippen(bez, d.rechtsformText || d.rechtsform); log(`Bezeichnung Rechtsform: ${d.rechtsformText || d.rechtsform}`); }
    await setze("text", "Offizieller Name", ["Offizieller Name"], d.firma);
    await setze("text", "Straße", ["Strasse"], d.strasse);
    await setze("text", "Hausnummer", ["Hausnummer"], d.hausnummer);
    await setze("text", "Postleitzahl", ["Postleitzahl"], d.plz);
    await setze("text", "Ort", ["Ort"], d.ort);
    const staat = kandidaten().filter((e) => bezeichnung(e) === "staat");
    if (staat.length) { const r = await auswaehlen(staat[0], "Deutschland"); log(`Staat: ${r.ok ? "Deutschland" : `bitte von Hand wählen (${r.angebot})`}`, r.ok); }
    hochladen(d);
  }
  // Gründungsurkunde ins Upload-Feld des Registers legen (wie "PDF auswählen")
  function hochladen(d) {
    if (!d.pdf) return log("Gründungsurkunde (PDF) bitte selbst hochladen (im Tool war keine PDF der Gründungsurkunde geladen).", false);
    const ziel = [...document.querySelectorAll("input[type=file]")].find((e) => !e.closest("#tr-ausfuellen"));
    if (!ziel) return log("Upload-Feld nicht gefunden – Gründungsurkunde bitte selbst hochladen.", false);
    try {
      const bin = atob(d.pdf.inhalt);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const dt = new DataTransfer();
      dt.items.add(new File([bytes], d.pdf.name, { type: "application/pdf" }));
      ziel.files = dt.files;
      ziel.dispatchEvent(new Event("change", { bubbles: true }));
      ziel.dispatchEvent(new Event("input", { bubbles: true }));
      log(`Gründungsurkunde hochgeladen: ${d.pdf.name} – bitte prüfen, ob sie im Register angezeigt wird.`);
    } catch (err) {
      log(`Hochladen ging nicht (${err.message}) – bitte selbst hochladen.`, false);
    }
  }
  async function schritt3(d) {
    protokoll.replaceChildren();
    await setze("text", "Datum (von)", ["Datum von", "Datum"], d.ab);
    const wert = d.fiktiv ? "FIKTIV" : "TATSAECHLICH";
    const r = document.querySelector(`input[type=radio][value="${wert}"]`);
    if (r) { r.click(); log(`Art: ${d.fiktiv ? "fiktiv" : "tatsächlich"} wirtschaftlich Berechtigte`); } else log("Art der wirtschaftlich Berechtigten: nicht gefunden", false);
  }
  // Personenmaske öffnen: Ist kein leeres Vornamen-Feld sichtbar, den Hinzufügen-Knopf des Registers klicken
  async function personenmaske() {
    const leer = () => { const f = feld("Alle Vornamen", "Vorname"); return f && !f.value ? f : null; };
    if (leer()) return true;
    const knoepfe = [...document.querySelectorAll("button, [role=button], a")].filter((b) => sichtbar(b) && !b.closest("#tr-ausfuellen"));
    const k = knoepfe.find((b) => /wirtschaftlich\s+berechtigte\w*\s+(hinzuf|erfass|anleg)/i.test(b.textContent))
      || knoepfe.find((b) => /(hinzuf|erfassen|anlegen|neue[rn]? (person|berechtigte))/i.test(b.textContent))
      || knoepfe.find((b) => /^\s*(add|person_add|add_circle\w*)\b/i.test(b.textContent));
    if (!k) return false;
    k.click();
    for (let i = 0; i < 30; i++) { await warte(100); if (leer()) { await warte(200); oben(); return true; } }
    return false;
  }

  async function person(p, d) {
    protokoll.replaceChildren();
    if (!(await personenmaske())) log("Eingabemaske für die Person nicht gefunden – bitte „hinzufügen“ im Register klicken und den Knopf erneut drücken", false);
    if (p.titel) await setze("auswahl", "Titel", ["Titel"], p.titel);
    await setze("text", "Alle Vornamen", ["Alle Vornamen", "Vorname"], p.vorname);
    await setze("text", "Nachname", ["Nachname"], p.nachname);
    await setze("text", "Geburtsdatum", ["Geburtsdatum"], p.geburtsdatum);
    await setze("text", "Ort des Hauptwohnsitzes", ["Ort des Hauptwohnsitzes", "Wohnort"], p.wohnort);
    await setze("auswahl", "Wohnsitzland", ["Wohnsitzland"], p.wohnsitzland);
    for (const s of String(p.staatsangehoerigkeit || "").split(/\s*[,;/]\s*/).filter(Boolean)) {
      await setze("auswahl", "Staatsangehörigkeit", ["Staatsangehoerigkeit"], s);
    }
    // Art des wirtschaftlichen Interesses (Auswahl „Art“) und „Umfang in Prozent“
    if (p.artWahl?.length) {
      const sel = [...document.querySelectorAll("mat-select")].filter(sichtbar).find((e) => bezeichnung(e) === "art")
        || [...document.querySelectorAll("mat-select")].filter(sichtbar).find((e) => bezeichnung(e).startsWith("art"));
      if (sel) {
        const r = await auswaehlen(sel, ...p.artWahl);
        log(`Art: ${r.ok ? p.artText : `„${p.artText}“ bitte von Hand wählen (${r.angebot})`}`, r.ok);
        await warte(400);
      } else log("Art: Feld nicht gefunden", false);
      if (p.umfang !== "" && p.umfang != null) await setze("text", "Umfang in Prozent", ["Umfang in Prozent", "Umfang"], p.umfang);
      if (p.erlaeuterung) {
        const ta = [...document.querySelectorAll("textarea")].filter(sichtbar).pop();
        if (ta) { tippen(ta, p.erlaeuterung); log("Erläuterung eingetragen"); }
      }
    }
    log("Bitte prüfen, dann im Register „Weiter“ bzw. die nächste Person anlegen.");
  }

  // ---------- Fenster ----------
  // Das Fenster liegt als Popover in der obersten Ebene; öffnet das Register einen Dialog, wird es wieder nach oben geholt.
  let box = null;
  function oben() {
    if (!box || !box.isConnected || !box.showPopover) return;
    try { box.hidePopover(); } catch { /* */ }
    try { box.showPopover(); } catch { /* */ }
  }
  let ebenen = 0;
  function wachen() {
    const zahl = () => document.querySelectorAll(".cdk-overlay-pane, dialog[open], mat-dialog-container, [role=dialog]").length;
    ebenen = zahl();
    const t = setInterval(() => {
      if (!box || !box.isConnected) return clearInterval(t);
      const z = zahl();
      if (z > ebenen) oben();
      ebenen = z;
    }, 400);
  }
  function anzeigen(neu) {
    document.getElementById("tr-ausfuellen")?.remove();
    box = neu;
    if (box.showPopover) { box.setAttribute("popover", "manual"); box.style.margin = "0"; box.style.inset = "auto 16px 16px auto"; }
    document.body.append(box);
    if (box.showPopover) box.showPopover();
    wachen();
  }
  function fenster(d) {
    const box = document.createElement("div");
    box.id = "tr-ausfuellen";
    box.setAttribute("style", "position:fixed;z-index:2147483647;bottom:16px;right:16px;width:340px;max-height:80vh;overflow:auto;background:#fff;color:#000;border:2px solid #1f5f99;border-radius:8px;padding:10px;font:13px/1.4 system-ui,sans-serif;box-shadow:0 4px 20px rgba(0,0,0,.3)");
    // Kopfzeile: zum Verschieben ziehen, "–" klappt das Fenster ein
    const kopf = document.createElement("div");
    kopf.setAttribute("style", "display:flex;align-items:center;gap:6px;font-weight:600;margin:-10px -10px 6px;padding:6px 10px;background:#1f5f99;color:#fff;cursor:move;user-select:none;border-radius:5px 5px 0 0");
    kopf.title = "Zum Verschieben ziehen";
    const titel = document.createElement("span");
    titel.textContent = `Ausfüllen: ${d.firma}`;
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
      box.style.width = zu ? "220px" : "340px";
      kopf.style.marginBottom = zu ? "-10px" : "6px";
      kopf.style.borderRadius = zu ? "5px" : "5px 5px 0 0";
      window.__trMini = zu;
    };
    kopf.append(titel, mini);
    kopf.addEventListener("pointerdown", (e) => {
      if (e.target === mini) return;
      const r = box.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      kopf.setPointerCapture(e.pointerId);
      const ziehen = (ev) => {
        const x = Math.max(0, Math.min(innerWidth - 60, ev.clientX - dx));
        const y = Math.max(0, Math.min(innerHeight - 30, ev.clientY - dy));
        box.style.inset = `${y}px auto auto ${x}px`;
        window.__trPos = box.style.inset;
      };
      const los = () => { kopf.removeEventListener("pointermove", ziehen); kopf.removeEventListener("pointerup", los); };
      kopf.addEventListener("pointermove", ziehen);
      kopf.addEventListener("pointerup", los);
      e.preventDefault();
    });
    const knopf = (text, fn) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.setAttribute("style", "display:block;width:100%;margin:3px 0;padding:5px 8px;text-align:left;cursor:pointer");
      b.onclick = async () => { b.disabled = true; try { await fn(); } catch (err) { log(`Fehler: ${err.message}`, false); } b.disabled = false; };
      return b;
    };
    protokoll = document.createElement("div");
    protokoll.setAttribute("style", "margin-top:6px;border-top:1px solid #ccc;padding-top:6px");
    const zu = knopf("Schließen", () => { box.remove(); delete window.__trDaten; });
    inhalt.append(knopf("Schritt 1: Gesellschaft", () => schritt1(d)), knopf("Schritt 3: Zeitraum und Art", () => schritt3(d)),
      ...d.personen.map((p, i) => knopf(`Schritt 4: ${i + 1}. ${[p.vorname, p.nachname].join(" ")}`, () => person(p, d))), protokoll, zu);
    box.append(kopf, inhalt);
    anzeigen(box);
    if (window.__trPos) box.style.inset = window.__trPos;
    if (window.__trMini) mini.click();
  }

  function datenPruefen(text) {
    const j = JSON.parse(text);
    if (j.marke !== MARKE) throw new Error("falsche Daten");
    return j;
  }
  async function start() {
    if (!/transparenzregister\.de$/.test(location.hostname) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      alert("Bitte im Transparenzregister (Eintragung) anklicken.");
      return;
    }
    if (window.__trDaten) return fenster(window.__trDaten);
    let d = null;
    try { d = datenPruefen(await navigator.clipboard.readText()); } catch { /* keine Berechtigung oder andere Daten */ }
    if (d) { window.__trDaten = d; return fenster(d); }
    // Zwischenablage nicht lesbar: Feld zum Einfügen anbieten
    const box = document.createElement("div");
    box.id = "tr-ausfuellen";
    box.setAttribute("style", "position:fixed;z-index:2147483647;bottom:16px;right:16px;width:340px;background:#fff;color:#000;border:2px solid #1f5f99;border-radius:8px;padding:10px;font:13px system-ui,sans-serif");
    box.innerHTML = "<div style='font-weight:600;margin-bottom:6px'>Daten aus dem Tool hier einfügen (Strg+V):</div>";
    const ta = document.createElement("textarea");
    ta.setAttribute("style", "width:100%;height:60px");
    ta.addEventListener("input", () => {
      try { const j = datenPruefen(ta.value); window.__trDaten = j; fenster(j); } catch { ta.style.borderColor = "#b42318"; }
    });
    box.append(ta);
    anzeigen(box);
    ta.focus();
  }
  start();
}

export function ausfuellenUrl() {
  return "javascript:" + encodeURIComponent(`(${trAusfuellen.toString()})();void 0`);
}

export { trAusfuellen };
