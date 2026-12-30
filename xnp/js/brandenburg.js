// Brandenburg: Gemeinde → Amtsgericht nach § 2 Abs. 1 BbgGerOrgG (https://bravors.brandenburg.de/gesetze/bbggerorgg,
// abgerufen 30.12.2026, 23 Amtsgerichte, 419 Gemeinden). Eine Zahl in Klammern ist die PLZ zur Unterscheidung gleichnamiger
// Gemeinden. Ortsteile sind nicht erfasst (dann bitte Gericht wählen; die Wahl merkt sich das Tool).

const BEZIRKE = {
  "AG Bad Freienwalde":
    "Alt Tucheband, Bad Freienwalde (Oder), Beiersdorf-Freudenberg, Bleyen-Genschmar, Bliesdorf, Falkenberg (16259), Golzow (15328), Gusow-Platkow, Heckelberg-Brunow, Höhenland, Küstriner Vorland, Letschin, Märkische Höhe, Neuhardenberg, Neulewin, Neutrebbin, Oderaue, Prötzel, Reichenow-Möglin, Wriezen, Zechin",
  "AG Bad Liebenwerda":
    "Bad Liebenwerda, Crinitz, Doberlug-Kirchhain, Elsterwerda, Falkenberg/Elster, Fichtwald, Finsterwalde, Gorden-Staupitz, Gröden, Großthiemig, Heideland, Herzberg (Elster), Hirschfeld, Hohenbucko, Hohenleipisch, Kremitzaue, Lebusa, Lichterfeld-Schacksdorf, Massen-Niederlausitz, Merzdorf, Mühlberg/Elbe, Plessa, Röderland, Rückersdorf, Sallgast, Schilda, Schlieben, Schönborn, Schönewalde, Schraden, Sonnewalde, Tröbitz, Uebigau-Wahrenbrück",
  "AG Bernau":
    "Ahrensfelde, Bernau bei Berlin, Biesenthal, Breydin, Marienwerder, Melchow, Panketal, Rüdnitz, Sydower Fließ, Wandlitz, Werneuchen",
  "AG Brandenburg an der Havel":
    "Beetzsee, Beetzseeheide, Bad Belzig, Bensdorf, Borkheide, Borkwalde, Brandenburg an der Havel, Brück, Buckautal, Golzow (14778), Görzke, Gräben, Groß Kreutz (Havel), Havelsee, Kloster Lehnin, Linthe, Mühlenfließ, Niemegk, Päwesin, Planebruch, Planetal, Rabenstein/Fläming, Rosenau, Roskow, Treuenbrietzen, Wenzlow, Wiesenburg/Mark, Wollin, Wusterwitz, Ziesar",
  "AG Cottbus":
    "Briesen (03096), Burg (Spreewald), Cottbus, Dissen-Striesow, Döbern, Drachhausen, Drebkau, Drehnow, Felixsee, Forst (Lausitz), Groß Schacksdorf-Simmersdorf, Guben, Guhrow, Heinersbrück, Hornow-Wadelsdorf, Jämlitz-Klein Düben, Jänschwalde, Kolkwitz, Neiße-Malxetal, Neuhausen/Spree, Peitz, Schenkendöbern, Schmogrow-Fehrow, Spremberg, Tauer, Teichland, Tschernitz, Turnow-Preilack, Welzow, Werben, Wiesengrund",
  "AG Eberswalde":
    "Althüttendorf, Britz, Chorin, Eberswalde, Friedrichswalde, Hohenfinow, Joachimsthal, Liepe, Lunow-Stolzenhagen, Niederfinow, Oderberg, Parsteinsee, Schorfheide, Ziethen",
  "AG Frankfurt (Oder)":
    "Brieskow-Finkenheerd, Eisenhüttenstadt, Falkenhagen (Mark), Fichtenhöhe, Frankfurt (Oder), Groß Lindow, Grunow-Dammendorf, Lawitz, Lebus, Lietzen, Lindendorf, Mixdorf, Müllrose, Neißemünde, Neuzelle, Podelzig, Ragow-Merz, Reitwein, Schlaubetal, Seelow, Siehdichum, Treplin, Vierlinden, Vogelsang, Wiesenau, Zeschdorf, Ziltendorf",
  "AG Fürstenwalde":
    "Bad Saarow, Beeskow, Berkenbrück, Briesen (Mark) (15518), Diensdorf-Radlow, Erkner, Friedland, Fürstenwalde/Spree, Gosen-Neu Zittau, Grünheide (Mark), Jacobsdorf, Langewahl, Madlitz-Wilmersdorf, Rauen, Reichenwalde, Rietz-Neuendorf, Schöneiche bei Berlin, Spreenhagen, Steinhöfel, Storkow (Mark), Tauche, Wendisch Rietz, Woltersdorf",
  "AG Königs Wusterhausen":
    "Bestensee, Eichwalde, Groß Köris, Halbe, Heidesee, Königs Wusterhausen, Märkisch Buchholz, Mittenwalde (15749), Münchehofe, Schönefeld, Schulzendorf, Schwerin, Teupitz, Wildau, Zeuthen",
  "AG Luckenwalde":
    "Dahme/Mark, Dahmetal, Ihlow, Jüterbog, Luckenwalde, Niederer Fläming, Niedergörsdorf, Nuthe-Urstromtal, Trebbin",
  "AG Lübben":
    "Alt Zauche-Wußwerk, Bersteland, Byhleguhre-Byhlen, Drahnsdorf, Golßen, Heideblick, Jamlitz, Kasel-Golzig, Krausnick-Groß Wasserburg, Lieberose, Lübben (Spreewald), Lübbenau/Spreewald, Luckau, Märkische Heide, Neu Zauche, Rietzneuendorf-Staakow, Schlepzig, Schönwald, Schwielochsee, Spreewaldheide, Steinreich, Straupitz, Unterspreewald",
  "AG Nauen":
    "Brieselang, Dallgow-Döberitz, Falkensee, Ketzin/Havel, Nauen, Schönwalde-Glien, Wustermark",
  "AG Neuruppin":
    "Breddin, Dabergotz, Dreetz, Fehrbellin, Heiligengrabe, Herzberg (Mark) (16835), Kyritz, Lindow (Mark), Märkisch Linden, Neuruppin, Neustadt (Dosse), Rheinsberg, Rüthnick, Sieversdorf-Hohenofen, Storbeck-Frankendorf, Stüdenitz-Schönermark, Temnitzquell, Temnitztal, Vielitzsee, Walsleben, Wittstock/Dosse, Wusterhausen/Dosse, Zernitz-Lohm",
  "AG Oranienburg":
    "Birkenwerder, Glienicke/Nordbahn, Hennigsdorf, Hohen Neuendorf, Kremmen, Leegebruch, Mühlenbecker Land, Oberkrämer, Oranienburg, Velten",
  "AG Perleberg":
    "Bad Wilsnack, Berge, Breese, Cumlosen, Gerdshagen, Groß Pankow (Prignitz), Gülitz-Reetz, Gumtow, Halenbeck-Rohlsdorf, Karstädt, Kümmernitztal, Lanz, Legde/Quitzöbel, Lenzen (Elbe), Lenzerwische, Marienfließ, Meyenburg, Perleberg, Pirow, Plattenburg, Pritzwalk, Putlitz, Rühstädt, Triglitz, Weisen, Wittenberge",
  "AG Potsdam":
    "Beelitz, Kleinmachnow, Michendorf, Nuthetal, Potsdam, Schwielowsee, Seddiner See, Stahnsdorf, Teltow, Werder (Havel)",
  "AG Prenzlau":
    "Boitzenburger Land, Brüssow, Carmzow-Wallmow, Flieth-Stegelitz, Gerswalde, Göritz, Gramzow, Grünow, Lychen, Milmersdorf, Mittenwalde (17268), Nordwestuckermark, Oberuckersee, Prenzlau, Randowtal, Schenkenberg, Schönfeld, Temmen-Ringenwalde, Templin, Uckerfelde, Uckerland, Zichow",
  "AG Rathenow":
    "Friesack, Gollenberg, Großderschau, Havelaue, Kleßen-Görne, Kotzen, Märkisch Luch, Milower Land, Mühlenberge, Nennhausen, Paulinenaue, Pessin, Premnitz, Rathenow, Retzow, Rhinow, Seeblick, Stechow-Ferchesar, Wiesenaue",
  "AG Schwedt":
    "Angermünde, Berkholz-Meyenburg, Casekow, Gartz (Oder), Hohenselchow-Groß Pinnow, Mark Landin, Mescherin, Passow, Pinnow, Schöneberg, Schwedt/Oder, Tantow",
  "AG Senftenberg":
    "Altdöbern, Bronkow, Calau, Frauendorf (01945), Großkmehlen, Großräschen, Grünewald, Guteborn, Hermsdorf, Hohenbocka, Kroppen, Lauchhammer, Lindenau, Luckaitztal, Neupetershain, Neu-Seeland, Ortrand, Ruhland, Schipkau, Schwarzbach, Schwarzheide, Senftenberg, Tettau, Vetschau/Spreewald",
  "AG Strausberg":
    "Altlandsberg, Buckow (Märkische Schweiz), Fredersdorf-Vogelsdorf, Garzau-Garzin, Hoppegarten, Müncheberg, Neuenhagen bei Berlin, Oberbarnim, Petershagen/Eggersdorf, Rehfelde, Rüdersdorf bei Berlin, Strausberg, Waldsieversdorf",
  "AG Zehdenick":
    "Fürstenberg/Havel, Gransee, Großwoltersdorf, Liebenwalde, Löwenberger Land, Schönermark, Sonnenberg, Stechlin, Zehdenick",
  "AG Zossen":
    "Am Mellensee, Baruth/Mark, Blankenfelde-Mahlow, Großbeeren, Ludwigsfelde, Rangsdorf, Zossen"
};

