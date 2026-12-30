// Alle Amtsgerichte in Deutschland mit XJustiz-Code (Codeliste GDS.Gerichte 3.7, ohne aufgelöste Gerichte,
// ohne Zweigstellen, Grundbuchämter, Mahn-, Register- und Vollstreckungsgerichte).
// Brandenburg nach ZwStV (Stand 2022): Eisenhüttenstadt ist seit 1.1.2023 Zweigstelle des AG Frankfurt (Oder),
// Guben Zweigstelle des AG Cottbus – geführt als Zweigstelle mit dem Code des Hauptgerichts.
// Der erste Buchstabe des Codes steht für das Bundesland.
export const GERICHTE = {
  // Brandenburg
  "AG Bad Freienwalde": "G1202", "AG Bad Liebenwerda": "G1101", "AG Bernau": "G1204",
  "AG Brandenburg an der Havel": "G1302", "AG Cottbus": "G1103", "AG Eberswalde": "G1205",
  "AG Frankfurt (Oder)": "G1207", "AG Frankfurt (Oder) – Zweigstelle Eisenhüttenstadt": "G1207",
  "AG Fürstenwalde": "G1208", "AG Cottbus – Zweigstelle Guben": "G1103",
  "AG Königs Wusterhausen": "G1305", "AG Luckenwalde": "G1307", "AG Lübben": "G1110", "AG Nauen": "G1308",
  "AG Neuruppin": "G1309", "AG Oranienburg": "G1310", "AG Perleberg": "G1311", "AG Potsdam": "G1312",
  "AG Prenzlau": "G1209", "AG Rathenow": "G1315", "AG Schwedt": "G1210", "AG Senftenberg": "G1111",
  "AG Strausberg": "G1212", "AG Zehdenick": "G1303", "AG Zossen": "G1317",
  // Baden-Württemberg
  "AG Aalen": "B2101", "AG Achern": "B1101", "AG Adelsheim": "B1701", "AG Albstadt": "B2202", "AG Backnang": "B2601",
  "AG Bad Mergentheim": "B2102", "AG Bad Saulgau": "B2406", "AG Bad Säckingen": "B1902", "AG Bad Urach": "B2708",
  "AG Bad Waldsee": "B2401", "AG Baden-Baden": "B1102", "AG Balingen": "B2201", "AG Besigheim": "B2301",
  "AG Biberach an der Riß": "B2402", "AG Brackenheim": "B2302", "AG Breisach": "B1201", "AG Bretten": "B1401",
  "AG Bruchsal": "B1402", "AG Buchen": "B1703", "AG Böblingen": "B2602", "AG Bühl": "B1103", "AG Calw": "B2701",
  "AG Crailsheim": "B2103", "AG Donaueschingen": "B1501", "AG Ehingen (Donau)": "B2801",
  "AG Ellwangen (Jagst)": "B2104", "AG Emmendingen": "B1202", "AG Esslingen am Neckar": "B2603",
  "AG Ettenheim": "B1203", "AG Ettlingen": "B1403", "AG Freiburg": "B1204", "AG Freudenstadt": "B2501",
  "AG Geislingen an der Steige": "B2802", "AG Gengenbach": "B1801", "AG Gernsbach": "B1104", "AG Göppingen": "B2803",
  "AG Hechingen": "B2204", "AG Heidelberg": "B1302", "AG Heidenheim a. d. Brenz": "B2105", "AG Heilbronn": "B2303",
  "AG Horb am Neckar": "B2502", "AG Karlsruhe": "B1404", "AG Karlsruhe-Durlach": "B1405", "AG Kehl": "B1802",
  "AG Kenzingen": "B1205", "AG Kirchheim unter Teck": "B2604", "AG Konstanz": "B1503", "AG Künzelsau": "B2304",
  "AG Lahr/Schwarzwald": "B1803", "AG Langenburg": "B2106", "AG Leonberg": "B2605", "AG Leutkirch im Allgäu": "B2403",
  "AG Ludwigsburg": "B2606", "AG Lörrach": "B1206", "AG Mannheim": "B1601", "AG Marbach am Neckar": "B2305",
  "AG Maulbronn": "B2306", "AG Mosbach": "B1705", "AG Müllheim/Baden": "B1207", "AG Münsingen": "B2702",
  "AG Nagold": "B2703", "AG Neresheim": "B2107", "AG Nürtingen": "B2607", "AG Oberkirch": "B1804",
  "AG Oberndorf a.N.": "B2503", "AG Offenburg": "B1805", "AG Pforzheim": "B1406", "AG Philippsburg": "B1407",
  "AG Radolfzell am Bodensee": "B1506", "AG Rastatt": "B1105", "AG Ravensburg": "B2404", "AG Reutlingen": "B2705",
  "AG Riedlingen": "B2405", "AG Rottenburg am Neckar": "B2706", "AG Rottweil": "B2504", "AG Schopfheim": "B1905",
  "AG Schorndorf": "B2608", "AG Schwetzingen": "B1602", "AG Schwäbisch Gmünd": "B2108", "AG Schwäbisch Hall": "B2308",
  "AG Schönau im Schwarzwald": "B1904", "AG Sigmaringen": "B2205", "AG Singen am Hohentwiel": "B1507",
  "AG Sinsheim": "B1304", "AG Spaichingen": "B2505", "AG St. Blasien": "B1903", "AG Staufen im Breisgau": "B1209",
  "AG Stockach": "B1508", "AG Stuttgart": "B2609", "AG Stuttgart - Bad Cannstatt": "B2610",
  "AG Tauberbischofsheim": "B1706", "AG Tettnang": "B2407", "AG Titisee-Neustadt": "B1208", "AG Tuttlingen": "B2506",
  "AG Tübingen": "B2707", "AG Ulm": "B2805", "AG Vaihingen an der Enz": "B2309", "AG Villingen-Schwenningen": "B1511",
  "AG Waiblingen": "B2611", "AG Waldkirch": "B1210", "AG Waldshut-Tiengen": "B1906", "AG Wangen im Allgäu": "B2408",
  "AG Weinheim": "B1603", "AG Wertheim": "B1707", "AG Wiesloch": "B1305", "AG Wolfach": "B1806",
  "AG Öhringen": "B2307", "AG Überlingen": "B1510",
  // Bayern
  "AG Aichach": "D2101", "AG Altötting": "D2901", "AG Amberg": "D3101", "AG Ansbach": "D3201",
  "AG Aschaffenburg": "D4102", "AG Augsburg": "D2102", "AG Bad Kissingen": "D4601", "AG Bad Neustadt": "D4602",
  "AG Bamberg": "D4201", "AG Bayreuth": "D4301", "AG Cham": "D3415", "AG Coburg": "D4401", "AG Dachau": "D2702",
  "AG Deggendorf": "D2201", "AG Dillingen": "D2103", "AG Ebersberg": "D2703", "AG Eggenfelden": "D2402",
  "AG Erding": "D2411", "AG Erlangen": "D3303", "AG Forchheim": "D4203", "AG Freising": "D2412", "AG Freyung": "D2801",
  "AG Fürstenfeldbruck": "D2706", "AG Fürth (Bayern)": "D3304", "AG Garmisch-Partenkirchen": "D2707",
  "AG Gemünden": "D4703", "AG Günzburg": "D2502", "AG Haßfurt": "D4204", "AG Hersbruck": "D3305", "AG Hof": "D4501",
  "AG Ingolstadt": "D5701", "AG Kaufbeuren": "D2303", "AG Kelheim": "D3405", "AG Kempten": "D2304",
  "AG Kitzingen": "D4705", "AG Kronach": "D4402", "AG Kulmbach": "D4302", "AG Landau (Bay)": "D2403",
  "AG Landsberg": "D2106", "AG Landshut": "D2404", "AG Laufen": "D2907", "AG Lichtenfels": "D4403",
  "AG Lindau": "D2305", "AG Memmingen": "D2505", "AG Miesbach": "D2710", "AG Mühldorf": "D2908", "AG München": "D2601",
  "AG Neu-Ulm": "D2507", "AG Neuburg an der Donau": "D5702", "AG Neumarkt": "D3308",
  "AG Neustadt (an der Aisch)": "D3309", "AG Nördlingen": "D2108", "AG Nürnberg": "D3310", "AG Obernburg": "D4105",
  "AG Passau": "D2803", "AG Pfaffenhofen a. d. Ilm": "D5703", "AG Regensburg": "D3410", "AG Rosenheim": "D2909",
  "AG Schwabach": "D3313", "AG Schwandorf": "D3106", "AG Schweinfurt": "D4608", "AG Sonthofen": "D2308",
  "AG Starnberg": "D2712", "AG Straubing": "D3413", "AG Tirschenreuth": "D3505", "AG Traunstein": "D2910",
  "AG Viechtach": "D2205", "AG Weiden i. d. OPf": "D3508", "AG Weilheim": "D2713", "AG Weißenburg i. Bay.": "D3208",
  "AG Wolfratshausen": "D2714", "AG Wunsiedel": "D4505", "AG Würzburg": "D4708",
  // Berlin
  "AG Berlin Mitte": "F1112", "AG Charlottenburg": "F1103", "AG Tempelhof-Kreuzberg": "F1108",
  "AG Köpenick": "F1113", "AG Lichtenberg": "F1111", "AG Neukölln": "F1109", "AG Pankow": "F1110",
  "AG Schöneberg": "F1106", "AG Spandau": "F1104", "AG Tiergarten": "F1101", "AG Wedding": "F1102",
  // Bremen
  "AG Bremen": "H1101", "AG Bremen-Blumenthal": "H1103", "AG Bremerhaven": "H1102",
  // Hamburg
  "AG Hamburg": "K1101", "AG Hamburg-Altona": "K1102", "AG Hamburg-Barmbek": "K1107", "AG Hamburg-Bergedorf": "K1103",
  "AG Hamburg-Blankenese": "K1104", "AG Hamburg-Harburg": "K1105", "AG Hamburg-St. Georg": "K1108",
  "AG Hamburg-Wandsbek": "K1106",
  // Hessen
  "AG Alsfeld": "M1401", "AG Bad Hersfeld": "M1305", "AG Bad Homburg": "M1202", "AG Bad Schwalbach": "M1905",
  "AG Bensheim": "M1102", "AG Biedenkopf": "M1801", "AG Büdingen": "M1402", "AG Darmstadt": "M1103",
  "AG Dieburg": "M1104", "AG Dillenburg": "M1702", "AG Eschwege": "M1602", "AG Frankenberg-Eder": "M1803",
  "AG Frankfurt": "M1201", "AG Frankfurt am Main Außenstelle Höchst": "M1206", "AG Friedberg": "M1405",
  "AG Fritzlar": "M1603", "AG Fulda": "M1301", "AG Fürth (Hessen)": "M1105", "AG Gelnhausen": "M1501",
  "AG Gießen": "M1406", "AG Groß-Gerau": "M1106", "AG Hanau": "M1502", "AG Hünfeld": "M1307", "AG Idstein": "M1903",
  "AG Kassel": "M1607", "AG Kirchhain": "M1807", "AG Korbach": "M1608", "AG Königstein": "M1203",
  "AG Lampertheim": "M1111", "AG Langen": "M1112", "AG Limburg": "M1706", "AG Marburg": "M1809",
  "AG Melsungen": "M1609", "AG Michelstadt": "M1113", "AG Nidda": "M1411", "AG Offenbach am Main": "M1114",
  "AG Rotenburg a.d. Fulda": "M1310", "AG Rüdesheim": "M1904", "AG Rüsselsheim": "M1107", "AG Schlüchtern": "M1507",
  "AG Schwalmstadt": "M1812", "AG Seligenstadt": "M1117", "AG Usingen": "M1204", "AG Weilburg": "M1709",
  "AG Wetzlar": "M1710", "AG Wiesbaden": "M1906",
  // Mecklenburg-Vorpommern
  "AG Greifswald": "N1202", "AG Güstrow": "N1303", "AG Ludwigslust": "N1305", "AG Neubrandenburg": "N1105",
  "AG Pasewalk": "N1107", "AG Rostock": "N1206", "AG Schwerin": "N1308", "AG Stralsund": "N1209",
  "AG Waren (Müritz)": "N1112", "AG Wismar": "N1210",
  // Niedersachsen
  "AG Achim": "P2701", "AG Alfeld": "P2401", "AG Aurich": "P3101", "AG Bad Gandersheim": "P1101",
  "AG Bad Iburg": "P3307", "AG Bersenbrück": "P3302", "AG Brake": "P3201", "AG Braunschweig": "P1103",
  "AG Bremervörde": "P2601", "AG Burgdorf": "P2403", "AG Burgwedel": "P2303", "AG Buxtehude": "P2602",
  "AG Bückeburg": "P2101", "AG Celle": "P2503", "AG Clausthal-Zellerfeld": "P2201", "AG Cloppenburg": "P3202",
  "AG Cuxhaven": "P2603", "AG Dannenberg (Elbe)": "P2504", "AG Delmenhorst": "P3204", "AG Diepholz": "P2705",
  "AG Duderstadt": "P2202", "AG Einbeck": "P2203", "AG Elze": "P2404", "AG Emden": "P3102", "AG Geestland": "P2608",
  "AG Gifhorn": "P2407", "AG Goslar": "P1104", "AG Göttingen": "P2204", "AG Hameln": "P2304",
  "AG Hann. Münden": "P2205", "AG Hannover": "P2305", "AG Helmstedt": "P1105", "AG Herzberg am Harz": "P2206",
  "AG Hildesheim": "P2408", "AG Holzminden": "P2409", "AG Jever": "P3207", "AG Leer": "P3104", "AG Lehrte": "P2410",
  "AG Lingen (Ems)": "P3308", "AG Lüneburg": "P2507", "AG Meppen": "P3310", "AG Neustadt a. Rbge.": "P2306",
  "AG Nienburg (Weser)": "P2708", "AG Norden": "P3105", "AG Nordenham": "P3209", "AG Nordhorn": "P3312",
  "AG Northeim": "P2208", "AG Oldenburg (Oldenburg)": "P3210", "AG Osnabrück": "P3313",
  "AG Osterholz-Scharmbeck": "P2709", "AG Osterode": "P2209", "AG Otterndorf": "P2611", "AG Papenburg": "P3314",
  "AG Peine": "P2411", "AG Rinteln": "P2104", "AG Rotenburg (Wümme)": "P2710", "AG Salzgitter": "P1108",
  "AG Seesen": "P1111", "AG Soltau": "P2509", "AG Springe": "P2307", "AG Stade": "P2612", "AG Stadthagen": "P2106",
  "AG Stolzenau": "P2711", "AG Sulingen": "P2712", "AG Syke": "P2713", "AG Tostedt": "P2613", "AG Uelzen": "P2510",
  "AG Varel": "P3211", "AG Vechta": "P3212", "AG Verden (Aller)": "P2715", "AG Walsrode": "P2716",
  "AG Wennigsen (Deister)": "P2308", "AG Westerstede": "P3213", "AG Wildeshausen": "P3214",
  "AG Wilhelmshaven": "P3215", "AG Winsen": "P2511", "AG Wittmund": "P3107", "AG Wolfenbüttel": "P1115",
  "AG Wolfsburg": "P2413", "AG Zeven": "P2614",
  // Nordrhein-Westfalen
  "AG Aachen": "R3101", "AG Ahaus": "R2701", "AG Ahlen": "R2702", "AG Altena": "R2601", "AG Arnsberg": "R1901",
  "AG Bad Berleburg": "R2902", "AG Bad Oeynhausen": "R2108", "AG Beckum": "R2703", "AG Bergheim": "R3302",
  "AG Bergisch Gladbach": "R3301", "AG Bielefeld": "R2101", "AG Blomberg": "R2302", "AG Bocholt": "R2704",
  "AG Bochum": "R2201", "AG Bonn": "R3201", "AG Borken": "R2705", "AG Bottrop": "R2501", "AG Brakel": "R2802",
  "AG Brilon": "R1904", "AG Brühl": "R3303", "AG Bünde": "R2102", "AG Castrop-Rauxel": "R2401", "AG Coesfeld": "R2707",
  "AG Delbrück": "R2804", "AG Detmold": "R2303", "AG Dinslaken": "R1201", "AG Dorsten": "R2502",
  "AG Dortmund": "R2402", "AG Duisburg": "R1202", "AG Duisburg-Hamborn": "R1203", "AG Duisburg-Ruhrort": "R1204",
  "AG Dülmen": "R2708", "AG Düren": "R3103", "AG Düsseldorf": "R1101", "AG Emmerich am Rhein": "R1301",
  "AG Erkelenz": "R1502", "AG Eschweiler": "R3104", "AG Essen": "R2503", "AG Essen-Borbeck": "R2504",
  "AG Essen-Steele": "R2505", "AG Euskirchen": "R3203", "AG Geilenkirchen": "R3105", "AG Geldern": "R1302",
  "AG Gelsenkirchen": "R2507", "AG Gladbeck": "R2509", "AG Grevenbroich": "R1503", "AG Gronau": "R2709",
  "AG Gummersbach": "R3304", "AG Gütersloh": "R2103", "AG Hagen": "R2602", "AG Halle (Westfalen)": "R2104",
  "AG Hamm": "R2404", "AG Hattingen": "R2510", "AG Heinsberg": "R3107", "AG Herford": "R2105", "AG Herne": "R2203",
  "AG Herne-Wanne": "R2205", "AG Höxter": "R2807", "AG Ibbenbüren": "R2711", "AG Iserlohn": "R2604",
  "AG Jülich": "R3108", "AG Kamen": "R2405", "AG Kempen": "R1401", "AG Kerpen": "R3305", "AG Kleve": "R1304",
  "AG Krefeld": "R1402", "AG Köln": "R3306", "AG Königswinter": "R3205", "AG Langenfeld": "R1105", "AG Lemgo": "R2307",
  "AG Lennestadt": "R2904", "AG Leverkusen": "R3311", "AG Lippstadt": "R2808", "AG Lübbecke": "R2106",
  "AG Lüdenscheid": "R2605", "AG Lüdinghausen": "R2712", "AG Lünen": "R2406", "AG Marl": "R2511",
  "AG Marsberg": "R1906", "AG Medebach": "R1907", "AG Meinerzhagen": "R2606", "AG Menden": "R1908",
  "AG Meschede": "R1909", "AG Mettmann": "R1602", "AG Minden": "R2107", "AG Moers": "R1305", "AG Monschau": "R3109",
  "AG Mönchengladbach": "R1504", "AG Mönchengladbach-Rheydt": "R1505", "AG Mülheim an der Ruhr": "R1205",
  "AG Münster": "R2713", "AG Nettetal": "R1404", "AG Neuss": "R1102", "AG Oberhausen": "R1206", "AG Olpe": "R2908",
  "AG Paderborn": "R2809", "AG Plettenberg": "R2607", "AG Rahden": "R2110", "AG Ratingen": "R1104",
  "AG Recklinghausen": "R2204", "AG Remscheid": "R1603", "AG Rheda-Wiedenbrück": "R2113", "AG Rheinbach": "R3207",
  "AG Rheinberg": "R1306", "AG Rheine": "R2715", "AG Schleiden": "R3106", "AG Schmallenberg": "R1905",
  "AG Schwelm": "R2608", "AG Schwerte": "R2609", "AG Siegburg": "R3208", "AG Siegen": "R2909", "AG Soest": "R1911",
  "AG Solingen": "R1605", "AG Steinfurt": "R2706", "AG Tecklenburg": "R2716", "AG Unna": "R2407",
  "AG Velbert": "R1606", "AG Viersen": "R1506", "AG Waldbröl": "R3209", "AG Warburg": "R2813", "AG Warendorf": "R2718",
  "AG Warstein": "R1912", "AG Werl": "R1913", "AG Wermelskirchen": "R3312", "AG Wesel": "R1208", "AG Wetter": "R2610",
  "AG Wipperfürth": "R3309", "AG Witten": "R2207", "AG Wuppertal": "R1608",
  // Rheinland-Pfalz
  "AG Altenkirchen": "T2202", "AG Alzey": "T2301", "AG Andernach": "T2203", "AG Bad Dürkheim": "T3101",
  "AG Bad Kreuznach": "T2101", "AG Bad Neuenahr-Ahrweiler": "T2204", "AG Bad Sobernheim": "T2106",
  "AG Bernkastel-Kues": "T2401", "AG Betzdorf": "T2205", "AG Bingen": "T2302", "AG Bitburg": "T2402",
  "AG Cochem": "T2207", "AG Daun": "T2403", "AG Diez": "T2208", "AG Frankenthal": "T3102", "AG Germersheim": "T3302",
  "AG Grünstadt": "T3103", "AG Hermeskeil": "T2404", "AG Idar-Oberstein": "T2103", "AG Kaiserslautern": "T3201",
  "AG Kandel": "T3303", "AG Koblenz": "T2210", "AG Kusel": "T3203", "AG Lahnstein": "T2211",
  "AG Landau (Pfalz)": "T3304", "AG Landstuhl": "T3401", "AG Linz am Rhein": "T2212",
  "AG Ludwigshafen a.Rhein": "T3104", "AG Mainz": "T2304", "AG Mayen": "T2213", "AG Montabaur": "T2214",
  "AG Neustadt (an der Weinstraße)": "T3105", "AG Neuwied": "T2215", "AG Pirmasens": "T3402", "AG Prüm": "T2405",
  "AG Rockenhausen": "T3205", "AG Saarburg": "T2406", "AG Simmern": "T2105", "AG Sinzig": "T2218",
  "AG Speyer": "T3106", "AG St. Goar": "T2216", "AG Trier": "T2407", "AG Westerburg": "T2219", "AG Wittlich": "T2408",
  "AG Worms": "T2307", "AG Zweibrücken": "T3403",
  // Saarland
  "AG Homburg": "V1102", "AG Lebach": "V1103", "AG Merzig": "V1104", "AG Neunkirchen": "V1105",
  "AG Ottweiler": "V1107", "AG Saarbrücken": "V1109", "AG Saarlouis": "V1110", "AG St. Ingbert": "V1111",
  "AG St. Wendel": "V1112", "AG Sulzbach": "V1113", "AG Völklingen": "V1115",
  // Sachsen
  "AG Aue-Bad Schlema": "U1202", "AG Auerbach": "U1203", "AG Bautzen": "U1101", "AG Borna": "U1302",
  "AG Chemnitz": "U1206", "AG Dippoldiswalde": "U1103", "AG Dresden": "U1104", "AG Döbeln": "U1304",
  "AG Eilenburg": "U1305", "AG Freiberg": "U1208", "AG Grimma": "U1306", "AG Görlitz": "U1107",
  "AG Hohenstein-Ernstthal": "U1211", "AG Hoyerswerda": "U1109", "AG Kamenz": "U1110", "AG Leipzig": "U1308",
  "AG Marienberg": "U1213", "AG Meißen": "U1112", "AG Pirna": "U1114", "AG Plauen": "U1215", "AG Riesa": "U1115",
  "AG Torgau": "U1310", "AG Weißwasser": "U1117", "AG Zittau": "U1118", "AG Zwickau": "U1222",
  // Sachsen-Anhalt
  "AG Aschersleben": "W1101", "AG Aschersleben Dienstgebäude Staßfurt": "W1124", "AG Bernburg": "W1102",
  "AG Bitterfeld-Wolfen": "W1103", "AG Burg": "W1201", "AG Dessau-Roßlau": "W1104", "AG Eisleben": "W1105",
  "AG Gardelegen": "W1202", "AG Halberstadt": "W1204", "AG Haldensleben": "W1205", "AG Halle (Saale)": "W1109",
  "AG Köthen": "W1113", "AG Magdeburg": "W1209", "AG Merseburg": "W1114", "AG Naumburg": "W1115",
  "AG Oschersleben": "W1210", "AG Quedlinburg": "W1117", "AG Salzwedel": "W1212", "AG Sangerhausen": "W1120",
  "AG Schönebeck": "W1213", "AG Stendal": "W1215", "AG Weißenfels": "W1121", "AG Wernigerode": "W1218",
  "AG Wittenberg": "W1122", "AG Zeitz": "W1123", "AG Zerbst": "W1220",
  // Schleswig-Holstein
  "AG Ahrensburg": "X1711", "AG Bad Segeberg": "X1512", "AG Eckernförde": "X1514", "AG Elmshorn": "X1312",
  "AG Eutin": "X1716", "AG Flensburg": "X1112", "AG Husum": "X1115", "AG Itzehoe": "X1315", "AG Kiel": "X1517",
  "AG Lübeck": "X1721", "AG Meldorf": "X1319", "AG Neumünster": "X1519", "AG Niebüll": "X1118",
  "AG Norderstedt": "X1526", "AG Oldenburg (Holstein)": "X1724", "AG Pinneberg": "X1321", "AG Plön": "X1522",
  "AG Ratzeburg": "X1725", "AG Reinbek": "X1726", "AG Rendsburg": "X1524", "AG Schleswig": "X1119",
  "AG Schwarzenbek": "X1728",
  // Thüringen
  "AG Altenburg": "Y1201", "AG Apolda": "Y1101", "AG Arnstadt": "Y1102", "AG Bad Salzungen": "Y1301",
  "AG Eisenach": "Y1105", "AG Erfurt": "Y1106", "AG Gera": "Y1203", "AG Gotha": "Y1108", "AG Greiz": "Y1205",
  "AG Heiligenstadt": "Y1109", "AG Hildburghausen": "Y1302", "AG Jena": "Y1206", "AG Meiningen": "Y1304",
  "AG Mühlhausen": "Y1110", "AG Nordhausen": "Y1111", "AG Pößneck": "Y1209", "AG Rudolstadt": "Y1210",
  "AG Sondershausen": "Y1113", "AG Sonneberg": "Y1307", "AG Stadtroda": "Y1214", "AG Suhl": "Y1308",
  "AG Sömmerda": "Y1112", "AG Weimar": "Y1114",
};

