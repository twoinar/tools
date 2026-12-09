// Kernlogik – läuft im Browser und (zum Testen) in Node.
// mupdf: Unterschriften löschen, Straßen echt entfernen (Schwärzung ohne Kasten)
// pdf-lib: „gez. …“ und Abschriftsvermerk schreiben

export const SIG_TYPES = ['Stamp', 'Ink'];

// ---------- Wem gehört eine Anschrift? ----------
// Nur Wohnanschriften natürlicher Personen werden gekürzt. Steht vor „Anschrift:“ (seit dem letzten
// Geburtsdatum bzw. seit dem Beginn des Eintrags) ein Hinweis auf eine Gesellschaft, Bank, Behörde oder
// eine Geschäfts-/Dienstanschrift, bleibt die Anschrift (nicht angehakt). Entscheidend ist, welcher Hinweis
// näher an der Anschrift steht: „geboren“ (Person) oder z. B. „GmbH“ (Gesellschaft).
const PERSON_RX = /\b(geboren|geb\.|geburtsdatum)/gi;
const FIRMA_RX = new RegExp([
  String.raw`\b(GmbH|gGmbH|mbH|AG|UG|KG|OHG|GbR|KGaA|SE|PartG\w*|eG|e\.\s?G\.|e\.\s?V\.|e\.\s?K\.|Ltd\.?|Inc\.?|S\.à\s?r\.l\.|B\.V\.|N\.V\.)(?=[\s,;.)]|$)`,
  String.raw`(Aktiengesellschaft|Kommanditgesellschaft|Gesellschaft\b|Genossenschaft|Stiftung|Verein\b|Sparkasse|Bank\b|Volksbank|Raiffeisenbank|Bausparkasse|Versicherung)`,
  String.raw`(Handels|Vereins|Genossenschafts|Partnerschafts)register|\bHR[AB]\b|\bmit\s+(dem\s+)?Sitz\b|\bSitz\s+(in|der)\b`,
  String.raw`(geschäfts|dienst|kanzlei|büro)ansässig|Geschäftsanschrift|Geschäftsadresse|Dienstanschrift|Kanzleianschrift|Büroanschrift|Firmenanschrift`,
  String.raw`\b(die|der)\s+(Stadt|Gemeinde|Landeshauptstadt|Hansestadt|Landkreis|Amt|Bundesrepublik|Land\s+\w+)\b|Körperschaft|Anstalt\s+des\s+öffentlichen|Kirchengemeinde|Bistum|Erzbistum`,
].join('|'), 'gi');
function letzteFundstelle(rx, text) { let last = -1, m; rx.lastIndex = 0; while ((m = rx.exec(text))) last = m.index; return last; }
// davor: Text vor „Anschrift:“ (aktuelle Zeile + vorige Zeilen des Eintrags); Ergebnis: Grund oder ''
function firmenHinweis(davor) {
  const f = letzteFundstelle(FIRMA_RX, davor), pers = letzteFundstelle(PERSON_RX, davor);
  if (f < 0 || pers > f) return '';
  FIRMA_RX.lastIndex = 0; let m, grund = ''; while ((m = FIRMA_RX.exec(davor))) grund = m[0];
  return grund.trim();
}

// ---------- Text in sichtbare Zeilen mit Zeichenpositionen zerlegen ----------
function pageLines(page) {
  const chars = [];
  page.toStructuredText('preserve-whitespace').walk({
    onChar(c, origin, font, size, quad) {
      const xs = [quad[0], quad[2], quad[4], quad[6]], ys = [quad[1], quad[3], quad[5], quad[7]];
      chars.push({ c, base: origin[1], size,
        x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys),
        serif: /serif|times|roman|georgia|garamond|cambria/i.test(font.getName()) && !/sans/i.test(font.getName()) });
    }
  });
  chars.sort((a, b) => a.base - b.base || a.x0 - b.x0);
  const rows = [];
  for (const ch of chars) {
    const r = rows.find(r => Math.abs(r.base - ch.base) < 2);
    if (r) r.chars.push(ch); else rows.push({ base: ch.base, chars: [ch] });
  }
  return rows.map(r => {
    r.chars.sort((a, b) => a.x0 - b.x0);
    let text = '', map = [];               // map[i] = Zeichenobjekt oder null (eingefügtes Leerzeichen)
    let prev = null;
    for (const ch of r.chars) {
      const isSpace = /\s/.test(ch.c);
      if (prev && !isSpace && !/\s/.test(prev.c) && ch.x0 - prev.x1 > ch.size * 0.2) { if (!text.endsWith(' ')) { text += ' '; map.push(null); } }
      if (isSpace) { if (!text.endsWith(' ') && text.length) { text += ' '; map.push(ch); } }
      else { text += ch.c; map.push(ch); }
      prev = ch;
    }
    while (text.endsWith(' ')) { text = text.slice(0, -1); map.pop(); }
    const y0 = Math.min(...r.chars.map(c => c.y0)), y1 = Math.max(...r.chars.map(c => c.y1));
    return { text, map, base: r.base, y0, y1, x0: r.chars[0].x0 };
  }).filter(l => l.text);
}

