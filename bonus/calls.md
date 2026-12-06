# Tool-Call-Log (Bonus-Modell)

Alle Aufrufe des PangeAI-Toolkits für das Bonus-Modell, data_version 2026-12-02b.

| call_id | Tool | Eingaben | Ergebnis / Datei |
|---|---|---|---|
| `a13f79931bf3b9d0` | find_scenes | point [-122.44, 37.76], 2025-12-05 bis 2026-12-05 | Sentinel-2 L2A `S2B_10SEG_20251229_0_L2A`, TCI 10 m RGB, 2025-12-29 → `data/s2_tci_20251229_sf_10m.tif` (auf SF-Raster zugeschnitten) |
| `a453cb4bd9b84973` | list_layers | group hazard | Zonenregeln der Gefahren-Layer |
| `e247144ad1074cb9` | list_layers | group land | land_cover = ESA WorldCover 2021, 10 m |
| (abgelehnt, keine id) | export_grid | land_cover + 4 Gefahren, 20 m | too_many_cells → in zwei Aufrufe geteilt |
| `aa3d22601e2fb122` | export_grid | shapes_ref 1300ada288c22594, land_cover, cell_m 20 | 11 Klassenanteile, 868×692 → `data/landcover_20m_aa3d22601e2fb122.tif` (nur Trainingslabels) |
| `04fdd0d47a6f12fa` | export_grid | shapes_ref 1300ada288c22594, flood_coast, wildfire, liquefaction, landslide, cell_m 20 | 23 Bänder inkl. in_zone → `data/hazards_20m_04fdd0d47a6f12fa.tif` |

## Schritte (eigene Verarbeitung)

1. Szene per HTTP-Range nur im SF-Fenster gelesen und auf das 20-m-Raster ×2 (≈10 m) in EPSG:4326 umprojiziert (bilinear).
2. Merkmale je 20-m-Zelle nur aus dem Bild: RGB, Helligkeit, Farbverhältnisse, ExG, Sobel-Gradient; Mittel/Streuung in 20/50/110-m-Fenstern.
3. Labels aus land_cover: Gruppe mit ≥ 60 % Anteil (bebaut / grün / kahl / Wasser); sonst kein Label.
4. Random Forest (150 Bäume), räumlicher Hold-out (jede 5. 800-m-Kachel nur zum Testen).
5. Vorhersage für alle Zellen; „Fund“ = zusammenhängende Fläche einer Klasse (bebaut, grün, kahl; kein Wasser) in einer Gefahrenzone (in_zone-Anteil ≥ 50 %), in 200-m-Kacheln geschnitten, ≥ 10 Zellen (4.000 m²) und mittlere Konfidenz ≥ 0,7 → 4.589 Funde in `outputs/finds.geojson`.

## finds_top: Auswahl und Zonenprüfung

| call_id | Tool | Eingaben | Ergebnis |
|---|---|---|---|
| `1edff7e1ba091604` | export_features (aus der Haupt-Sitzung, nur gelesen) | roads, SF | `../exports/roads_f8fece2d.geojson`; motorway/trunk/primary als Straßenmaske |
| `e06f6661328d2443` | read_sites | 50 Punkte, 4 Gefahren-Layer, boundary 1300ada288c22594 | 9 gelesen (Antwortlimit) |
| `a484caa6a92031f6`, `ac38d1b29379a028`, `783b4440f634881b` | read_sites | dieselben 50 Punkte, offset 9 / 22 / 35, Layer flood_coast | je 13 gelesen |
| `c393c8f96959ef83`, `a14977be8bad75e1`, `be189693993f4d7c`, `5ec10a7d99a3d5cf`, `8a94e6b818b1ca3e`, `de408466ca76a35a`, `7edb76c9608493e6`, `9dac155e13d4a9f8`, `878ead78f6574edc`, `58bd8887077db1f6`, `42690ea0dae3c9f6`, `c5d0f6b5cdbbc402`, `f39f5b38c5455ce2` | read_sites | je 13 Punkte, Layer flood_coast | je 13 gelesen |

Die Zonenzugehörigkeit kommt aus dem `exposure`-Block jeder Antwort (zone_share 1 = in der Zone, 0 = nicht,
nicht modelliert = nicht). Ergebnis je Punkt mit call_id: `outputs/zone_checks.json`.

Schritte:
6. `select_top.py candidates`: nur bebaut/grün (kahl nur bei Konfidenz ≥ 0,97); Funde mit > 50 % Zellen auf
   großen Straßen (motorway 15 m, trunk 12 m, primary 10 m halbe Breite, gepuffert) raus (114 Funde);
   je Gefahr und Klasse die sichersten Funde mit ≥ 400 m Abstand → 217 Kandidaten.
7. read_sites für alle 217 Punkte; `select_top.py finalize`: 8 Punkte liegen nicht in ihrer Zone
   (7 flood_coast, 1 landslide) → **209 Funde in `outputs/finds_top.geojson`**.
   Grund für die flood_coast-Abweichungen: Das flood_coast-Band in export_grid zählt nur bekannte Punkte und kann
   laut Toolkit-Beschreibung höher liegen als check_city / read_sites.
8. `filter_water.py` (liest `../exports/grid_100m_0df77938.tif`, export_grid mit water_occurrence, call `dd21d19ef6c0875b`, aus der Haupt-Sitzung, nur gelesen): Grün-Funde, deren Zellen (plus 1 Zelle Rand) water_occurrence > 5 % haben oder an vorhergesagtes
   Wasser grenzen, raus: **18 Funde** → 191 Funde.
9. `remove_manual.py`: Fund 3394 von Hand entfernt (Ufer, halb über Wasser; Grenzfall aus Sichtprüfung 2) → **190 Funde in `outputs/finds_top.geojson`**.