export const LAENDER = {"B": "Baden-Württemberg", "D": "Bayern", "F": "Berlin", "G": "Brandenburg", "H": "Bremen", "K": "Hamburg", "M": "Hessen", "N": "Mecklenburg-Vorpommern", "P": "Niedersachsen", "R": "Nordrhein-Westfalen", "T": "Rheinland-Pfalz", "U": "Sachsen", "V": "Saarland", "W": "Sachsen-Anhalt", "X": "Schleswig-Holstein", "Y": "Thüringen"};

export const land = (name) => LAENDER[(GERICHTE[name] || "")[0]] || "";

import { berlinerGericht } from "./berlin.js";
import { brandenburgerGericht } from "./brandenburg.js";
export { berlinerGericht, brandenburgerGericht };

const schluessel = (ort) => ort.toLowerCase().replace(/\bot\b/g, " ").replace(/\s+/g, " ").trim();
const sitz = (name) => schluessel(name.replace(/^AG /, "")).split(" (")[0];

// Vorschlag: 1. früher für diesen Ort gewählt (im Browser gemerkt), 2. Ort ist selbst Gerichtssitz.
// Bei gleichnamigen Sitzen entscheidet der Zusatz in Klammern („Frankfurt (Oder)“, „Halle (Saale)“);
// ohne passenden Zusatz hat das Gericht ohne Klammer bzw. Brandenburg Vorrang.
// Orte mit früherem Amtsgericht, das heute Zweigstelle ist → zuständiges Hauptgericht
const ZWEIGSTELLE = { "eisenhüttenstadt": "AG Frankfurt (Oder) – Zweigstelle Eisenhüttenstadt", "guben": "AG Cottbus – Zweigstelle Guben" };

