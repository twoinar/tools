// Einfacher PDF-Schreiber ohne Bibliothek (Helvetica, WinAnsi) – übernommen aus telefonnotiz/index.html.
// Ohne Info-Wörterbuch: keine Metadaten (Titel, Autor, Programm) in der Datei.
const HW = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const W1252 = { "€": 0x80, "‚": 0x82, "„": 0x84, "…": 0x85, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97, "™": 0x99 };
function ansi(s) { let o = ""; for (const ch of String(s)) { const c = ch.codePointAt(0); if (W1252[ch]) o += String.fromCharCode(W1252[ch]); else if (c === 9) o += " "; else if (c >= 32 && c < 127 || c >= 160 && c < 256) o += ch; else o += "?"; } return o; }
function breite(s, gr, fett) { let w = 0; for (const ch of s) { const c = ch.charCodeAt(0); w += c >= 32 && c < 127 ? HW[c - 32] : (c === 0xDF ? 611 : c >= 0xC0 ? 667 : 556); } return w * gr / 1000 * (fett ? 1.06 : 1); }
function umbrechen(s, gr, fett, max) {
  const aus = [];
  for (const absatz of ansi(s).split(/\r?\n/)) {
    let z = "";
    for (const wort of absatz.split(" ")) {
      const t = z ? z + " " + wort : wort;
      if (breite(t, gr, fett) <= max) { z = t; continue; }
      if (z) aus.push(z);
      z = wort;
      while (breite(z, gr, fett) > max) { let i = z.length; while (i > 1 && breite(z.slice(0, i), gr, fett) > max) i--; aus.push(z.slice(0, i)); z = z.slice(i); }
    }
    aus.push(z);
  }
  return aus;
}
export function pdfBauen(bloecke) {
  const B = 595, H = 842, R = 60, MAX = B - 2 * R;
  const seiten = [[]]; let y = H - 70;
  const pdfStr = s => "(" + s.replace(/[\\()]/g, m => "\\" + m) + ")";
  for (const b of bloecke) {
    y -= b.abstand || 0;
    for (const z of umbrechen(b.text, b.gr, b.fett, MAX - (b.einzug || 0))) {
      if (y < 70) { seiten.push([]); y = H - 70; }
      seiten[seiten.length - 1].push("BT /" + (b.fett ? "F2" : "F1") + " " + b.gr + " Tf " + (R + (b.einzug || 0)) + " " + y.toFixed(1) + " Td " + pdfStr(z) + " Tj ET");
      y -= b.gr * 1.4;
    }
  }
  const obj = [];
  obj[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  obj[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  obj[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  const kids = [];
  seiten.forEach((inhalt, i) => {
    const p = 5 + i * 2, c = p + 1, strom = inhalt.join("\n");
    kids.push(p + " 0 R");
    obj[p] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + B + " " + H + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + c + " 0 R >>";
    obj[c] = "<< /Length " + strom.length + " >>\nstream\n" + strom + "\nendstream";
  });
  obj[2] = "<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + kids.length + " >>";
  let out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"; const xref = [];
  for (let i = 1; i < obj.length; i++) { xref[i] = out.length; out += i + " 0 obj\n" + obj[i] + "\nendobj\n"; }
  const xs = out.length;
  out += "xref\n0 " + obj.length + "\n0000000000 65535 f \n";
  for (let i = 1; i < obj.length; i++) out += String(xref[i]).padStart(10, "0") + " 00000 n \n";
  out += "trailer\n<< /Size " + obj.length + " /Root 1 0 R >>\nstartxref\n" + xs + "\n%%EOF\n";
  const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return bytes;
}
// Fließtext als PDF (A4, 10,5 pt), Leerzeilen bleiben erhalten
export function textPdf(text, kopf) {
  const b = [];
  if (kopf) b.push({ text: kopf, gr: 9, abstand: 0 }, { text: "", gr: 6 });
  for (const absatz of text.split("\n")) b.push({ text: absatz, gr: 10.5 });
  return pdfBauen(b);
}
