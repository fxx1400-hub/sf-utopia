# Film

One-minute film of the RSI City digital twin in action (formerly SF Utopia).

**Team:** RSI City (solo: Felix Hagleitner) · PangeAI organization for our tool calls: Felix Hagleitner's Organization

- **YouTube:** https://youtu.be/vyfMqz5YiTQ
- **File:** [`rsi-city-film-v1.zip`](rsi-city-film-v1.zip) (MP4 inside: 61 s, 1920×1080, 30 fps, H.264 + AAC, about 36 MB)

## Structure (61 s)

| Part | Length | What it shows |
|---|---:|---|
| PangeAI intro | 3 s | |
| San Francisco today | 6.5 s | "San Francisco today: 460,032 people live in cells touching a hazard zone." |
| Worst case today | 7 s | all hazards switched on: quake, liquefaction, landslide, wildfire, flood |
| Plan | 5.5 s | "Everyone stays: 831,816 of 831,816. Zero in every hazard zone." |
| Solar marsh | 6.5 s | panel rows on posts above the 2.83 m worst-case water, boardwalks |
| Cool Blocks | 6.5 s | Mission showcase; "81.4 % live within 800 m of rail" |
| Forest and fire-edge mosaic | 5.5 s | "5,366 ha of new nature" |
| Windmill Gate | 5.5 s | turbines on the west edge |
| Worst case in the plan | 6 s | "Show us what still stands." |
| Team | 4 s | Felix Hagleitner, solo team |
| PangeAI outro | 5 s | |

Every number in the subtitles is in the main [README](../README.md).

## Every number in the film

Numbers in the subtitles, with the time they are on screen (film v1, 61 s).

| Time (m:ss) | Number | Call-log row or call_id |
|---|---|---|
| 0:03–0:09 | 460,032 people live in cells touching a hazard zone | [L43](../data/call-log.csv?plain=1#L43) |
| 0:16–0:22 | Everyone stays: 831,816 of 831,816 | [L7](../data/call-log.csv?plain=1#L7) (`check_city` `61215bd196d80e46`), [L47](../data/call-log.csv?plain=1#L47) |
| 0:16–0:22 | Zero in every hazard zone | [L48–L52](../data/call-log.csv?plain=1#L48-L52); plan read with `read_sites`, [L170–L232](../data/call-log.csv?plain=1#L170-L232) |
| 0:22–0:28 | 2.83 m worst-case water | [L12](../data/call-log.csv?plain=1#L12) (`check_city` `61215bd196d80e46`), [L283](../data/call-log.csv?plain=1#L283) |
| 0:28–0:35 | 81.4 % live within 800 m of rail | [L59](../data/call-log.csv?plain=1#L59) |
| 0:35–0:40 | 5,366 ha of new nature | [L119](../data/call-log.csv?plain=1#L119) |

The twin's side panel is visible in the plan clip (0:16–0:22) and shows the same "Everyone stays: 831,816 of 831,816"; its other figures are too small to read in the film.

## How it was made

- **Recording:** real-time script with the graphics card (headless Edge, Chrome DevTools screencast at 1920×1080) driving [`twin/live.html`](../twin/live.html): camera moves and hazard switches are scripted, nothing is faked over a still. demoreel's own frame-by-frame recorder was too slow for 162,801 buildings.
- **Assembly:** demoreel (PangeAI intro and outro, captions, team card, music level and fades).
- **Music:** our own track, generated for the film and released under CC0 1.0.
- The film was recorded while the project was still called SF Utopia; the team card shows that name.
