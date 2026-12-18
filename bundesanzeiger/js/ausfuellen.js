// Lesezeichen „BAnz ausfüllen“: läuft auf der Publikations-Plattform des Bundesanzeigers und setzt die Werte,
// die das Tool vorher in die Zwischenablage kopiert hat. Nichts wird gesendet oder gespeichert; abgeschickt wird
// nur von Hand. Zwei Wege: „Automatisch“ sucht die Felder über ihre Beschriftung; sonst ins Feld klicken und im
// Fenster beim passenden Wert „einsetzen“ drücken (funktioniert in jedem Feld, auch im Text-Editor).

function banzAusfuellen(W, D0) {
  // Im Helferfenster läuft dieser Code dauerhaft weiter und bedient die jeweils geladene Seite des Hauptfensters (W).
  const helfer = !!W;
  W = W || self;
  const window = W, document = W.document, location = W.location, Event = W.Event, CSS = W.CSS;
  const HTMLInputElement = W.HTMLInputElement, HTMLTextAreaElement = W.HTMLTextAreaElement;
  const MARKE = "BANZ-AUSFUELLEN-1";
  const norm = (s) => String(s || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
  const warte = (ms) => new Promise((r) => setTimeout(r, ms));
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


  // ---------- Seiten der Publikations-Plattform (Feldnamen Stand 18.12.2026) ----------
  const q = (sel) => [...document.querySelectorAll(sel)].find((e) => e.type === "hidden" || sichtbar(e) || e.type === "radio" || e.tagName === "SELECT") || null;
  const nameEndet = (endung, tag = "input, select, textarea") => q(`${tag.split(",").map((t) => `${t.trim()}[name$="${endung}"]`).join(",")}`);
  function radio(name, wert, endet = false) {
    const r = [...document.querySelectorAll(`input[type=radio]${endet ? `[name$="${name}"]` : `[name="${CSS.escape(name)}"]`}`)].find((e) => e.value === wert);
    if (!r) return false;
    if (!r.checked) r.click();
    if (!r.checked) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
    return true;
  }
  function wahl(e, ...texte) {
    // Auswahlliste nach Optionstext (Anfang oder enthalten); bootstrap-select (selectpicker) mit auffrischen
    if (!e) return false;
    const opts = [...e.options];
    let o = null;
    for (const t of texte.map(norm)) { o = opts.find((x) => norm(x.text) === t) || opts.find((x) => norm(x.text).startsWith(t)) || opts.find((x) => norm(x.text).includes(t)); if (o) break; }
    if (!o) return false;
    e.value = o.value;
    o.selected = true;
    e.dispatchEvent(new Event("change", { bubbles: true }));
    try { if (window.jQuery) { window.jQuery(e).trigger("change"); if (window.jQuery.fn.selectpicker) window.jQuery(e).selectpicker("refresh"); } } catch { /* */ }
    return true;
  }
  function leeren(e) {
    if (!e) return;
    if (e.tagName === "SELECT") { if (e.selectedIndex > 0) { e.selectedIndex = 0; e.dispatchEvent(new Event("change", { bubbles: true })); try { window.jQuery?.(e).selectpicker?.("refresh"); } catch { /* */ } } }
    else if (e.type === "checkbox") { if (e.checked) e.click(); }
    else if (e.value) tippen(e, "");
  }
  const setz = (e, wert, titel) => { if (!e) { log(`${titel}: Feld nicht gefunden`, false); return false; } tippen(e, wert); log(`${titel}: ${wert || "(leer – bitte von Hand eintragen)"}`, !!wert); return true; };
  // Weiter-Knöpfe der klassischen Seiten (Zurück-Knöpfe heißen ähnlich, z. B. reg_companyextratoreg_companyconfirm)
  const VORWAERTS = ["(page.navid=reg_customertypetoreg_upgradedata)", "(page.navid=reg_companydecidetoreg_companydata)", "(page.navid=reg_companydatatoreg_companyconfirm)",
    "(page.navid=reg_companyconfirmtoreg_companyextra)", "(page.navid=reg_companyextratoreg_addressdata)", "(page.navid=reg_addressdatatoreg_billingdata)", "(page.navid=eorder_categorytoeorder_category2)"];
  function weiterKnopf() {
    return [...document.querySelectorAll("button.btn-next, button")].find((b) => sichtbar(b) && /^weiter$/i.test(b.textContent.trim()) && !b.closest("#banz-ausfuellen"))
      || [...document.querySelectorAll("input[type=submit][name*='page.navid='], input[type=image][name*='page.navid=']")].find((b) => sichtbar(b) && /^weiter/i.test((b.value || b.alt || b.title || "").trim()))
      || [...document.querySelectorAll("input[type=submit][name*='page.navid=']")].find((b) => VORWAERTS.includes(b.name) && sichtbar(b))
      || null;
  }
  function gericht(e, d) {
    // "Frankfurt (Oder)" ↔ "Frankfurt/Oder", "Charlottenburg (Berlin)" ↔ "Berlin (Charlottenburg)"
    if (!e) return false;
    const w = new Set(norm(d.registergericht).split(" ").filter(Boolean));
    const o = [...e.options].find((x) => { const v = norm(x.text).split(" ").filter(Boolean); return v.length && v.length === w.size && v.every((t) => w.has(t)); })
      || [...e.options].find((x) => norm(x.text) && norm(x.text).split(" ")[0] === norm(d.registergericht).split(" ")[0]);
    return o ? wahl(e, o.text) : false;
  }

  const SEITEN = [
    { name: "Kunde anlegen: Kundenart", da: () => document.querySelector('input[name="accountdata.client.ba_publishingdata.customer_type_and_descision"]'),
      tun: () => log(radio("accountdata.client.ba_publishingdata.customer_type_and_descision", "company_a") ? "Kundenart: Firma mit Sitz in Deutschland, eingetragen im Register" : "Kundenart nicht gefunden", true) },
    { name: "Kunde anlegen: Registerzuordnung", da: () => document.querySelector('input[name="accountdata.client.ba_publishingdata.register_assignment"]'),
      tun: () => log(radio("accountdata.client.ba_publishingdata.register_assignment", "company_register") ? "Handels-/Genossenschaftsregister gewählt" : "Registerzuordnung nicht gefunden", true) },
    { name: "Kunde anlegen: Firma im Register wählen", da: () => document.querySelector('input[type=radio][name="accountdata.registered_company_list.selected"]'),
      tun: (d) => {
        const r = [...document.querySelectorAll('input[type=radio][name="accountdata.registered_company_list.selected"]')];
        const lab = (e) => norm((document.querySelector(`label[for="${CSS.escape(e.id)}"]`) || e.closest("label") || e.parentElement || {}).textContent);
        const f = norm(d.firma);
        const t = r.length === 1 ? r[0] : r.find((e) => lab(e) === f) || r.find((e) => lab(e).startsWith(f));
        if (t) { t.click(); log(`Treffer gewählt: ${lab(t) || "einziger Treffer"}`); } else log(`${r.length} Treffer – bitte den richtigen selbst anklicken`, false);
      },
      weiter: () => document.querySelector('input[type=submit][name="(page.navid=reg_companydatatoreg_companyconfirm)"]') },
    { name: "Kunde anlegen: Firma im Register suchen", da: () => document.querySelector('[name="accountdata.registered_company_list.register_court"]'),
      tun: (d) => {
        const g = document.querySelector('[name="accountdata.registered_company_list.register_court"]');
        log(gericht(g, d) ? `Registergericht: ${g.options[g.selectedIndex].text}` : `Registergericht „${d.registergericht}“ bitte selbst wählen`, !!g.value && g.selectedIndex > 0);
        log(wahl(document.querySelector('[name="accountdata.registered_company_list.register_type"]'), `[${d.registerart}]`.toLowerCase().replace(/[[\]]/g, ""), d.registerart) ? `Registerart: ${d.registerart}` : "Registerart bitte selbst wählen", true);
        setz(document.querySelector('[name="accountdata.registered_company_list.register_number"]'), d.registernummer, "Registernummer");
        setz(document.querySelector('[name="accountdata.registered_company_list.company_name_index"]'), d.firma, "Firmenname");
      },
      weiter: () => document.querySelector('input[type=submit][name="(page.navid=reg_companydatatoreg_companydata_search)"]'), weiterText: "Suchen ›" },
    { name: "Kunde anlegen: Weitere Firmendaten", da: () => document.querySelector('[name="accountdata.client.ba_publishingdata.company_type_id"]'),
      tun: (d) => {
        log(wahl(document.querySelector('[name="accountdata.client.ba_publishingdata.company_type_id"]'), "keine spezielle Gesellschaftsart") ? "Gesellschaftsart: keine spezielle" : "Gesellschaftsart bitte wählen", true);
        // Geschäftsjahresende bleibt leer (optional, meist nicht bekannt)
      },
      weiter: () => document.querySelector('input[type=submit][name="(page.navid=reg_companyextratoreg_addressdata)"]') },
    { name: "Kunde anlegen: Anschrift", da: () => document.querySelector('[name="accountdata.client.ba_publishingdata.ba_addressdata.houseaddress.company"]'),
      tun: (d) => {
        const P = "accountdata.client.ba_publishingdata.ba_addressdata.houseaddress.";
        const f = (n) => document.querySelector(`[name="${P}${n}"]`);
        setz(f("company"), d.firma, "Name der Firma");
        log(wahl(f("ba_country_id"), "Deutschland") ? "Staat: Deutschland" : "Staat bitte wählen", true);
        setz(f("zipcode"), d.plz, "PLZ");
        setz(f("town"), d.ort, "Ort");
        setz(f("street"), [d.strasse, d.hausnummer].filter(Boolean).join(" "), "Straße + Hausnummer");
        setz(document.querySelector('[name="accountdata.client.ba_publishingdata.customer_sign"]'), d.uvz, "Kennzeichen (UVZ)");
      } },
    { name: "Auftrag: Kunden wählen", da: () => document.querySelector('[name="client_list.customer_sign"]'),
      tun: (d) => {
        // Firmenname und Kennzeichen (UVZ) zusammen; fehlt eins, nur das andere
        if (!d.firma && !d.uvz) return log("Weder Firma noch UVZ im Tool – Kunde bitte selbst suchen", false);
        const fa = document.querySelector('[name="client_list.company"]'), ke = document.querySelector('[name="client_list.customer_sign"]');
        if (d.firma) setz(fa, d.firma, "Firmenname"); else if (fa) tippen(fa, "");
        if (d.uvz) setz(ke, d.uvz, "Kennzeichen (UVZ)"); else if (ke) tippen(ke, "");
        log("„Filtern“ drücken, dann den Kunden in der Liste anklicken. Kein Treffer? Kennzeichen leeren und nochmal filtern (älterer Kunde).");
      },
      weiter: () => document.querySelector('input[type=submit][name="(page.navid=eorder_choose_customertoeorder_choose_customer_refresh)"]'), weiterText: "Filtern ›" },
    { name: "Auftrag: Veröffentlichungsbereich", da: () => document.querySelector('input[name="publication.selected_category"]'),
      tun: (d) => {
        // ältere kopierte Daten haben keinen Bereich: aus der Rechtsform ableiten (GmbH/UG 6-9, AG 6-7, eG 6-10)
        const rf = `${d.rechtsform || ""} ${d.firma || ""}`;
        const kat = d.kategorie || (/aktien|\bAG\b|\bSE\b/i.test(rf) ? "6-7" : /genossen|\beG\b/i.test(rf) ? "6-10" : "6-9");
        const ber = d.bereich || { "6-7": "Aktiengesellschaften (AG, SE)", "6-10": "Genossenschaften (eG, SCE)", "6-9": "Gesellschaften mit beschränkter Haftung" }[kat];
        log(radio("publication.selected_category", kat) ? `Bereich: ${ber}` : `Bereich „${ber}“ bitte selbst wählen`, true);
      },
      weiter: () => document.querySelector('input[type=submit][name="(page.navid=eorder_categorytoeorder_category2)"]') },
    { name: "Auftrag: Art des Auftrags", da: () => document.querySelector('input[type=radio][name$=":message-type-radio"]'),
      tun: () => log(radio(":message-type-radio", "NEW", true) ? "Eine neue Veröffentlichung" : "bitte „Eine neue Veröffentlichung“ wählen", true) },
    { name: "Auftrag: Art der Veröffentlichung", da: () => document.querySelector('select[name$=":publicationSelect"]'),
      tun: (d) => {
        // ältere kopierte Daten: Art aus dem Text ableiten
        const art = d.anlassText || (/herabsetz/i.test(d.text || "") ? "Kapitalherabsetzung" : "Liquidation");
        log(wahl(document.querySelector('select[name$=":publicationSelect"]'), art) ? `Art: ${art}` : `„${art}“ bitte selbst wählen`, true);
      } },
    { name: "Auftrag: Text und Unterzeichner", da: () => document.querySelector('[name$=":signerInput"]'),
      tun: (d) => {
        const t = document.querySelector('[name$=":firstStandardTextInput"]');
        if (t && !t.value.trim() && d.text) setz(t, d.text, "Text");
        else if (t) log("Standardtext der Plattform bleibt – bitte lesen");
        setz(document.querySelector('[name$=":signerInput"]'), d.unterzeichner.replace(/\n/g, ", "), "Unterzeichner");
      } },
    { name: "Auftrag: Termin", da: () => document.querySelector('input[type=radio][name$=":date-type-group"]'),
      tun: async (d) => {
        if (d.termin) {
          radio(":date-type-group", "2", true);
          await warte(900);
          const f = document.querySelector('input[name$=":customerDate1"]');
          if (f) { tippen(f, d.termin); log(`Termin: ${d.termin} (Wirksamkeit)`); } else log(`„Auswahl eines Termins“: ${d.termin} bitte eintragen`, false);
        } else log(radio(":date-type-group", "0", true) ? "Übliche Bearbeitungszeit" : "Termin bitte wählen", true);
      } },
    { name: "Auftrag: Rechnung", da: () => document.querySelector('[name$="bill-address-panel:company"]'),
      tun: async (d) => {
        const alle = [...document.querySelectorAll('[name*="bill-address-panel:"], [name*="receiver-address-panel:"]')].filter((e) => !/address-type-radio/.test(e.name));
        for (const e of alle) leeren(e);
        log("Vorbelegung (Name, Telefon, E-Mail …) geleert");
        const b = (n) => document.querySelector(`[name$="bill-address-panel:${n}"]`);
        setz(b("company"), d.firmaAnzeige || d.firma, "Rechnung an");
        setz(b("publication.your_reference"), d.uvz, "Ihr Zeichen (UVZ)");
        log(wahl(b("country-select"), "Deutschland") ? "Land: Deutschland" : "Land bitte wählen", true);
        await warte(500);
        setz(b("city-panel:zipcode"), d.plz, "PLZ");
        setz(b("city-panel:city"), d.ort, "Ort");
        radio("bill-address-panel:address-type-radio", "STREET", true);
        await warte(300);
        setz(b("street"), [d.strasse, d.hausnummer].filter(Boolean).join(" "), "Anschrift");
        // abweichende Versandadresse: Liquidator mit Anschrift aus dem Beglaubigungsvermerk
        const v = d.versand;
        const r = (n) => document.querySelector(`[name$="receiver-address-panel:${n}"]`);
        if (v && r("lastname")) {
          if (v.anrede) wahl(r("salutation-select"), v.anrede);
          setz(r("name"), v.vorname, "Versand an: Vorname");
          setz(r("lastname"), v.nachname, "Versand an: Nachname");
          if (r("country-select")) wahl(r("country-select"), "Deutschland");
          await warte(500);
          setz(r("city-panel:zipcode"), v.plz, "Versand an: PLZ");
          setz(r("city-panel:city"), v.ort, "Versand an: Ort");
          radio("receiver-address-panel:address-type-radio", "STREET", true);
          await warte(300);
          setz(r("street"), [v.strasse, v.hausnummer].filter(Boolean).join(" "), "Versand an: Anschrift");
        } else if (v) log("Abweichende Versandadresse: Felder nicht gefunden – evtl. erst aufklappen, dann „Diese Seite ausfüllen“", false);
        else log("Keine Anschrift eines Liquidators gefunden – abweichende Versandadresse bitte selbst eintragen", false);
        const mail = document.querySelector('[name$="receiver-address-panel:email"]');
        if (mail) { mail.style.background = "#fff3b0"; mail.scrollIntoView({ block: "center" }); }
        log("E-Mail für den Rechnungsversand bitte selbst eintragen und bestätigen", false);
      } },
  ];
  function seiteErkennen() { return SEITEN.find((s) => s.da()) || null; }
  async function seiteAusfuellen(d, weiter = false) {
    protokoll.replaceChildren();
    const s = seiteErkennen();
    if (!s) { log("Diese Seite kenne ich nicht – „Automatisch (Beschriftungen)“ oder „einsetzen“ benutzen.", false); return; }
    const t = document.createElement("div");
    t.textContent = s.name;
    t.style.fontWeight = "600";
    protokoll.append(t);
    await s.tun(d);
    const w = (s.weiter && s.weiter()) || weiterKnopf();
    if (weiter && w) { log("weiter …"); await warte(400); w.click(); }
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
        box.style.inset = `${Math.max(0, Math.min(window.innerHeight - 30, ev.clientY - dy))}px auto auto ${Math.max(0, Math.min(window.innerWidth - 60, ev.clientX - dx))}px`;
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
      b.onclick = async () => { b.disabled = true; try { await fn(); } catch (err) { log(`Fehler: ${err.message}`, false); } b.disabled = false; };
      return b;
    };
    const blau = "display:block;width:100%;margin:2px 0 6px;font-weight:600;background:#1f5f99;color:#fff;border:0;border-radius:4px;padding:7px";
    const s = seiteErkennen();
    const seite = document.createElement("div");
    seite.id = "banz-seite";
    seite.textContent = s ? `Erkannt: ${s.name}` : "Seite nicht erkannt";
    seite.setAttribute("style", "color:#555;margin-bottom:4px");
    const auto = knopf("Diese Seite ausfüllen", () => seiteAusfuellen(d, false), blau);
    const autoW = knopf("Ausfüllen und weiter ›", () => seiteAusfuellen(d, true), blau.replace("#1f5f99", "#1a7f37"));
    const mehr = document.createElement("details");
    const sum = document.createElement("summary");
    sum.textContent = "Einzelne Werte einsetzen / andere Seiten";
    sum.style.cursor = "pointer";
    const erkl = document.createElement("div");
    erkl.textContent = "Ins Feld der Plattform klicken, dann hier „einsetzen“.";
    erkl.setAttribute("style", "color:#555;margin:4px 0");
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
    const zu = knopf(helfer ? "Beenden" : "Schließen", () => { box.remove(); delete window.__banzDaten; if (helfer) { clearInterval(wache); self.__banzBeenden?.(); } }, "margin-top:6px");
    mehr.append(sum, knopf("Automatisch (nach Beschriftungen)", () => automatisch(d), "margin:4px 0"), erkl, tabelle);
    inhalt.append(seite, auto, autoW, protokoll, mehr, zu);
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
  // Helfer-Rahmen: Die Plattform lädt bei jedem Schritt neu (und trennt Popups ab). Darum wird die Plattform im selben Tab
  // in einem Rahmen (iframe, gleiche Adresse) angezeigt; dieser Code bleibt im Tab und füllt jede neu geladene Seite aus.
  function helferOeffnen(d) {
    if (self.__banzNeu) { self.__banzNeu(d); return true; }   // Helfer läuft schon: neue Daten übernehmen
    if (window !== window.top) return false;
    let rahmen;
    try {
      rahmen = document.createElement("iframe");
      rahmen.src = location.href;
      rahmen.setAttribute("style", "position:fixed;inset:0;width:100vw;height:100vh;border:0;margin:0;z-index:2147483646;background:#fff");
      document.body.append(rahmen);
      document.documentElement.style.overflow = "hidden";
    } catch { return false; }
    self.__banzRahmen = rahmen;
    let doc = null, versuche = 0;
    const t = setInterval(() => {
      let dd = null;
      try { dd = rahmen.contentDocument; } catch { dd = null; }
      if (!dd || dd.URL === "about:blank") {
        if (++versuche > 25) {   // Plattform lässt sich nicht im Rahmen anzeigen: zurück zur normalen Seite
          clearInterval(t); rahmen.remove(); document.documentElement.style.overflow = ""; delete self.__banzRahmen;
          fenster(d); log("Der Helfer kann hier nicht dauerhaft laufen – Lesezeichen bitte auf jeder Seite anklicken.", false);
          if (seiteErkennen()) seiteAusfuellen(d, false);
        }
        return;
      }
      versuche = 0;
      if (!dd.body || dd.readyState === "loading" || dd === doc) return;
      doc = dd;
      try { document.title = dd.title; history.replaceState(null, "", rahmen.contentWindow.location.href); } catch { /* */ }
      banzAusfuellen(rahmen.contentWindow, d);
    }, 400);
    self.__banzNeu = (nd) => { d = nd; doc = null; };
    self.__banzBeenden = () => { clearInterval(t); let u = location.href; try { u = rahmen.contentWindow.location.href; } catch { /* */ } location.href = u; };
    return true;
  }

  let wache = null;
  async function start() {
    if (helfer) {
      // neue Seite im Hauptfenster: Fenster zeigen und ausfüllen; Seitenwechsel ohne Neuladen ebenfalls erkennen
      fenster(D0);
      let zuletzt = seiteErkennen()?.name || "";
      if (zuletzt) seiteAusfuellen(D0, false);
      wache = setInterval(() => {
        try {
          if (W.closed || W.document !== document) return clearInterval(wache);
          if (!box.isConnected) document.body.append(box);
          const s = seiteErkennen();
          if (s && s.name !== zuletzt) {
            zuletzt = s.name;
            const k = document.getElementById("banz-seite");
            if (k) k.textContent = `Erkannt: ${s.name}`;
            seiteAusfuellen(D0, false);
          }
        } catch { clearInterval(wache); }
      }, 800);
      return;
    }
    if (!/(?:^|\.)(?:publikations-plattform\.de|bundesanzeiger\.de|unternehmensregister\.de)$/.test(location.hostname) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.protocol !== "file:") {
      alert("Bitte auf der Publikations-Plattform des Bundesanzeigers anklicken (Veröffentlichung erfassen).");
      return;
    }
    const los = (d) => {
      window.__banzDaten = d;
      if (helferOeffnen(d)) return;   // ab jetzt bedient der Helfer jede Seite in diesem Tab
      fenster(d);
            if (seiteErkennen()) seiteAusfuellen(d, false);
    };
    // immer zuerst die frisch kopierten Daten nehmen, erst dann die zuletzt benutzten
    let d = null;
    try { d = datenPruefen(await navigator.clipboard.readText()); } catch { /* keine Berechtigung oder andere Daten */ }
    if (d) return los(d);
    if (window.__banzDaten) return los(window.__banzDaten);
    document.getElementById("banz-ausfuellen")?.remove();
    const b = document.createElement("div");
    b.id = "banz-ausfuellen";
    b.setAttribute("style", "position:fixed;z-index:2147483647;bottom:16px;right:16px;width:340px;background:#fff;color:#000;border:2px solid #1f5f99;border-radius:8px;padding:10px;font:13px system-ui,sans-serif");
    const t = document.createElement("div");
    t.textContent = "Daten aus dem Tool hier einfügen (Strg+V):";
    t.setAttribute("style", "font-weight:600;margin-bottom:6px");
    const ta = document.createElement("textarea");
    ta.setAttribute("style", "width:100%;height:60px");
    ta.addEventListener("input", () => { try { const j = datenPruefen(ta.value); b.remove(); los(j); } catch { ta.style.borderColor = "#b42318"; } });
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
