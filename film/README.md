# Film

**San Francisco 2100: Everyone Stays, No One in Harm's Way | Utopia vs the Earth**: the one-minute film of the RSI City digital twin in action.

**Team:** RSI City (solo: Felix Hagleitner) · PangeAI organization for our tool calls: Felix Hagleitner's Organization

- **YouTube:** https://www.youtube.com/watch?v=bYqxyt2l_gg
- **File (final version, v4):** [`rsi-city-film-v4.zip`](rsi-city-film-v4.zip) (MP4 inside: 59.6 s, 1920×1080, 30 fps, H.264 + AAC, about 40 MB)
- **Contact sheet:** [`film-v4-sheet.jpg`](film-v4-sheet.jpg)
- Earlier versions: [`rsi-city-film-v3.zip`](rsi-city-film-v3.zip) (6 steps, without the marsh shore and the Downtown towers) and [`rsi-city-film-v1.zip`](rsi-city-film-v1.zip) (recorded while the project was still called SF Utopia); see the end of this page.

## Structure (v4, 59.6 s)

| Time (m:ss) | Part | What it shows |
|---|---|---|
| 0:00–0:03 | PangeAI intro | |
| 0:03–0:06 | The worst case, San Francisco today | the hazards switch on one after another |
| 0:06–0:11 | Risks: wildfire and landslides | "Wildfire where homes meet wildland." "Landslides on the hills." |
| 0:11–0:16 | Today → plan | "Everyone stays: 831,816. 460,032 move to safe ground." |
| 0:16–0:19 | The plan | "How we make it hazard-proof: 7 steps." |
| 0:19–0:22 | 1/7 Shore | Mission Bay as tidal marsh: "The flood shore becomes tidal marsh, old streets become boardwalks." ([docs/06](../docs/06-new-elements.md)) |
| 0:22–0:25 | 2/7 Solar | "On the marsh we build 55.2 MW of solar, panels above the 2.83 m worst-case water." |
| 0:25–0:27 | 3/7 Homes | Cool Blocks: "81.4 % within 10 min of rail." |
| 0:27–0:30 | 4/7 Slopes | "Slopes become forest: 5,366 ha new nature." |
| 0:30–0:33 | 5/7 Buildings | "Stiff concrete, no gas mains in hazard ground: no fire like 1906." |
| 0:33–0:37 | 6/7 Alerts | "Every alert has a destination." (warning chain, concept: map, route, safe harbour) |
| 0:37–0:40 | 7/7 Wind | "Wind where it blows strongest." (Windmill Gate) |
| 0:40–0:46 | Worst case, every hazard on | "Every hazard at once: every home still stands." |
| 0:46–0:50 | Downtown | the Salesforce towers from above and between the towers: "The most iconic towers stay." |
| 0:50–0:54 | Residents in each scored hazard zone | today → RSI City, counting down to 0 |
| 0:55–0:57 | Team | Felix Hagleitner · RSI City, link to the twin |
| 0:57–0:59.6 | "Created with PangeAI" | |

## Every number in the film

Numbers that can be read on screen in v4, with the time they are shown.

