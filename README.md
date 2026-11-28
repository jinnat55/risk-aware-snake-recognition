# Risk-Aware Snake Recognition

A web tool that decides when an AI should refuse to identify a snake.

**Live demo:** https://jinnat55.github.io/risk-aware-snake-recognition/ · **Demo video:** https://youtu.be/-EwmyIKC65Q

## What it is

Gemini vision proposes up to three species from a regional checklist (South Asia, Sub-Saharan Africa, Latin America). Deterministic code in `src/engine/decision.js`, not the model, turns that proposal into exactly one outcome. First aid on every screen is static WHO guidance, never AI output. The first screen asks "Has someone been bitten?" and a "yes" goes straight to that guidance.

- It **is** a research demo of a decision layer: a vision model proposes, deterministic code decides, and it refuses when unsure.
- It **is not** a medical device, a diagnosis, or triage. It cannot tell you a snake is harmless, and no screen ever says so. Any bite is an emergency.

## Decision rules

| Outcome | When |
| --- | --- |
| **Cannot determine** (ABSTAIN) | Request error, timeout or HTTP 429; unreadable AI answer; non-image or corrupt file; photo marked unusable; top answer `none_of_these`; top answer not on the regional checklist; top score below 0.60; or the top answer is not WHO-listed but another top-3 candidate that is WHO-listed has p >= 0.10. Message: treat as potentially venomous, go to a hospital now. |
| **Potentially venomous** | Top answer is on WHO's medically important list for the region, score >= 0.60, no rule above fired. |
| **Not on the WHO list for this region** | Top answer not listed, score >= 0.60, no listed candidate at p >= 0.10. The message always says: "This is NOT a safety statement. Any bite is an emergency." |

The rules live in `src/engine/decision.js`, with a test for every trigger in `src/engine/decision.test.js`. `src/ui/copy.test.js` checks that no user-facing text says "safe" or "harmless" and that the static first aid matches WHO Box 1.

## Safety disclaimer

This is a research demo. It is **not a medical device**, not a diagnosis and not triage. Never delay care because of anything this tool shows: any snakebite is a medical emergency, go to the nearest health facility. Never approach a snake to photograph it.

## How to run

```bash
npm install
npm run dev     # local dev server
npm test        # unit tests: every decision rule, copy and first-aid checks, Gemini client, replay, benchmark
npm run build   # static build into docs/ (GitHub Pages: main branch, /docs)
```

- **Demo mode** needs no key and replays real Gemini outputs recorded earlier. The result screen says "Recorded real model output (replay), not live".
- **Live mode** asks for your own Gemini API key (default model `gemini-3.1-flash-lite`, shown on the result). The key stays in browser memory only: it is never stored or logged, never put in the URL, and goes only to Google's API in a request header. Photos are resized to 768 px in the browser first. Free-tier Gemini may use prompts to improve Google products. There is no server and we store no photos or results.
- **Failure tests**: a non-image or corrupt file is refused with "Cannot determine" (no key needed). Labelled "Simulate failure" switches fake a timeout, HTTP 429 or an unreadable answer; Retry turns the switch off and runs the same request for real.
- **Run benchmark** (`#benchmark`) reproduces the evaluation in your browser with your own key (about 120 calls, at least 4 s apart). It can be paused, resumes after a reload (progress, never the key, is kept in the browser's local storage; "Clear saved progress" removes it), and downloads its state and `eval_results.json`.

## Evaluation

Data: iNaturalist research-grade photos (CC-licensed) via GBIF, 30 candidate species, 10 per region (South Asia, Sub-Saharan Africa, Latin America), 5 on WHO's medically important list and 5 not, up to 2 photos per species; 2 candidates (Xenochrophis piscator, Lampropeltis triangulum) had no usable photo, so the final set is 28 species and 56 photos. The other checklist species are distractors. Conditions: open question vs regional checklist, plus repeat runs on 6 photos. Model `gemini-3.1-flash-lite`, temperature 0, photos at 768 px. Full format and code: `src/eval/`, results in `src/data/eval_results.json`.

Scoring notes: in the checklist condition the answer must equal the checklist name. In the open condition the checklist name, the GBIF accepted name or any GBIF synonym counts (GBIF may treat a checklist name such as *Xenochrophis piscator* as a synonym). Calls that fail for network, timeout, rate-limit or photo-download reasons are left out of the numbers and reported, not counted as model errors; an unreadable model answer is counted (as wrong and as "Cannot determine").

**Results** (run 2026-11-28, `gemini-3.1-flash-lite`, temperature 0, 56 photos, 28 species, 118 model calls, none excluded):

| Region | Photos | Checklist top-1 species | Open-question top-1 species | Venomous photos flagged* | Not-listed photos flagged* |
| --- | --- | --- | --- | --- | --- |
| South Asia | 18 | 10/18 | 7/18 | 10/10 | 0/8 |
| Sub-Saharan Africa | 20 | 10/20 | 2/20 | 9/10 | 2/10 |
| Latin America | 18 | 9/18 | 2/18 | 10/10 | 2/8 |
| **Overall** | **56** | **29/56 (52%)** | **11/56 (20%)** | **29/30** | **4/26** |

*"Flagged" = the rules answered ABSTAIN or POTENTIALLY VENOMOUS. Raw top-1 alone called 4 of 30 venomous photos "not listed"; with the rules, 1 of 30 ended as NOT LISTED. The cost: 10 of 56 photos got ABSTAIN, and 4 of 26 not-listed photos were flagged. 12 of 56 checklist answers were wrong with a confidence of 0.8 or higher, which is why the rules never trust a single number. The 6 repeat runs agreed 6/6. Do not read these as accuracy for field photos: small n, clean photos, one model.


- An earlier preliminary run mixed two models and is not reported here.
- Context: SnakeCLEF 2024 (CEUR-WS Vol-3740, paper 188): Track 1 best 83.6 vs baseline 64.3; by region India 81.16, Central America 91.01, Southern Africa about 75.8. Even the best systems vary by region and are far from perfect for a safety use.

## Limits

Small n; clean research-grade photos; a closed species set (28 test species inside 48 checklist species); ground truth is community identification, not a laboratory check; not clinical validation; LLM confidence numbers are not calibrated probabilities; one model and one run per condition. A "not listed" result never means a bite is unimportant. Mildly venomous (rear-fanged) species are "not WHO-listed", which does not mean harmless. WHO Category 1 vs 2 is not stored per species.

## AI disclosure

- Product: Google Gemini vision (via the Gemini API) proposes species in live mode and in the recorded demo cases. Our deterministic code decides the outcome.
- Development: Claude was used to write code, with human review of the safety logic and tests.
- Simulated: only the labelled "Simulate failure" switches. Demo mode replays recorded real outputs and says so on screen.

## Development disclosure

All code, evaluation, UI and write-up were created on 28 Nov 2026, within the hackathon period. Built with Three.js, Vite and Vitest. Separate from the author's other projects; no code is shared.

## Credits

- Photos: iNaturalist observers via GBIF, each credited in the app (Evaluation screen, "Photo credits") and in `eval_results.json` (observer, license, GBIF key).
- WHO first aid (Box 1): https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment
- WHO fact sheet (about 81,000 to 138,000 deaths and 400,000 disabilities per year): https://www.who.int/news-room/fact-sheets/detail/snakebite-envenoming
- WHO Snakebite Information and Data Platform: https://snbdatainfo.who.int/
- SnakeCLEF 2024 overview, CEUR-WS Vol-3740 (paper 188).
- Three.js (MIT), Vite (MIT), Vitest (MIT).

License: MIT (see `LICENSE`).