// ---------- Analyse ----------
// Metadaten der Unterschriftsfelder (ProDesk Smart / e-Präsenzbeurkundung)
function sigMeta(a) {
  try {
    const cd = a.getObject().get('TrnCustomData');
    if (!cd || cd.isNull()) return null;
    const o = JSON.parse(cd.asString());
    const f = o['prodesksmart-epbk-signature-field-data'];
    return f ? (typeof f === 'string' ? JSON.parse(f) : f) : null;
  } catch (e) { return null; }
}
// Ist das Bild annähernd quadratisch (rundes Siegel) statt breit (Unterschrift)?
function looksLikeSeal(mupdf, a) {
  try {
    const pix = a.toPixmap(mupdf.Matrix.scale(0.5, 0.5), mupdf.ColorSpace.DeviceRGB, true);
    const w = pix.getWidth(), h = pix.getHeight(), px = pix.getPixels(), nc = pix.getNumberOfComponents() + 1, st = pix.getStride();
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * st + x * nc;
      if (px[i + 3] > 40 && (px[i] < 200 || px[i + 1] < 200 || px[i + 2] < 200)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return false;
    const r = (x1 - x0 + 1) / (y1 - y0 + 1);
    return r > 0.8 && r < 1.25 && (y1 - y0) > 20;
  } catch (e) { return false; }
}

export function analyze(mupdf, bytes) {
  const doc = new mupdf.PDFDocument(bytes);
  const n = doc.countPages();
  const sigs = [], addresses = [], names = [];
  let marker = null;                       // UB: Beginn des Unterschriftsbeglaubigungsvermerks
  let docType = null;                      // 'UB' | 'Beurkundung'
  let inParties = false;                   // Beurkundung: Block der Erschienenen
  const sizes = {}; let serifVotes = 0, allVotes = 0;
  const addName = nm => { nm = nm.trim(); if (nm && !/Notar/.test(nm) && !names.includes(nm)) names.push(nm); };

  let vorher = [];                         // Zeilen seit der letzten Anschrift bzw. dem letzten Eintragsbeginn (seitenübergreifend)
  for (let p = 0; p < n; p++) {
    const page = doc.loadPage(p);
    const lines = pageLines(page);
    lines.forEach(l => {
      if (/^(\d+\.|[a-z]\)|Herrn?\b|Frau\b)/.test(l.text)) vorher = [];   // neuer Eintrag (1. / a) / Herr / Frau)
      vorher.push(l.text); if (vorher.length > 8) vorher.shift();
      l.map.forEach(c => { if (c) { sizes[c.size.toFixed(1)] = (sizes[c.size.toFixed(1)] || 0) + 1; allVotes++; if (c.serif) serifVotes++; } });

      if (!marker && /Unterschrift(en)?\b.*\bvon\s*:/.test(l.text)) { marker = { page: p, y: l.y0 }; docType = 'UB'; }
      if (!docType && /erschienen\b/i.test(l.text)) { docType = 'Beurkundung'; inParties = true; return; }

      // Anschrift: Ort, Straße[,]
      const m = l.text.match(/(^|\s)Anschrift:\s*/);
      if (m) {
        const start = m.index + m[0].length;
        const comma = l.text.indexOf(',', start);
        if (comma > start && comma < l.text.length - 1) {
          const trailing = l.text.trimEnd().endsWith(',');
          const cutFrom = trailing ? comma + 1 : comma;   // bei „…, Straße 12,“ bleibt das Komma nach dem Ort stehen
          const kept = l.text.slice(0, cutFrom);
          const quads = l.map.slice(cutFrom).filter(c => c && !/\s/.test(c.c));
          if (quads.length) {
            const f = quads[0], z = quads[quads.length - 1];
            const davor = vorher.slice(0, -1).join(' ') + ' ' + l.text.slice(0, m.index);
            const firma = firmenHinweis(davor);
            addresses.push({ page: p, original: l.text, result: kept.trimEnd(), firma,
              rect: [f.x0 + (f.x1 - f.x0) * 0.3, l.y0 + 1, z.x1 - (z.x1 - z.x0) * 0.3, l.y1 - 1] });
          }
        }
      }
      if (m) vorher = [l.text.slice(l.text.indexOf('Anschrift:') + 10)];
      // UB: Personen im Vermerk („Herrn Max Mustermann,“)
      if (docType === 'UB' && marker && (p > marker.page || l.y0 >= marker.y)) {
        const nm = l.text.match(/^(Herrn?|Frau)\s+([^,]+?)\s*(,|$)/);
        if (nm) addName(nm[2]);
      }
      // Beurkundung: Erschienene („1. Frau Erika Muster,“ / „Herr Max Muster,“)
      if (docType === 'Beurkundung' && inParties) {
        if (/^(Es handel|Die Beteiligten|Der Notar|Die Erschienene|Der Erschienene|Die Erschienenen)/.test(l.text)) { inParties = false; return; }
        const nm = l.text.match(/^\d+\.\s*(?:(?:Herrn?|Frau)\s+)?([^,]+?)\s*(,|$)/) || l.text.match(/^(?:Herrn?|Frau)\s+([^,]+?)\s*(,|$)/);
        if (nm) addName(nm[1]);
      }
    });
    for (const a of page.getAnnotations()) {
      const t = a.getType();
      if (!SIG_TYPES.includes(t)) continue;
      const b = a.getBounds();
      const meta = sigMeta(a);
      let keep, label, person = '';
      if (meta) {
        keep = meta.type !== 'signer';
        label = keep ? 'Siegelbild / Notarfeld' : 'Unterschrift';
        person = [meta.person?.firstName, meta.person?.lastName].filter(Boolean).join(' ').trim();
      } else if (docType === 'UB' && marker) {
        keep = p > marker.page || (p === marker.page && b[1] > marker.y);
        label = keep ? 'Siegelbild unter dem Vermerk' : 'Unterschrift';
      } else {
        keep = looksLikeSeal(mupdf, a);
        label = keep ? 'Siegelbild (rund erkannt)' : 'Unterschrift';
      }
      sigs.push({ page: p, rect: b, type: t, afterMarker: keep, label, person });
    }
  }
  sigs.sort((x, y) => x.page - y.page || x.rect[1] - y.rect[1] || x.rect[0] - y.rect[0]);
  // Fallback: nichts erkannt → erste „Herr/Frau …,“-Zeile
  if (!names.length) {
    for (let p = 0; p < n && !names.length; p++) for (const l of pageLines(doc.loadPage(p))) {
      const nm = l.text.match(/^(?:\d+\.\s*)?(Herrn?|Frau)\s+([^,]+?)\s*,/); if (nm) { names.push(nm[2]); break; }
    }
  }
  // UVZ-Nummer: „UVZ-Nr. 1234 für 2026“, „UVZ-Nr. W 1234 für 2026“, „UVZ-Nummer 1234/2026“, „UVZ 1234/26“
  let uvz = '';
  for (let p = 0; p < n && !uvz; p++) for (const l of pageLines(doc.loadPage(p))) {
    const u = l.text.match(/UVZ[\s.-]*(?:Nr\.?|Nummer)?\s*:?\s*((?:[A-Za-zÄÖÜ]{1,3}\s?)?\d+)\s*(?:\/|für(?:\s+das\s+Jahr)?|f\.)\s*(\d{2,4})/i);
    if (u) { uvz = u[1].replace(/\s+/g, ' ') + '/' + (u[2].length === 2 ? '20' + u[2] : u[2]); break; }
  }
  const size = +Object.entries(sizes).sort((a, b) => b[1] - a[1])[0]?.[0] || 11;
  return { pages: n, uvz, sigs, addresses, names, size, docType, serif: serifVotes > allVotes / 2, markerFound: !!docType };
}

