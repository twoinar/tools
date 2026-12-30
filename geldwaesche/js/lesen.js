// Liest PDF (Text), Word (.docx) und Text im Browser. Nichts verlässt den PC.
import * as pdfjs from "../vendor/pdf.min.mjs";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdf.worker.min.mjs", import.meta.url).href;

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

export async function dateiLesen(datei) {
  const name = datei.name.toLowerCase();
  const buffer = await datei.arrayBuffer();
  if (name.endsWith(".pdf")) return pdfText(buffer);
  if (name.endsWith(".docx")) return docxText(buffer);
  if (name.endsWith(".txt")) return new TextDecoder("utf-8").decode(buffer);
  if (name.endsWith(".doc") || name.endsWith(".rtf")) throw new Error("Bitte den Vertrag in Word als .docx oder als PDF speichern.");
  throw new Error("Dateityp wird nicht unterstützt (PDF, DOCX oder TXT).");
}

