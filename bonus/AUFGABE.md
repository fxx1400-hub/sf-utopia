# Bonus-Aufgabe: eigenes Modell (+10 Punkte)

Quelle: https://show.pangeai.com/hackathon-brief/_v6-d8eb67d3/ (abgerufen 2026-12-05, Rohkopie in `_download/`)

## Wortlaut aus dem Brief

> **+10 Bonus for your own model**
> Train a model that spots what already stands in a hazard zone from satellite images alone: buildings, building sites, parks, liveable areas. The zone can be today's, a possible one, or a worst case.
> Bring your own imagery, or pull a free 10 m scene with our scene finder. We check 10 of its finds by eye against the imagery and our hazard layers. Up to 10 points on top of the 100.

Aus dem Bewertungsblock: „100 points / +10 bonus for your own model“

Zum Tool (Abschnitt Toolkit, 07 find_scenes):
> Finds the clearest Sentinel-2 satellite scene at a point, for the bonus model.
> Limits: A date range of up to 10 years, starting no later than today. Under 60 % cloud. The whole scene comes back; clip it yourself. A plain image URL, not one of the 5-minute download links.

Imagery-Layer: „Satellite scenes `scene` – True-colour Sentinel-2 images from 2017 on, through find_scenes – RGB, 10 m – Copernicus Sentinel-2 via Earth Search“

Allgemeine Regeln, die auch für den Bonus gelten:
> One GitHub repo. Judges get only what is in it or linked from it, and everything is judged inside your city boundary.
> Judges get only your GitHub repo and what it links to. If it is not there, it is not judged.
> Keep every receipt (call_id). Judges re-run five random numbers from your call log.
> Numbers from your own data count when your log shows the source and the step.

## Kurz beantwortet

| Frage | Antwort laut Brief |
|---|---|
| Was erkennen? | Was **schon** in einer Gefahrenzone steht, **nur aus Satellitenbildern**: Gebäude, Baustellen, Parks, Wohn-/lebenswerte Flächen. Zone: heutige, mögliche oder Worst Case. |
| Was abgeben? | Kein eigener Abgabepunkt für den Bonus genannt. Implizit: Code + Ergebnisse („finds“) im selben GitHub-Repo, innerhalb der Stadtgrenze, mit call_id im Log. |
| Wie geprüft? | Stichprobe: **10 Funde** des Modells werden **per Auge** gegen das Bild und die PangeAI-Hazard-Layer geprüft. |
| Bedingungen | „from satellite images alone“; eigene Bilder oder find_scenes; bis zu 10 Punkte (also anteilig); nur innerhalb der Stadtgrenze; was nicht im Repo ist, zählt nicht. Nicht genannt: Format der Funde, Mindestgenauigkeit, Modelltyp. |

## Verfügbare Bilder (find_scenes)

- **call_id: `a13f79931bf3b9d0`** (data_version 2026-12-02b)
- Aufruf: point `[-122.44, 37.76]` (Mitte SF), Zeitraum 2025-12-05 bis 2026-12-05.
  Hinweis: find_scenes nimmt einen Punkt, keinen Shape-Ref. Die Grenze `1300ada288c22594`
  ließ sich nicht direkt übergeben; ich habe deshalb einen Punkt in der Grenze genommen.
- Ergebnis (das Tool gibt immer genau **eine** Szene zurück, die am wenigsten bewölkte):
  - Quelle: Copernicus Sentinel-2 L2A über Earth Search (AWS), frei/offen
  - Szene: `S2B_10SEG_20251229_0_L2A`, Kachel 10SEG
  - **Datum: 2025-12-29**
  - Auflösung: **10 m, RGB-Echtfarbe (TCI)**, Cloud-Optimized GeoTIFF
  - URL: https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/10/S/EG/2025/12/S2B_10SEG_20251229_0_L2A/TCI.tif
  - Footprint: ca. lon −123.00 bis −121.75, lat 36.95 bis 37.95
  - SF-Grenze (bbox −122.514/37.708 bis −122.359/37.832, aus `sf-boundary.geojson`) liegt **komplett** in der Szene.
- Einschränkungen: nur RGB (keine NIR-Bänder über dieses Tool), Winteraufnahme; 10 m reicht
  für Parks/Freiflächen/bebaute Blöcke, nicht für einzelne Gebäude.

## Machbarkeit in 90 Minuten (ohne Adminrechte)

Ausgangslage: Python 3.12 als Benutzerinstallation (AppData), pip 25 vorhanden, **keine** Pakete
installiert (kein numpy, sklearn, rasterio, torch). `pip install --user` geht ohne Admin.

**Variante A (empfohlen): Pixel-/Patch-Klassifikator mit Random Forest, ca. 75 bis 90 min**
- Pakete: numpy, scikit-learn, rasterio, shapely (alles Wheels, ca. 150 MB, ca. 5 min)
- Nur den SF-Ausschnitt des COG lesen (rasterio liest Fenster direkt per URL, keine 200-MB-Datei)
- Labels: export_features (Gebäude, Schutzgebiete/Parks, Gewässer) auf das 10-m-Raster gerastert.
  Das Modell sieht dann **nur das Bild** (RGB + einfache Textur aus 3×3/5×5-Patches), wie verlangt
- Klassen: bebaut / Grün-Park / Wasser / offen-kahl (Baustellen bei 10 m nur grob als „kahl“)
- Gefahrenzone per export_grid (z. B. Überflutung/Meeresspiegel, Worst Case) drüberlegen
- Ausgabe: GeoJSON mit Funden (Klasse, Konfidenz, Zone) + Metriken auf Hold-out + call_ids
- Risiko: Abgleich von Raster und Labels und die Hazard-Zonenregel kosten Zeit; Baustellen schwach

**Variante B: kleines CNN (PyTorch CPU), ca. 2 bis 3 h, in 90 min riskant**
- torch CPU ca. 200 MB+, Training auf CPU langsam; bessere Texturen, aber kaum Zeit zur Kontrolle

Offene Fragen: Abgabeformat der „finds“ ist nicht festgelegt; Gebäude einzeln sind bei 10 m nicht
erkennbar, nur bebaute Flächen.