// Vorschlag, welche Namen an welche Unterschrift kommen
export function suggestSigTexts(info) {
  const persons = info.sigs.filter(s => !s.afterMarker);
  const texts = info.sigs.map(() => '');
  // 1. Name aus dem Unterschriftsfeld selbst, wenn vorhanden
  persons.forEach(s => { if (s.person) texts[info.sigs.indexOf(s)] = 'gez. ' + s.person; });
  const rest = persons.filter(s => !s.person);
  if (!rest.length) return texts;
  const used = persons.filter(s => s.person).map(s => s.person);
  let names = info.names.filter(n => !used.includes(n));
  if (!names.length) names = ['Vorname Nachname'];
  if (rest.length === names.length) rest.forEach((s, i) => texts[info.sigs.indexOf(s)] = 'gez. ' + names[i]);
  else if (rest.length === 1) texts[info.sigs.indexOf(rest[0])] = names.map(n => 'gez. ' + n).join('\n');
  else rest.forEach((s, i) => texts[info.sigs.indexOf(s)] = 'gez. ' + (names[i] || names[names.length - 1]));
  return texts;
}

function wrap(text, font, size, maxW) {
  const out = [];
  text.split(/\n/).forEach(par => {
    let line = '';
    par.split(/\s+/).filter(Boolean).forEach(w => {
      const t = line ? line + ' ' + w : w;
      if (font.widthOfTextAtSize(t, size) > maxW && line) { out.push(line); line = w; } else line = t;
    });
    out.push(line);
  });
  return out;
}