export function vorschlagen(wohnort, gemerkt) {
  if (!wohnort) return "";
  const w = schluessel(wohnort).replace(/^\d{5}\s+/, "");
  if (gemerkt[schluessel(wohnort)] && GERICHTE[gemerkt[schluessel(wohnort)]]) return gemerkt[schluessel(wohnort)];
  const b = berlinerGericht(wohnort);
  if (b) return b.gericht;
  for (const [ort, ag] of Object.entries(ZWEIGSTELLE)) if (w.startsWith(ort)) return ag;
  const bb = brandenburgerGericht(wohnort);
  if (bb && bb.gericht) return bb.gericht;
  let best = "", wert = 0;
  for (const name of Object.keys(GERICHTE)) {
    if (name.includes("Zweigstelle")) continue;
    const s = sitz(name);
    if (!w.startsWith(s) || /\p{L}/u.test(w.charAt(s.length))) continue;
    const zusatz = ((name.match(/\(([^)]+)\)/) || [])[1] || "").toLowerCase().split(/[\s.]+/).filter((t) => t.length >= 4);
    const rest = w.slice(s.length).trim();
    let p = s.length * 10 + (GERICHTE[name][0] === "G" ? 1 : 0);
    if (zusatz.length) p += zusatz.some((t) => rest.includes(t)) ? 500 : (rest ? -5 : 0);
    if (p > wert) { best = name; wert = p; }
  }
  return best;
}

export function merken(wohnort, gericht, gemerkt) {
  if (wohnort && gericht) gemerkt[schluessel(wohnort)] = gericht;
  return gemerkt;
}
