#!/usr/bin/env python3
"""Monatliche Kontrolle der Rechtsquellen, aus denen die Tabellen des XNP-Tools stammen.

Holt jede Quelle aus werkzeuge/gerichtszustaendigkeit.json, schneidet den relevanten Abschnitt aus,
bildet einen Fingerabdruck und vergleicht ihn mit dem gespeicherten. Bei einer Änderung schreibt es
die Namen der geänderten Quellen nach $GITHUB_OUTPUT (geaendert=…), damit der Workflow ein Issue anlegt.
Es werden keine Daten aus dem Notariat gesendet, nur die öffentlichen Seiten abgerufen.
"""
import hashlib, html, json, os, re, sys, urllib.request

PFAD = os.path.join(os.path.dirname(__file__), "gerichtszustaendigkeit.json")


def text_von(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Zustaendigkeitskontrolle)"})
    roh = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "replace")
    roh = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", roh)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", roh))).strip()


def main():
    daten = json.load(open(PFAD, encoding="utf-8"))
    geaendert, fehler = [], []
    for q in daten["quellen"]:
        try:
            t = text_von(q["url"])
        except Exception as e:  # Seite nicht erreichbar: melden, Stand nicht ändern
            fehler.append(f"{q['name']}: {e}")
            continue
        m = re.search(q["von"] + r".*?(?=" + q["bis"] + ")", t, re.S)
        abschnitt = m.group(0) if m else ""
        if not abschnitt:
            fehler.append(f"{q['name']}: Abschnitt nicht gefunden (Seite umgebaut?)")
            continue
        fp = hashlib.sha256(abschnitt.encode()).hexdigest()
        if q.get("fingerabdruck") and q["fingerabdruck"] != fp:
            geaendert.append(q["name"])
        q["fingerabdruck"] = fp
    json.dump(daten, open(PFAD, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    with open(os.environ.get("GITHUB_OUTPUT", os.devnull), "a", encoding="utf-8") as out:
        out.write(f"geaendert={'; '.join(geaendert)}\n")
        out.write(f"fehler={'; '.join(fehler)}\n")
    print("Geändert:", geaendert or "nichts", "| Fehler:", fehler or "keine")


if __name__ == "__main__":
    sys.exit(main())
