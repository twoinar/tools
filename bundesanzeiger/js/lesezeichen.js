// Lesezeichen „BAnz Felder auslesen“: läuft auf der Publikations-Plattform des Bundesanzeigers und sammelt
// nur die Beschreibung der Formularfelder (Bezeichnung, Name, Typ, Auswahllisten) – keine Eingaben.
// Das Ergebnis erscheint in einem kleinen Fenster zum Kopieren.

function felderAuslesen() {
  const sauber = (s) => (s || "").replace(/\s+/g, " ").trim().slice(0, 160);
  const docs = [document];
  for (const f of document.querySelectorAll("iframe")) {
    try { if (f.contentDocument) docs.push(f.contentDocument); } catch (e) { /* fremde Herkunft */ }
  }
  const felder = [];
  const ueberschriften = [];
  for (const doc of docs) {
    const bezeichnung = (e) => {
      let t = "";
      if (e.id) {
        const l = doc.querySelector(`label[for="${CSS.escape(e.id)}"]`);
        if (l) t = l.innerText;
      }
      if (!t && e.closest("label")) t = e.closest("label").innerText;
      if (!t && e.getAttribute("aria-labelledby")) {
        t = e.getAttribute("aria-labelledby").split(/\s+/).map((i) => (doc.getElementById(i) || {}).innerText || "").join(" ");
      }
      if (!t) {
        // Text direkt davor (z. B. <div>Vorname</div><input>)
        const vorher = e.closest("div, td, li, p")?.previousElementSibling;
        if (vorher) t = vorher.innerText;
      }
      return sauber(t);
    };
    for (const h of doc.querySelectorAll("h1, h2, h3, h4, legend, [role=heading], .step-title, .stepper-title")) {
      const s = sauber(h.innerText);
      if (s && !ueberschriften.includes(s)) ueberschriften.push(s);
    }
    const sel = "input, select, textarea, [role=combobox], [role=listbox], [role=radio], [role=checkbox], [role=switch], [contenteditable=true]";
    for (const e of doc.querySelectorAll(sel)) {
      if (e.type === "hidden" || e.type === "password") continue;
      const f = {
        tag: e.tagName.toLowerCase(), typ: e.type || e.getAttribute("role") || "",
        name: e.getAttribute("name") || "", id: e.id || "", bezeichnung: bezeichnung(e),
        aria: sauber(e.getAttribute("aria-label")), platzhalter: sauber(e.getAttribute("placeholder")),
        formcontrolname: e.getAttribute("formcontrolname") || e.getAttribute("ng-model") || e.getAttribute("v-model") || "",
        klasse: sauber(String(e.className || "")).slice(0, 100), pflicht: e.required || e.getAttribute("aria-required") === "true",
        sichtbar: !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length),
      };
      if (e.tagName === "SELECT") f.optionen = [...e.options].slice(0, 60).map((o) => sauber(o.text) + (o.value && o.value !== o.text ? ` [${o.value}]` : ""));
      if (e.type === "radio" || e.type === "checkbox") f.wert = e.value; // Optionswert, keine Eingabe
      felder.push(f);
    }
    for (const b of doc.querySelectorAll("button, [role=button], a.btn")) {
      const s = sauber(b.innerText || b.getAttribute("aria-label"));
      if (s && s.length < 60) felder.push({ tag: "button", bezeichnung: s, id: b.id || "", klasse: sauber(String(b.className || "")).slice(0, 100) });
    }
  }
  const ergebnis = JSON.stringify({
    werkzeug: "BAnz Felder auslesen 1", seite: location.host + location.pathname + location.hash.split("?")[0],
    stand: new Date().toISOString().slice(0, 16), titel: sauber(document.title), ueberschriften, felder,
  }, null, 1);

  const alt = document.getElementById("banz-felder-fenster");
  if (alt) alt.remove();
  const box = document.createElement("div");
  box.id = "banz-felder-fenster";
  box.setAttribute("style", "position:fixed;z-index:2147483647;top:20px;right:20px;width:480px;max-width:90vw;background:#fff;color:#000;border:2px solid #1f5f99;border-radius:8px;padding:12px;font:14px system-ui,sans-serif;box-shadow:0 4px 20px rgba(0,0,0,.3)");
  const titel = document.createElement("div");
  titel.textContent = `Formularfelder: ${felder.length} gefunden (nur Bezeichnungen, keine Eingaben)`;
  titel.setAttribute("style", "font-weight:600;margin-bottom:6px");
  const ta = document.createElement("textarea");
  ta.value = ergebnis;
  ta.readOnly = true;
  ta.setAttribute("style", "width:100%;height:220px;font:12px monospace;box-sizing:border-box");
  const kopieren = document.createElement("button");
  kopieren.textContent = "Kopieren";
  kopieren.setAttribute("style", "margin:6px 6px 0 0;padding:6px 14px;font-weight:600");
  kopieren.onclick = () => {
    ta.select();
    const ok = () => { kopieren.textContent = "Kopiert ✓"; };
    if (navigator.clipboard) navigator.clipboard.writeText(ergebnis).then(ok, () => { document.execCommand("copy"); ok(); });
    else { document.execCommand("copy"); ok(); }
  };
  const zu = document.createElement("button");
  zu.textContent = "Schließen";
  zu.setAttribute("style", "margin-top:6px;padding:6px 14px");
  zu.onclick = () => box.remove();
  box.append(titel, ta, kopieren, zu);
  document.body.appendChild(box);
}

export function lesezeichenUrl() {
  return "javascript:" + encodeURIComponent(`(${felderAuslesen.toString()})();void 0`);
}

export { felderAuslesen };
