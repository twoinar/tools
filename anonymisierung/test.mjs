// Selbsttest mit erfundenen Daten: node anonymisierung/test.mjs
import { erkennen, anwenden, zurueck, schluesselText, schluesselLesen, normalisieren } from "./js/anonym.js";
import fs from "fs";
import assert from "assert";
const dir = new URL("./testdaten/", import.meta.url);
const pruef = {
  "kaufvertrag-test.txt": ["Mustermann", "Maximilian", "Gabler", "03.04.1961", "Lindenstraße 12a", "14467 Potsdam", "L01X00T47", "von Testhausen",
    "Am Anger 7", "DE89 3704 0044 0532 0130 00", "0331 / 1234567", "max.mustermann@example.de", "12 345 678 901", "1234/2026", "40815",
    "HRB 12345 P", "4711", "112/4", "Flur 3", "Musterdorf", "Beispiel Immobilien GmbH", "Dorfstraße 5", "Schulze", "Jonas", "MUSTERMANN"],
  "testament-test.txt": ["Gertrud", "Beispielfrau", "Probe", "5.7.1948", "Neustadt", "Birkenweg 3", "Königs Wusterhausen", "Paul", "Fantasia", "Hamburg",
    "Seeufer 14", "Fantasiehain", "Flur 12", "Flurstück 7", "Erfunden", "+49 30 1234567", "ralf@erfunden-kanzlei.de", "DE12 1203 0000 0012 3456 78"],
  "praxis-test.txt": ["62/2026", "40999", "siebzehnten Dezember", "Probenotar", "Testmann", "Dorfanger 7", "Zum alten Hafen 3", "Testdorf",
    "Lindenhof 2", "SONNENFELD", "Sonnenkraft Testfeld", "Sparkasse Testland", "Teststadt", "1.234 m²", "560 qm", "225.000,00", "150.000,00",
    "zweihundertfünfundzwanzigtausend", "815"],
};
for (const [datei, muss] of Object.entries(pruef)) {
  const t = normalisieren(fs.readFileSync(new URL(datei, dir), "utf8"));
  const { reg } = erkennen(t);
  const a = anwenden(t, reg.eintraege);
  for (const m of muss) assert(!a.includes(m), `${datei}: „${m}“ steht noch im anonymisierten Text`);
  const z = zurueck(a, schluesselLesen(schluesselText(reg.eintraege)));
  assert.equal(z.unbekannt.length, 0);
  assert.equal(z.text.toLowerCase(), t.toLowerCase(), `${datei}: Rückübersetzung weicht ab`);
  console.log(`ok ${datei}: ${reg.eintraege.length} Einträge`);
}
