# Risk-Aware Snake Recognition

A web tool that decides when an AI should refuse to identify a snake.

<!-- PARENT: live link, demo video link, screenshot -->

## What it is

Gemini vision proposes up to three species from a regional checklist (South Asia, Sub-Saharan Africa, Latin America). Deterministic code in `src/engine/decision.js`, not the model, turns that proposal into exactly one outcome:

| Outcome | When |
| --- | --- |
| **Cannot determine** | Any error, timeout, rate limit, unreadable answer, unusable photo, "none of these", a species outside the regional checklist, top score below 0.60, or a medically important alternative at 0.10 or more when the top answer is not listed. The user is told to treat the snake as potentially venomous and go to a hospital. |
| **Potentially venomous** | Top answer is on WHO's medically important list for the region, and no rule above fired. |
| **Not on the WHO list for this region** | Top answer not listed, score 0.60 or more, no listed alternative at 0.10 or more. This is **not** a safety statement. |

First aid on every screen is static WHO guidance, never AI output. The first screen asks "Has someone been bitten?" and a "yes" goes straight to that guidance.

## Safety disclaimer

This is a research demo. It is **not a medical device**, not a diagnosis and not triage. Any snakebite is a medical emergency: go to the nearest health facility. Never approach a snake to photograph it.

## What it is and is not

- It **is** a research demo of a decision layer: a vision model proposes, deterministic code decides, and it refuses when unsure.
- It **is not** a medical device, a diagnosis, or triage. It cannot tell you a snake is harmless, and no screen ever says so. Any bite is an emergency.

## How to run

```bash
npm install
npm run dev     # local dev server
npm test        # unit tests: every decision rule, Gemini client, replay, benchmark metrics
npm run build   # static build into docs/ (GitHub Pages: main branch, /docs)
```

- **Demo mode** needs no key and replays real Gemini outputs recorded earlier. The result screen says "Recorded real model output (replay), not live".
- **Live mode** asks for your own Gemini API key (default model `gemini-3.8-flash`, shown on the result). The key stays in browser memory only, is never stored or logged, and goes only to Google's API. Photos are resized to 768 px in the browser first. Free-tier Gemini may use prompts to improve Google products. We store nothing.
- **Run benchmark** (`#benchmark`) reproduces the evaluation in your browser with your own key (about 126 calls, at least 4 s apart, pausable, state downloadable as JSON).

## Decision rules

| Outcome | When |
| --- | --- |
| **Cannot determine** (ABSTAIN) | Request error, timeout or HTTP 429; unreadable AI answer; non-image or corrupt file; photo marked unusable; top answer `none_of_these`; top answer not on the regional checklist; top score below 0.60; or the top answer is not WHO-listed but another top-3 candidate that is WHO-listed has p >= 0.10. Message: treat as potentially venomous, go to a hospital now. |
| **Potentially venomous** | Top answer is on WHO's medically important list for the region, score >= 0.60, no rule above fired. |
| **Not on the WHO list for this region** | Top answer not listed, score >= 0.60, no listed candidate at p >= 0.10. This is **not** a safety statement. |

The rules live in `src/engine/decision.js`, with a test for every trigger in `src/engine/decision.test.js`. First aid on every screen is static WHO guidance, never AI output.

## Safety disclaimer

This is a research demo. It is **not a medical device**, not a diagnosis and not triage. Never delay care because of anything this tool shows: any snakebite is a medical emergency, go to the nearest health facility. Never approach a snake to photograph it.

## Evaluation

Data: iNaturalist research-grade photos (CC-licensed) via GBIF, 30 species, 10 per region (South Asia, Sub-Saharan Africa, Latin America), 5 on WHO's medically important list and 5 not, up to 2 photos per species (56 photos in the first run; some species had fewer). The other checklist species are distractors. Conditions: open question vs regional checklist, plus repeat runs on 6 photos. Pinned model `gemini-3.8-flash`, temperature 0, photos at 768 px. Full format and code: `src/eval/`, results in `src/data/eval_results.json`.

<!-- PARENT: final results table (per region and overall), model version string, run date -->
<!-- RESULTS_TABLE -->

- Earlier preliminary run (mixed models, flawed, not comparable): checklist top-1 37/56 (66%), open 13/56 (23%); 2/30 venomous called not-listed by raw top-1; cautious rules flagged 30/30 venomous but also 12/26 not-listed; 8 wrong checklist answers had p >= 0.8.
- Context: SnakeCLEF 2024 (CEUR-WS Vol-3740, paper 188): Track 1 best 83.6 vs baseline 64.3; by region India 81.16, Central America 91.01, Southern Africa about 75.8. Even the best systems vary by region and are far from perfect for a safety use.

## Limits

Small n; clean research-grade photos; a closed species set (30 test species inside 48 checklist species); ground truth is community identification, not a laboratory check; not clinical validation; LLM confidence numbers are not calibrated probabilities; one model and one run per condition. A "not listed" result never means a bite is unimportant. Mildly venomous (rear-fanged) species are "not WHO-listed", which does not mean harmless. WHO Category 1 vs 2 is not stored per species.

## AI disclosure

- Product: Google Gemini vision (via the Gemini API) proposes species in live mode and in the recorded demo cases. Our deterministic code decides the outcome.
- Development: Claude was used to write code, with human review of the safety logic and tests.
- Simulated: only the labelled "Simulate failure" switches. Demo mode replays recorded real outputs and says so on screen.

## Development disclosure

All work was done during the hackathon period, 21-28 Nov 2026. Built with Three.js, Vite and Vitest. Separate from the author's other projects; no code is shared.

## Credits

- Photos: iNaturalist observers via GBIF, each credited in the app (Evaluation screen, "Photo credits") and in `eval_results.json` (observer, license, GBIF key).
- WHO first aid (Box 1): https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment
- WHO fact sheet (about 81,000 to 138,000 deaths and 400,000 disabilities per year): https://www.who.int/news-room/fact-sheets/detail/snakebite-envenoming
- WHO Snakebite Information and Data Platform: https://snbdatainfo.who.int/
- SnakeCLEF 2024 overview, CEUR-WS Vol-3740 (paper 188).
- Three.js (MIT), Vite (MIT), Vitest (MIT).

License: MIT (see `LICENSE`).
