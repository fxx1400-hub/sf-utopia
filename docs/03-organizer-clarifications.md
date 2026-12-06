# Organizer clarifications – #challenge-pangea-ai

Source: TUM.ai SF Hackathon Discord, channel `#challenge-pangea-ai`, 5 Dec 2026 22:18 – 6 Dec 2026 05:17 (CET).
Answers by Marek Miltner (organizer), brittanyperera, Tomáš Bedrník and Jan Kraus (PangeAI).

## Links
- Brief and toolkit: https://show.pangeai.com/hackathon-brief/
- Kick-off slides: https://show.pangeai.com/utopia-vs-the-earth/

## Tools and access
- No credit system: usage of PangeAI / Geoffrey is **unlimited** during the hackathon.
- The free plan has all Pro features for hackathon attendees, even if the app doesn't show it.
- There are **8 MCP tools built specifically for the hackathon**. They are only available via the MCP, not in the PangeAI app (details in the brief).
- The PangeAI team is available for questions during the full 24 h, including help with connecting the tools.
- Support handover: brittanyperera signed off at 05:17; another PangeAI engineer joins the channel ~45 min later (≈ 06:00) and stays for the rest of the hack.

## Scope
- The goal is to **improve the resilience of existing cities/places**, not to invent a city from scratch on an empty site.
- We are free to change and adapt pretty much anything (demolish, rebuild, re-route).

## How submissions are judged
- Submission = **video + GitHub repo**.
- Hazard-proofing is assessed by PangeAI's geo agent "Geoffrey", which reads the repo. → The repo must make the hazard logic and data traceable, not just the film.

## Submitting the plan (asked by another team, 6 Dec 2026 04:23; answered by brittanyperera, PangeAI, 04:48)

1. **Yes, save the whole plan with `save_shapes`**, with `residents` + `built_m2` on **each home shape**.
2. Put the **shapes ref(s) in the README**.
3. **Commit the GeoJSON of the shapes** to the repo as well.
4. Add our **team / org name** to the README so PangeAI can find our tool calls.

## Hazard assumptions
- Assume **all hazards present at the chosen location are cranked up to the worst case** ("up to 11").

## Hazard lock (≥ 2 hazards with ≥ 10,000 residents or ≥ 5 % in the zone)
- The lock applies **only to the input**, i.e. today's baseline from `check_city` when picking the city.
- The finished plan may fully clear a hazard zone (0 residents) even if that drops the hazard below the threshold.
- Workflow: pick a location that meets the requirements → assume worst case → design the adaptation.

## Warning time / preparedness
- Our call. If the city already has warnings (or we add e.g. a weather station / early-warning system), that defines the time window for a lockdown.
- For hazards with little or no warning (e.g. flash floods), the **infrastructure itself must already be prepared**.

## Earthquake scoring and built_m2 (asked by us, 6 Dec 2026 01:56; answered by brittanyperera, PangeAI, 02:10)

Our question: if a hazard zone covers 100 % of residents (earthquake shaking ≥ 0.1 g at 5 km), is it scored as neutral? And is `built_m2` in `save_shapes` the footprint or the floor area?

Answers:
1. **Earthquake is not scored on its own.** It is scored **through liquefaction**, and people can still be kept out of liquefaction zones. A hazard is only neutral if `check_city` flags it `city_wide` and there is nothing finer to compare (e.g. heat).
2. **`built_m2` = building footprint**, the same measure as the GHSL baseline in `check_city`. Floors / floor area should go in as a separate property.

## Residents counting and wildfire zone (asked by us, 6 Dec 2026 02:48; answered by brittanyperera, PangeAI, 02:55)

Our question: when we save planned districts with `save_shapes`, does Geoffrey count residents in a hazard zone from our `residents` attribute or from the 2025 population layer? Is the wildfire zone fixed to the WUI 2020 map, or can firebreaks / non-flammable buffers in our plan change it in Geoffrey's re-run?

Answers:
1. **Geoffrey uses our `residents` attribute**, scaled by the share of each district that lies inside the zone.
2. **The wildfire zone in the re-run is fixed** (WUI 2020 + 2017–24 burns). Firebreaks won't change that number by default.
3. We can still **make the case for firebreaks separately** with our own data and working; PangeAI will weigh it in.
4. Trade-off: clearing vegetation can hurt the **Sustainable score and biodiversity**.

## save_shapes coverage and Hazard-proof scoring (asked by us, 6 Dec 2026 03:16; answered by brittanyperera, PangeAI, 03:21)

Our question: should `save_shapes` cover the whole city (incl. unchanged areas) or only changed areas, and does an emptied area need a shape with `residents = 0`? Is Hazard-proof graded by how much exposure drops, or is "fewer than today in every hazard" enough for full points?

Answers:
1. **Save the whole city, unchanged areas included.** PangeAI checks that everyone is still housed by **adding up `residents` across all our shapes**.
2. **Emptied areas can simply be left out** (no shape with `residents = 0` needed).
3. **Hazard-proof is scored hazard by hazard:** points for each hazard where **fewer people and buildings** are in the zone than today; **no points** where it stays the same.
4. **Penalty:** if our changes **increase exposure to any hazard elsewhere**, that also lowers the score.

## Fixed hazard zones, defences and flair (asked by another team, 6 Dec 2026 03:44; answered by brittanyperera, PangeAI, 03:52–03:54)

Question: can we swap tiles or influence which tiles a flood affects? And how / with which tools can we "improve" a tile (flair)?