// ---------- Erzeugen ----------
// opts: { sigs:[{use, text}], addresses:[bool], vermerk:{on, text, notes:[...], ortDatum, notar, pos, size, ls} }
export async function build(mupdf, PDFLib, bytes, info, opts) {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;

  // 1. mupdf: Unterschriften löschen, Straßen entfernen
  const doc = new mupdf.PDFDocument(bytes);
  const byPage = {};
  info.sigs.forEach((s, i) => { if (opts.sigs[i].use) (byPage[s.page] = byPage[s.page] || { sigs: [], addr: [] }).sigs.push(s); });
  info.addresses.forEach((a, i) => { if (opts.addresses[i]) (byPage[a.page] = byPage[a.page] || { sigs: [], addr: [] }).addr.push(a); });
  for (const [p, job] of Object.entries(byPage)) {
    const page = doc.loadPage(+p);
    for (const a of [...page.getAnnotations()]) {   // Kopie: Löschen verändert die Liste
      const b = a.getBounds();
      if (job.sigs.some(s => s.type === a.getType() && s.rect.every((v, k) => Math.abs(v - b[k]) < 0.5))) page.deleteAnnotation(a);
    }
    if (job.addr.length) {
      for (const a of job.addr) { const r = page.createAnnotation('Redact'); r.setRect(a.rect); }
      page.applyRedactions(false, 0 /*Bilder behalten*/, 0 /*Linien behalten*/, 0 /*Text entfernen*/);
    }
  }
  const mid = doc.saveToBuffer('garbage,compress').asUint8Array();

  // 2. pdf-lib: Text einsetzen
  const pdf = await PDFDocument.load(mid);
  const pages = pdf.getPages();
  const docFont = await pdf.embedFont(info.serif ? StandardFonts.TimesRoman : StandardFonts.Helvetica);
  const ds = info.size || 11;
  info.sigs.forEach((s, i) => {
    const o = opts.sigs[i];
    if (!o.use || !o.text.trim()) return;
    const page = pages[s.page], H = page.getHeight();
    const lines = o.text.split('\n').filter(t => t.trim());
    const lead = ds * 1.3;
    let y = H - ((s.rect[1] + s.rect[3]) / 2) + (lines.length - 1) * lead / 2 - ds / 3;
    lines.forEach(t => { page.drawText(t, { x: s.rect[0], y, size: ds, font: docFont, color: rgb(0, 0, 0) }); y -= lead; });
  });

  // 3. Abschriftsvermerk
  const v = opts.vermerk;
  if (v.on) {
    const font = await pdf.embedFont(StandardFonts.TimesRoman);
    const size = +v.size, lead = size * 1.45;
    const last = pages[pages.length - 1];
    const { width: W, height: H } = last.getSize();
    const mL = 70, mR = 60, maxW = W - mL - mR;
    let lines = wrap(v.text.trim(), font, size, maxW);
    v.notes.filter(t => t.trim()).forEach(t => { lines = lines.concat([''], wrap(t.trim(), font, size, maxW)); });
    const blockH = (lines.length + 1.2) * lead + lead;
    let page, y;
    if (v.pos === 'newpage') { page = pdf.addPage([W, H]); y = H - 90; }
    else { page = last; y = Math.min(60 + blockH, H - 60); }
    const draw = (t, x) => page.drawText(t, { x, y, size, font, color: rgb(0, 0, 0) });
    lines.forEach(l => { if (l) draw(l, mL); y -= lead; });
    y -= lead * 1.2;
    if (v.ortDatum) draw(v.ortDatum, mL);
    // keine Unterschriftszeile: das Zeugnis wird mit der qualifizierten Signatur des Notars bzw. Vertreters versehen
  }
  return await pdf.save();
}
