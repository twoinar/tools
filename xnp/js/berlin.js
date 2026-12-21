// Berliner Amtsgerichte: Zuständigkeit nach Ortsteil bzw. Postleitzahl (gilt auch als Nachlassgericht).
// Gerichtsbezirke laut berlin.de / LTO (Stand 12/2026):
//   Charlottenburg: Charlottenburg, Wilmersdorf · Köpenick: Köpenick, Treptow · Lichtenberg: Lichtenberg,
//   Hohenschönhausen, Marzahn, Hellersdorf · Mitte: Mitte, Prenzlauer Berg, Tiergarten · Neukölln ·
//   Pankow: Pankow, Weißensee · Schöneberg: Schöneberg, Steglitz, Zehlendorf · Spandau ·
//   Tempelhof-Kreuzberg: Tempelhof, Kreuzberg, Friedrichshain · Wedding: Wedding, Reinickendorf.
// Postleitzahlen je Ortsteil nach berlinstadtservice.de; manche PLZ liegen in mehreren Bezirken.

const ORTSTEILE = {
  "AG Charlottenburg": "Charlottenburg|Westend|Halensee|Grunewald|Schmargendorf|Wilmersdorf",
  "AG Köpenick": "Köpenick|Adlershof|Altglienicke|Alt-Treptow|Treptow|Baumschulenweg|Bohnsdorf|Friedrichshagen|Grünau|" +
    "Hessenwinkel|Johannisthal|Karolinenhof|Müggelheim|Niederschöneweide|Oberschöneweide|Schöneweide|Plänterwald|" +
    "Rahnsdorf|Schmöckwitz|Wilhelmshagen",
  "AG Lichtenberg": "Lichtenberg|Biesdorf|Falkenberg|Hellersdorf|Hohenschönhausen|Karlshorst|Kaulsdorf|Mahlsdorf|" +
    "Malchow|Margaretenhöhe|Marzahn|Rummelsburg|Friedrichsfelde|Fennpfuhl|Wartenberg|Neu-Hohenschönhausen",
  "AG Mitte": "Mitte|Prenzlauer Berg|Tiergarten|Moabit|Hansaviertel",
  "AG Neukölln": "Neukölln|Britz|Buckow|Rudow|Gropiusstadt",
  "AG Pankow": "Pankow|Weißensee|Blankenburg|Blankenfelde|Buch|Buchholz|Französisch Buchholz|Heinersdorf|Karow|" +
    "Niederschönhausen|Rosenthal|Stadtrandsiedlung Malchow",
  "AG Schöneberg": "Schöneberg|Friedenau|Steglitz|Lankwitz|Lichterfelde|Dahlem|Zehlendorf|Nikolassee|Wannsee",
  "AG Spandau": "Spandau|Gatow|Kladow|Hakenfelde|Pichelsdorf|Siemensstadt|Staaken|Wilhelmstadt|Haselhorst|Falkenhagener Feld",
  "AG Tempelhof-Kreuzberg": "Tempelhof|Kreuzberg|Friedrichshain|Lichtenrade|Mariendorf|Marienfelde",
  "AG Wedding": "Wedding|Gesundbrunnen|Reinickendorf|Borsigwalde|Frohnau|Heiligensee|Hermsdorf|Konradshöhe|Lübars|" +
    "Tegel|Waidmannslust|Wittenau|Märkisches Viertel",
};

const PLZ = {
  "AG Charlottenburg": "10585 10587 10589 10623 10625 10627 10629 10707 10709 10711 10713 10715 10717 10719 10777 10779 " +
    "10787 10789 10825 13353 13597 13627 13629 14050 14052 14053 14055 14057 14059 14193 14195 14197 14199",
  "AG Köpenick": "12435 12437 12439 12459 12487 12489 12524 12526 12527 12555 12557 12559 12587 12589",
  "AG Lichtenberg": "10315 10317 10318 10319 10365 10367 10369 12619 12621 12623 12627 12629 12679 12681 12683 12685 " +
    "12687 12689 13051 13053 13055 13057 13059",
  "AG Mitte": "10115 10117 10119 10178 10179 10247 10249 10405 10407 10409 10435 10437 10439 10551 10553 10555 10557 " +
    "10559 10785 10787 10963 13353",
  "AG Neukölln": "10965 10967 12043 12045 12047 12049 12051 12053 12055 12057 12059 12099 12347 12349 12351 12353 " +
    "12355 12357 12359 12435",
  "AG Pankow": "10439 13086 13088 13089 13125 13127 13129 13156 13158 13159 13187 13189",
  "AG Schöneberg": "10777 10779 10781 10783 10785 10787 10789 10823 10825 10827 10829 10965 12103 12105 12157 12159 " +
    "12161 12163 12165 12167 12169 12203 12205 12207 12209 12247 12249 12277 12279 14109 14129 14163 14165 14167 " +
    "14169 14193 14195 14197",
  "AG Spandau": "13581 13583 13585 13587 13589 13591 13593 13595 13597 13599 13627 13629 14089",
  "AG Tempelhof-Kreuzberg": "10243 10245 10247 10249 10785 10961 10963 10965 10967 10969 10997 10999 12099 12101 " +
    "12103 12105 12107 12109 12277 12279 12305 12307 12309",
  "AG Wedding": "13347 13349 13351 13353 13355 13357 13359 13403 13405 13407 13409 13435 13437 13439 13465 13467 " +
    "13469 13503 13505 13507 13509 13599 13629",
};

const kurz = (n) => n.replace(/^AG /, "");

// Ergebnis: { gericht, hinweis } oder null, wenn der Ort nicht Berlin ist.
export function berlinerGericht(wohnort) {
  const w = String(wohnort || "");
  if (!/\bBerlin\b/i.test(w) || /bei Berlin|b\. Berlin/i.test(w)) return null;
  // 1. Ortsteil im Text, z. B. „Berlin-Kaulsdorf“ oder „Berlin OT Marzahn“ (längster Treffer gewinnt)
  let best = null, laenge = 0;
  for (const [ag, liste] of Object.entries(ORTSTEILE)) {
    for (const ot of liste.split("|")) {
      if (ot.length > laenge && new RegExp(`(?:^|[\\s,(/-])${ot}(?=$|[\\s,)/-])`, "i").test(w.replace(/\bBerlin\b/i, ""))) {
        best = ag; laenge = ot.length;
      }
    }
  }
  if (best) return { gericht: best, hinweis: "" };
  // 2. Postleitzahl
  const plz = (w.match(/\b(1[0-4]\d{3})\b/) || [])[1];
  if (!plz) return { gericht: "", hinweis: "Berlin hat mehrere Amtsgerichte. Bitte Postleitzahl oder Ortsteil beim letzten Wohnort ergänzen." };
  const treffer = Object.keys(PLZ).filter((ag) => PLZ[ag].split(" ").includes(plz));
  if (!treffer.length) return { gericht: "", hinweis: `PLZ ${plz} ist keinem Berliner Amtsgericht zugeordnet. Bitte Gericht wählen.` };
  if (treffer.length === 1) return { gericht: treffer[0], hinweis: "" };
  return {
    gericht: treffer[0],
    hinweis: `PLZ ${plz} liegt in mehreren Gerichtsbezirken (${treffer.map(kurz).join(", ")}). Bitte anhand der Straße prüfen.`,
  };
}
