# Organizer clarifications – #challenge-pangea-ai

Source: TUM.ai SF Hackathon Discord, channel `#challenge-pangea-ai`, 5 Dec 2026 22:18 – 6 Dec 2026 00:42 (CET).
Answers by Marek Miltner (organizer), brittanyperera, Tomáš Bedrník and Jan Kraus (PangeAI).

## Links
- Brief and toolkit: https://show.pangeai.com/hackathon-brief/
- Kick-off slides: https://show.pangeai.com/utopia-vs-the-earth/

## Tools and access
- No credit system: usage of PangeAI / Geoffrey is **unlimited** during the hackathon.
- The free plan has all Pro features for hackathon attendees, even if the app doesn't show it.
- There are **8 MCP tools built specifically for the hackathon**. They are only available via the MCP, not in the PangeAI app (details in the brief).
- The PangeAI team is available for questions during the full 24 h, including help with connecting the tools.

## Scope
- The goal is to **improve the resilience of existing cities/places**, not to invent a city from scratch on an empty site.
- We are free to change and adapt pretty much anything (demolish, rebuild, re-route).

## How submissions are judged
- Submission = **video + GitHub repo**.
- Hazard-proofing is assessed by PangeAI's geo agent "Geoffrey", which reads the repo. → The repo must make the hazard logic and data traceable, not just the film.

## Hazard assumptions
- Assume **all hazards present at the chosen location are cranked up to the worst case** ("up to 11").

## Hazard lock (≥ 2 hazards with ≥ 10,000 residents or ≥ 5 % in the zone)
- The lock applies **only to the input**, i.e. today's baseline from `check_city` when picking the city.
- The finished plan may fully clear a hazard zone (0 residents) even if that drops the hazard below the threshold.
- Workflow: pick a location that meets the requirements → assume worst case → design the adaptation.

## Warning time / preparedness
- Our call. If the city already has warnings (or we add e.g. a weather station / early-warning system), that defines the time window for a lockdown.
- For hazards with little or no warning (e.g. flash floods), the **infrastructure itself must already be prepared**.

## Implications for SF Utopia
- Baseline San Francisco passes the lock (3 hazards: landslide, liquefaction, wildfire – see [01-baseline-san-francisco.md](01-baseline-san-francisco.md)). The plan is free to move people out of these zones entirely.
- All baseline hazards are to be treated at worst case, including those below the lock threshold (coastal flood, river flood).
- Earthquake, liquefaction and landslide give little or no warning → passive resilience (siting, foundations, structure), not evacuation.
- Where warning time exists (e.g. wildfire, coastal storm tide), document the early-warning chain and the lockdown/evacuation playbook in the repo.
