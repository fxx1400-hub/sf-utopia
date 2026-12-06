# Film

**San Francisco 2100: Everyone Stays, No One in Harm's Way | Utopia vs the Earth**: the one-minute film of the RSI City digital twin in action.

**Team:** RSI City (solo: Felix Hagleitner) · PangeAI organization for our tool calls: Felix Hagleitner's Organization

- **YouTube:** https://youtu.be/vyfMqz5YiTQ
- **File (current version, v3):** [`rsi-city-film-v3.zip`](rsi-city-film-v3.zip) (MP4 inside: 59.9 s, 1920×1080, 30 fps, H.264 + AAC, about 39 MB)
- **Contact sheet:** [`film-v3-sheet.jpg`](film-v3-sheet.jpg)
- Earlier version: [`rsi-city-film-v1.zip`](rsi-city-film-v1.zip) (61 s, recorded while the project was still called SF Utopia; see the end of this page)

## Structure (v3, 59.9 s)

| Time (m:ss) | Part | What it shows |
|---|---|---|
| 0:00–0:03 | PangeAI intro | |
| 0:03–0:07 | The worst case, San Francisco today | the hazards switch on one after another |
| 0:07–0:12 | Risks: wildfire and landslides | "Wildfire where homes meet wildland." "Landslides on the hills." |
| 0:12–0:17 | Today → plan | "Everyone stays: 831,816. 460,032 move to safe ground." |
| 0:17–0:20 | The plan | "How we make it hazard-proof: 6 steps." |
| 0:20–0:24 | 1/6 Homes | Cool Blocks: "81.4 % within 10 min of rail." |
| 0:24–0:28 | 2/6 Shore | "On the marsh we build 55.2 MW of solar, panels above the 2.83 m worst-case water." |
| 0:28–0:31 | 3/6 Slopes | "Slopes become forest: 5,366 ha new nature." |
| 0:31–0:35 | 4/6 Buildings | "Stiff concrete, no gas mains in hazard ground: no fire like 1906." |
| 0:35–0:39 | 5/6 Alerts | "Every alert has a destination." (warning chain, concept) |
| 0:39–0:42 | 6/6 Energy | "Wind where it blows strongest." (Windmill Gate) |
| 0:42–0:49 | Worst case, every hazard on | "Every hazard at once: every home still stands." |
| 0:49–0:55 | Residents in each scored hazard zone | today → RSI City, counting down to 0 |
| 0:55–0:57 | Team | Felix Hagleitner · RSI City, link to the twin |
| 0:57–0:60 | "Created with PangeAI" | |

## Every number in the film

Numbers that can be read on screen in v3, with the time they are shown.

| Time (m:ss) | Number | Call-log row or call_id |
|---|---|---|
| 0:13–0:17 | Everyone stays: 831,816 | [L7](../data/call-log.csv?plain=1#L7) (`check_city` `61215bd196d80e46`), [L47](../data/call-log.csv?plain=1#L47) |
| 0:13–0:17 | 460,032 move to safe ground | [L43](../data/call-log.csv?plain=1#L43) (residents in cells touching a scored zone) |
| 0:21–0:23 | 81.4 % within 10 min of rail | [L59](../data/call-log.csv?plain=1#L59) (800 m); wording "10 min" [L284](../data/call-log.csv?plain=1#L284) |
| 0:24–0:27 | 55.2 MW of solar on the marsh | [L137](../data/call-log.csv?plain=1#L137) |
| 0:24–0:27 | 2.83 m worst-case water | [L12](../data/call-log.csv?plain=1#L12) (`check_city` `61215bd196d80e46`), [L283](../data/call-log.csv?plain=1#L283) |
| 0:28–0:30 | 5,366 ha new nature | [L119](../data/call-log.csv?plain=1#L119) |
| 0:31–0:34 | 1906 (the earthquake and fire) | historical; [docs/06, earthquake automation](../docs/06-new-elements.md) |
| 0:35–0:38 | Alert card: safe harbour #540, 393 m | [L274](../data/call-log.csv?plain=1#L274) |
| 0:49–0:52 | Today: landslide 318,356 · liquefaction 92,572 · wildfire 86,057 · coastal flood 2,034 · river flood 40 | [L9–L13](../data/call-log.csv?plain=1#L9-L13) (`check_city` `61215bd196d80e46`) |
| 0:51–0:54 | RSI City: 0 in each of the five zones | [`data/plan_balance.json`](../data/plan_balance.json), `read_sites` [L170–L232](../data/call-log.csv?plain=1#L170-L232) |
| 0:52–0:54 | 831,816 of 831,816 stay · 5,366 ha new nature | [L47](../data/call-log.csv?plain=1#L47), [L119](../data/call-log.csv?plain=1#L119) |
| 0:52–0:54 | Footnote: 17 shapes with 6,762 residents have no liquefaction class; shaking ≥ 0.1 g covers the whole city | [`data/plan_balance.json`](../data/plan_balance.json); [L8](../data/call-log.csv?plain=1#L8), [L3](../data/call-log.csv?plain=1#L3) |

"6 steps" (0:17–0:20) counts the film's own chapters 1/6 to 6/6, not data. During the countdown (0:49–0:52) the numbers pass through intermediate values; only the start and end values are data.

## How it was made

- **Recording:** real-time script with the graphics card (headless Edge, Chrome DevTools screencast at 1920×1080) driving [`twin/live.html`](../twin/live.html): camera moves and hazard switches are scripted, nothing is faked over a still. demoreel's own frame-by-frame recorder was too slow for 162,801 buildings.
- **Assembly:** demoreel (PangeAI intro and outro, captions, team card, music level and fades).
- **Music:** our own track, generated for the film and released under CC0 1.0.

## Earlier version (v1, 61 s)

[`rsi-city-film-v1.zip`](rsi-city-film-v1.zip): recorded while the project was still called SF Utopia; its team card shows that name. Its subtitle numbers:

| Time (m:ss) | Number | Call-log row or call_id |
|---|---|---|
| 0:03–0:09 | 460,032 people live in cells touching a hazard zone | [L43](../data/call-log.csv?plain=1#L43) |
| 0:16–0:22 | Everyone stays: 831,816 of 831,816 | [L7](../data/call-log.csv?plain=1#L7), [L47](../data/call-log.csv?plain=1#L47) |
| 0:16–0:22 | Zero in every hazard zone | [L48–L52](../data/call-log.csv?plain=1#L48-L52); `read_sites` [L170–L232](../data/call-log.csv?plain=1#L170-L232) |
| 0:22–0:28 | 2.83 m worst-case water | [L12](../data/call-log.csv?plain=1#L12), [L283](../data/call-log.csv?plain=1#L283) |
| 0:28–0:35 | 81.4 % live within 800 m of rail | [L59](../data/call-log.csv?plain=1#L59) |
| 0:35–0:40 | 5,366 ha of new nature | [L119](../data/call-log.csv?plain=1#L119) |
