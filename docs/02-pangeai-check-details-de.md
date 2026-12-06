# San Francisco – Gefahrenprüfung mit pangeai

Stand: 2026-12-06 · pangeai data_version `2026-12-02b`

## Ergebnis auf einen Blick

- **Einwohner 2025:** 831.816 (GHSL), Regel „mindestens 100.000“ erfüllt
- **Gefahren über der Schwelle:** 3 von 6 (Regel „mindestens 2“ erfüllt): Bodenverflüssigung, Erdrutsch, Waldbrand
- **Gebäude in der Erdbebenzone:** 162.801 (alle Gebäude der Stadt, Overture 2026-11-18)
- **Prüfung:** `check_city`, call_id **`61215bd196d80e46`**

## Die 6 Gefahren der Regel

| Gefahr | Einwohner in der Zone | Anteil der Einwohner | Bebaute Fläche in der Zone | Zählt für die Regel |
|---|---|---|---|---|
| Flusshochwasser (`flood_river`) | 40 | < 0,01 % | 30.746 m² | nein |
| Küstenhochwasser (`flood_coast`) | 2.034 | 0,24 % | 732.337 m² | nein |
| Bodenverflüssigung (`liquefaction`) | 92.572 | 11,1 % | 4.792.112 m² | **ja** |
| Erdrutsch (`landslide`) | 318.356 | 38,3 % | 13.366.160 m² | **ja** |
| Waldbrand / Siedlungsrand (`wildfire`) | 86.057 | 10,3 % | 3.152.002 m² | **ja** |
| Hitzetage (`hot_days`) | 0 | 0 % | 0 m² | nein |

Hinweise:
- Den Anteil der Einwohner habe ich selbst gerechnet: Einwohner in der Zone / 831.816. Der Wert `zone_share`, den pangeai liefert, ist ein **Flächen**anteil.
- „Bebaute Fläche in der Zone“ ist bei `check_city` das Feld `built_m2_in_zone`: GHSL-Grundfläche in m², **keine Anzahl** von Gebäuden. Die ganze Stadt hat 33.676.465 m².
- Bodenverflüssigung: Für 1,8 % der Einwohner fehlen Daten.
- Küstenhochwasser: Wasserstand 2,83 m (Sturmflut 1,80 m, 1000-jährlich, + Meeresspiegelanstieg 1,03 m bis 2100, SSP5-8.5). Deiche sind nicht berücksichtigt.
- Grobe Raster: Erdbeben in 5-km-Zellen, Bodenverflüssigung und Erdrutsch in 1-km-Zellen, Hitzetage in 27,8-km-Zellen.

## Erdbeben (`quake_pga`)

- **Zonenregel:** `quake_pga >= 0.1` g. Gemessen wird die Spitzen-Bodenbeschleunigung für ein 475-jährliches Erdbeben (10 % in 50 Jahren), auf Fels.
- **Begründung:** 0,1 g löst in anfälligem Boden Bodenverflüssigung aus (USGS OFR 94-663). Das ist **keine** Schadensschwelle.
- **Wirkung in der Regel:** Erdbeben ist keine eigene Gefahr in der Wertung. Es geht nur in die Bodenverflüssigung ein (Klasse 4 oder 5 **und** mindestens 0,1 g).
- **Ergebnis:** 100 % der Einwohner (831.816) und 33.676.465 m² bebaute Fläche liegen in der Zone.
- **Gebäude (Anzahl):** 162.801, gezählt mit `export_features` (Overture 2026-11-18.0) in 4 Teilgebieten:

| Teil | Gebäude | call_id |
|---|---|---|
| 1 (22 km²) | 26.262 | `62342ea5a7acf8e3` |
| 2 (19 km²) | 18.426 | `d1842d2b6d7c2d81` |
| 3 (44 km²) | 65.680 | `6f0d350095c10313` |
| 4 (37 km²) | 52.433 | `0fadbafeb0b5de58` |

