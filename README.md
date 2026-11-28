# Risk-Aware Snake Recognition

A web tool that decides when an AI should refuse to identify a snake.

<!-- TODO(sonnet): live link, demo video link, one screenshot -->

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

## How to run

```bash
npm install
npm run dev     # local dev server
npm test        # decision engine unit tests (every rule)
npm run build   # static build into docs/ (GitHub Pages: main branch, /docs)
```

Demo mode needs no key and replays recorded real Gemini outputs. Live mode asks for your own Gemini API key; it stays in browser memory only and is never stored or sent anywhere except Google's API.

## Evaluation

<!-- TODO(sonnet): final table from src/data/eval_results.json (model gemini-3.8-flash, temperature 0, modelVersion from API, date). -->

- Data: CC-licensed iNaturalist research-grade photos via GBIF, 3 regions. Credits in `data/image_credits`.
- Conditions: open question vs regional checklist, plus repeat-consistency runs.
- Preliminary run (mixed models, disclosed as flawed): checklist top-1 37/56 (66%), open 13/56 (23%); raw top-1 called 2/30 venomous snakes "not listed"; the cautious rules flagged 30/30 venomous but also 12/26 (46%) not-listed; 8 wrong checklist answers had p ≥ 0.8.
- Context: SnakeCLEF 2024 (CEUR-WS Vol-3740, paper 188): Track 1 best 83.6 vs baseline 64.3; by region India 81.16, Central America 91.01, Southern Africa about 75.8.

## Limits

Small n; clean research-grade photos; closed species set; not clinical validation; LLM confidence numbers are not calibrated probabilities. A "not listed" result never means a bite is unimportant.

## AI disclosure

- Product: Google Gemini API (vision) proposes species in live mode. Demo mode replays recorded real outputs and says so on screen. Failure switches simulate errors and are labelled.
- Nothing else is simulated.

## Development disclosure

All code, evaluation, UI and write-up were created on 28 Nov 2026 during the event. Built with AI assistance (Claude) and reviewed by a human. Unit tests for every decision rule are in `src/engine/decision.test.js`. This project shares no code with the author's other projects.

## Credits

- WHO first aid: https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment
- WHO fact sheet (burden: about 81,000 to 138,000 deaths and 400,000 disabilities per year): https://www.who.int/news-room/fact-sheets/detail/snakebite-envenoming
- WHO Snakebite Information and Data Platform: https://snbdatainfo.who.int/
- Photos: iNaturalist observers via GBIF (see `data/image_credits`).
- Three.js (MIT), Vite (MIT).

License: MIT (see `LICENSE`).