| Time (m:ss) | Number | Call-log row or call_id |
|---|---|---|
| 0:12–0:15 | Everyone stays: 831,816 | [L7](../data/call-log.csv?plain=1#L7) (`check_city` `61215bd196d80e46`), [L47](../data/call-log.csv?plain=1#L47) |
| 0:12–0:15 | 460,032 move to safe ground | [L43](../data/call-log.csv?plain=1#L43) (residents in cells touching a scored zone) |
| 0:22–0:24 | 55.2 MW of solar on the marsh | [L137](../data/call-log.csv?plain=1#L137) |
| 0:22–0:24 | 2.83 m worst-case water | [L12](../data/call-log.csv?plain=1#L12) (`check_city` `61215bd196d80e46`), [L283](../data/call-log.csv?plain=1#L283) |
| 0:25–0:26 | 81.4 % within 10 min of rail | [L59](../data/call-log.csv?plain=1#L59) (800 m); wording "10 min" [L284](../data/call-log.csv?plain=1#L284) |
| 0:28–0:29 | 5,366 ha new nature | [L119](../data/call-log.csv?plain=1#L119) |
| 0:31–0:32 | 1906 (the earthquake and fire) | historical; [docs/06, earthquake automation](../docs/06-new-elements.md) |
| 0:34–0:36 | Alert card: safe harbour #540, 393 m | [L274](../data/call-log.csv?plain=1#L274) |
| 0:50–0:51 | Today: landslide 318,356 · liquefaction 92,572 · wildfire 86,057 · coastal flood 2,034 · river flood 40 | [L9–L13](../data/call-log.csv?plain=1#L9-L13) (`check_city` `61215bd196d80e46`) |
| 0:51–0:53 | RSI City: 0 in each of the five zones | [`data/plan_balance.json`](../data/plan_balance.json), `read_sites` [L170–L232](../data/call-log.csv?plain=1#L170-L232) |
| 0:53 | 831,816 of 831,816 stay · 5,366 ha new nature | [L47](../data/call-log.csv?plain=1#L47), [L119](../data/call-log.csv?plain=1#L119) |
| 0:53 | Footnote: 17 shapes with 6,762 residents have no liquefaction class; shaking ≥ 0.1 g covers the whole city | [`data/plan_balance.json`](../data/plan_balance.json); [L8](../data/call-log.csv?plain=1#L8), [L3](../data/call-log.csv?plain=1#L3) |

"7 steps" (0:16–0:19) counts the film's own chapters 1/7 to 7/7, not data. During the countdown (0:50–0:53) the numbers pass through intermediate values; only the start and end values are data. The new shore and Downtown scenes carry no numbers.

## How it was made

- **Recording:** real-time script with the graphics card (headless Edge, Chrome DevTools screencast at 1920×1080) driving [`twin/live.html`](../twin/live.html): camera moves and hazard switches are scripted, nothing is faked over a still. demoreel's own frame-by-frame recorder was too slow for 162,801 buildings.
- **Assembly:** demoreel (PangeAI intro and outro, captions, team card, music level and fades).
- **Music:** our own track, generated for the film and released under CC0 1.0.

## Earlier versions

- **v3** ([`rsi-city-film-v3.zip`](rsi-city-film-v3.zip), [`film-v3-sheet.jpg`](film-v3-sheet.jpg), 59.9 s, YouTube https://youtu.be/PF1TPcnoQqg): 6 steps; the same numbers as v4, without the marsh shore and the Downtown towers.
- **v1** ([`rsi-city-film-v1.zip`](rsi-city-film-v1.zip), 61 s): recorded while the project was still called SF Utopia; its team card shows that name. Its subtitle numbers:

| Time (m:ss) | Number | Call-log row or call_id |
|---|---|---|
| 0:03–0:09 | 460,032 people live in cells touching a hazard zone | [L43](../data/call-log.csv?plain=1#L43) |
| 0:16–0:22 | Everyone stays: 831,816 of 831,816 | [L7](../data/call-log.csv?plain=1#L7), [L47](../data/call-log.csv?plain=1#L47) |
| 0:16–0:22 | Zero in every hazard zone | [L48–L52](../data/call-log.csv?plain=1#L48-L52); `read_sites` [L170–L232](../data/call-log.csv?plain=1#L170-L232) |
| 0:22–0:28 | 2.83 m worst-case water | [L12](../data/call-log.csv?plain=1#L12), [L283](../data/call-log.csv?plain=1#L283) |
| 0:28–0:35 | 81.4 % live within 800 m of rail | [L59](../data/call-log.csv?plain=1#L59) |
| 0:35–0:40 | 5,366 ha of new nature | [L119](../data/call-log.csv?plain=1#L119) |