- **Daten:** GEM Global Seismic Hazard Map 2023, CC BY-NC-SA 4.0 (nur nicht-kommerziell)

## Grenze

- **Datei:** `data/sf-boundary.geojson`
- **pangeai-Ref:** `1300ada288c22594`, 121,4 km²
- **Inhalt:** Festland + Treasure Island / Yerba Buena Island, nur Landfläche
- **Quelle:** US Census Bureau, Cartographic Boundary Files 2023, `cb_2023_us_county_500k.zip`, 1:500.000
  (https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_county_500k.zip), County GEOID **06075**
- **Census-Flächen:** 120,95 km² Land, 479,70 km² Wasser

### Schritte

1. `find_place` „San Francisco“: Die pangeai-Grenze hat 601 km² mit Bucht und Ozean, als reine Landgrenze ungeeignet.
2. Python-Umgebung mit `shapely` und `pyshp` angelegt.
3. Census-Datei heruntergeladen und entpackt.
4. Datensatz GEOID 06075 herausgezogen (`tools/extract_boundary.py`). Von 6 Teilflächen sind 2 behalten:
   - **behalten:** Festland (118,90 km²) und Treasure Island mit Yerba Buena Island (2,69 km²)
   - **verworfen:** Farallon-Inseln (0,86 km²), Alcatraz (0,11 km²), eine kleine Fläche in der Bucht (0,10 km²) und ein Zipfel von Angel Island (0,02 km²)
5. Daraus eine Fläche gebaut: 132 Eckpunkte, gültig, nicht vereinfacht. NAD83 und WGS84 weichen hier nur um rund 1 m ab, deshalb nicht umgerechnet.
6. `save_shapes`: Ref `1300ada288c22594` (121,4 km²)
7. `check_city`, zum Vergleich mit der pangeai-Grenze: Die eigene Grenze deckt 99,95 % davon ab.
8. Die Anteile der Einwohner selbst gerechnet.
9. Gebäude mit `export_features` gezählt. Das Gebiet hatte mehr als 150.000 Gebäude, pangeai hat es in 4 Teile aufgeteilt.

## Alle pangeai-Aufrufe

| Aufruf | Zweck | call_id |
|---|---|---|
| `list_layers` | alle Layer | `e4ed8844b6adfe00` |
| `find_place` | pangeai-Grenze San Francisco (Ref `f279439ff5347ad0`) | `1659ebf012102cc5` |
| `read_sites` | `hot_days` an 4 Punkten | `6c4e93c33164c8b9` |
| `save_shapes` | Landgrenze gespeichert (Ref `1300ada288c22594`) | `14b31253187638bf` |
| `check_city` | Prüfung gegen die Regeln | `61215bd196d80e46` |
| `list_layers` (hazard) | Zonenregeln | `a453cb4bd9b84973` |
| `export_features` Teil 1–4 | Gebäudezählung | `62342ea5a7acf8e3`, `d1842d2b6d7c2d81`, `6f0d350095c10313`, `0fadbafeb0b5de58` |

## Frühere Einzelabfrage: Hitzetage (2041–2060, SSP5-8.5, p90)

| Ort | Hitzetage über 35 °C pro Jahr | Kühlgradtage (Basis 18 °C) |
|---|---|---|
| Downtown, Mission, Outer Sunset | 0,5 | 725 |
| Bayview | 0,1 | 617 |

## Lizenzen

GHSL R2023A (JRC) · GEM 2023 (CC BY-NC-SA 4.0) · Zorn & Koks Bodenverflüssigung (ODbL 1.0) · NASA Erdrutsch-Anfälligkeit · Global WUI 2020 (CC BY 4.0) und MODIS MCD64A1 (CC0) · JRC GloFAS · COAST-RP und IPCC AR6 (CC BY 4.0) · Copernicus DEM GLO-30 · NASA NEX-GDDP-CMIP6 (CC0) · Overture Maps / OpenStreetMap (ODbL 1.0) · US Census Bureau (gemeinfrei)
