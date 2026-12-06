# Film

One-minute film of the RSI City digital twin in action (formerly SF Utopia).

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

## How it was made

- **Recording:** real-time script with the graphics card (headless Edge, Chrome DevTools screencast at 1920×1080) driving [`twin/live.html`](../twin/live.html): camera moves and hazard switches are scripted, nothing is faked over a still. demoreel's own frame-by-frame recorder was too slow for 162,801 buildings.
- **Assembly:** demoreel (PangeAI intro and outro, captions, team card, music level and fades).
- **Music:** our own track, generated for the film and released under CC0 1.0.
- The film was recorded while the project was still called SF Utopia; the team card shows that name.