// Vergleichsschlüssel: klein, ß→ss, Satzzeichen weg; „voll“ behält Klammerzusätze (ohne PLZ), „kurz“ nicht.
// Nachsicht bei Schreibfehlern: „h“ nach einem Buchstaben fällt weg (Rhinow = Rinow).
const norm = (s) => s.toLowerCase().replace(/ß/g, "ss").replace(/[()\/\-.,]/g, " ").replace(/\s+/g, " ").trim();
const voll = (s) => norm(s.replace(/\(\d{5}\)/g, ""));
const kurz = (s) => norm(s.replace(/\s*\([^)]*\)/g, ""));
const ohneH = (s) => s.replace(/(?<=\p{L})h/gu, "");

const GEMEINDEN = [];
for (const [ag, liste] of Object.entries(BEZIRKE)) {
  for (const g of liste.split(", ")) {
    const plz = (g.match(/\((\d{5})\)/) || [])[1] || "";
    GEMEINDEN.push({ ag, name: g, voll: voll(g), kurz: kurz(g), plz });
  }
}

function suchen(w, f) {
  // 1. genau mit Zusatz („Herzberg (Elster)“), 2. genau ohne Zusatz („Lübben“), 3. Anfang („Neuenhagen“ → „Neuenhagen bei Berlin“)
  for (const test of [(g) => f(g.voll) === f(w), (g) => f(g.kurz) === f(w), (g) => f(g.voll).startsWith(f(w) + " ")]) {
    const t = GEMEINDEN.filter(test);
    if (t.length) return t;
  }
  return [];
}

// Ergebnis { gericht, hinweis } oder null (kein Brandenburger Gemeindename erkannt)
export function brandenburgerGericht(wohnort) {
  const roh = String(wohnort || "");
  const plz = (roh.match(/\b(\d{5})\b/) || [])[1] || "";
  const w = voll(roh.replace(/\b\d{5}\b/g, " ").replace(/\s+(?:OT|Ortsteil)\s+.*$/i, "").replace(/,.*$/, ""));
  if (!w) return null;
  let treffer = suchen(w, (s) => s);
  if (!treffer.length) treffer = suchen(w, ohneH);
  if (!treffer.length) return null;
  if (treffer.length > 1 && plz) {
    const mitPlz = treffer.filter((g) => g.plz === plz);
    if (mitPlz.length) treffer = mitPlz;
  }
  const ags = [...new Set(treffer.map((g) => g.ag))];
  if (ags.length === 1) return { gericht: ags[0], hinweis: "" };
  return { gericht: ags[0], hinweis: `Mehrere Gemeinden heißen so (${treffer.map((g) => g.name).join(", ")}). Bitte Gericht prüfen.` };
}