Answers:
1. **No tiles to swap.** Flood zones are **fixed from the data**. What we control is **where people and buildings go** – keep them out of the zones.
2. **Defences (e.g. flood barriers) don't change the re-run numbers**, because the zones are fixed. But we can **make the case with data**, e.g. show a barrier is taller than the worst-case water level in the toolkit, or a defence that changes where water goes. This is guidance only; creativity is welcome.
3. **Flair is not an upgrade mechanic.** It is our own spin on the challenge: creativity, going beyond the bare minimum, presentation, out-of-the-box ideas.

## Adding new elements to the plan (asked by another team, 6 Dec 2026 04:02; answered by brittanyperera, PangeAI, 04:08)

Question: if the built-in tools only move buildings/people, can flair only come from urban redesign, or can we add new things? Is there a tool for it, or can Claude add it to the video?

Answers:
1. **Don't feel restricted** – as long as we **stick to the locks and meet the overall goals**, we're fine.
2. **New elements are allowed; urban redesign is encouraged.** The toolkit doesn't build them for us: its tools read the data, save our shapes (`save_shapes`) and check where they sit (`read_sites`).
3. **Claude may build new elements into the 3D twin.** We must **justify them** (in the code or the video): they make sense, don't cause excessive hazard exposure, and add benefit or are simply a cool addition.
4. **The video is a recording of the twin** → add things **to the twin**, not just to the video.

## Video style (asked by another team, 6 Dec 2026 03:13; answered by brittanyperera, PangeAI, 03:44)

- **Free to change the video's look** (e.g. full-screen city rendering instead of the small centered window).
- **Required:** the **PangeAI logo and intro** must stay in.

## +10 bonus: vision model (asked by another team, 6 Dec 2026 02:20; answered by brittanyperera, PangeAI, 02:20–02:36)

1. **Imagery:** any aerial photos (e.g. orthophotos) are fine, not only satellite data like Sentinel-2. What counts is that the analysis comes from imagery alone.
2. **Checking:** PangeAI picks **10 finds at random from everything the model finds in the zone**; **1 point per correct find**. → Precision matters: every weak find lowers the expected score.
3. **Repo:** they want to see in the GitHub repo **how the model was built**.
4. **Partial work counts:** a working vision model is hard in the time frame, so an attempt is better than none. **No points are deducted** for an imperfect model; there may be points just for building and testing one.

## Submission checklist (derived from the answers above)
- [x] Final plan saved with `save_shapes` – whole city, `residents` + `built_m2` on each home shape (+ `floors`, `floor_area_m2` as extra properties): final ref `01a4c78cefa7cece`, 369 shapes
- [x] Sum of `residents` across all shapes = everyone housed (831,816)
- [x] Shapes ref(s) listed in the root `README.md`
- [x] GeoJSON of the shapes committed to the repo (`data/plan_shapes.geojson`)
- [x] Team / org name in the README (so PangeAI can find our calls)
- [x] Justification for new elements and defences (code or docs): `docs/06-new-elements.md`
- [x] Vision model pipeline documented (if attempted): `bonus/`
- [x] Video recorded from the 3D twin, with PangeAI logo and intro: `film/`, https://www.youtube.com/watch?v=bYqxyt2l_gg

## Implications for RSI City
- Baseline San Francisco passes the lock (3 hazards: landslide, liquefaction, wildfire – see [01-baseline-san-francisco.md](01-baseline-san-francisco.md)). The plan is free to move people out of these zones entirely.
- Earthquake risk is handled through liquefaction (92,572 residents today): clearing liquefaction zones is our earthquake answer in the score.
- In `save_shapes`, `built_m2` is the footprint; we add `floors` and `floor_area_m2` as extra properties. Compact, taller buildings (up to ~6 floors) lower footprint in hazard zones while housing the same people.
- The `residents` attribute per district is what gets scored → set it carefully and keep district shapes clean against zone boundaries (partial overlap is counted pro rata).
- `save_shapes` must cover the **whole city**; the sum of `residents` across all shapes must still house everyone (831,816 today). Emptied zones are simply not saved.
- Hazard-proof = **one score per hazard**: reduce people *and* buildings in every baseline hazard zone (landslide, liquefaction, wildfire, coastal flood, river flood). Unchanged = 0 points for that hazard.
- **Relocation check:** people moved out of one zone must not land in another hazard zone (e.g. landslide → liquefaction or coastal flood), or the score drops.
- **All hazard zones are fixed** (flood, wildfire, …). The score moves only through where people and buildings are. Defences (seawalls, firebreaks, slope stabilisation) are an extra argument in the docs, backed with data (e.g. barrier height vs. worst-case 2.83 m storm tide), not a score lever.
- Wildfire: firebreaks are optional and must be weighed against vegetation loss (Sustainable score, biodiversity).
- All baseline hazards are to be treated at worst case, including those below the lock threshold (coastal flood, river flood).
- Earthquake, liquefaction and landslide give little or no warning → passive resilience (siting, foundations, structure), not evacuation.
- Where warning time exists (e.g. wildfire, coastal storm tide), document the early-warning chain and the lockdown/evacuation playbook in the repo.
- **New elements** (parks, barriers, transit, landmarks, …) go **into the 3D twin** (`twin/`), each with a short justification in code or docs: why it makes sense, hazard exposure check via `read_sites`, benefit.
- **Flair** = creativity and presentation beyond the minimum → this is where SF-specific ideas (landmarks, new street grid, expert input from the architect interview) pay off.
- **Video:** recorded from the twin; free styling (e.g. full-screen rendering), but keep the PangeAI logo and intro.
- Vision bonus: if we attempt it, output only high-confidence finds (random sample of 10 → precision over recall) and document the pipeline in the repo. Aerial orthophotos of SF are allowed as input.
