# Organizer clarifications – #challenge-pangea-ai

Source: TUM.ai SF Hackathon Discord, channel `#challenge-pangea-ai`, 6 Dec 2026, 00:03–00:42.
Answers by Marek Miltner (organizer) and brittanyperera (PangeAI).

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
- Baseline San Francisco satisfies the lock via `check_city` (see [01-baseline-san-francisco.md](01-baseline-san-francisco.md)); the plan is free to move people out of hazard zones.
- Earthquake (no warning, seconds at best) → design for passive structural resilience, not evacuation.
- Where warning exists (e.g. storm surge, wildfire smoke, heat), document the early-warning chain and the lockdown/evacuation playbook in the repo.
