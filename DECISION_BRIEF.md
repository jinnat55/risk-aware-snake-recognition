# Decision Brief: Risk-Aware Snake Recognition
Hackathon: Global AI Builder's Challenge (Devpost, Refactor The World). Solo. Student 13+.
Official deadline: 28 Nov 2026, 6:00 PM EST = 29 Nov 05:00 AM Asia/Dhaka. Internal deadline: 28 Nov 23:00 Asia/Dhaka.

## 1. One-line pitch
A web tool that decides when an AI should refuse to identify a snake. Gemini vision proposes a species from a regional checklist; deterministic code (not the model) decides the safety outcome; first aid text is static WHO guidance; and every claim is backed by a published measurement with limits.

## 2. Positioning (what we claim, what we do NOT claim)
- Claim: "risk-aware abstention with measured trade-offs". Not "first", not "calibrated", not "safe", not "triage", not a medical device.
- Wording rule: never say "harmless" or "safe". Use "not on WHO's medically-important list for this region (NOT a safety statement)".
- Realistic user: community health educators, rural clinic staff, rangers, field teachers, and bystanders at a safe distance. Never ask anyone to approach a snake for a photo.
- First screen asks "Has someone been bitten?" -> yes shows static emergency guidance immediately; photo analysis is optional and secondary.

## 3. Verified facts (cite in README)
- WHO first aid (Box 1, WHO snakebite treatment page, https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment): move away; remove rings/tight items; reassure; immobilize completely and splint the limb; get to a health facility fast; paracetamol for pain may be given; if vomiting, recovery position on left side; monitor airway and breathing. DO NOT: tight arterial tourniquet, cutting/excision, suction, "black stones", herbal/traditional remedies, transport lying flat on back. Pressure immobilization only for neurotoxic bites without local swelling (leave this out of the simple UI; link to WHO).
- WHO classifies venomous snakes into Category 1 (highest medical importance) and Category 2 (secondary). WHO Snakebite Information and Data Platform has range maps and an antivenom database.
- WHO burden: roughly 81,000-138,000 deaths/yr, about 400,000 disabilities (WHO fact sheet).
- Scoping review of 16 snakebite apps (2025): most need internet; AI identification inconsistent. We say "we did not find an app reporting this", not "none exists".
- SnakeCLEF 2024 (CEUR-WS Vol-3740 paper-188): Track 1 best 83.6, baseline 64.3; India best 81.16, Central America 91.01, Southern Africa about 75.8. DO NOT cite "40s%". Argument: even top systems vary by region and are far from perfect for a safety use.
- Wrong-claim history: an earlier draft said SnakeCLEF was "in the 40s". It was wrong (that was a weak team). Fixed.

## 4. What is new in this hackathon (rules: work done during the event)
All code, evaluation, UI, and write-up are created 28 Nov 2026 within the event window. Separate from the user's other hackathon project (SnakeSafe). No code is shared. Disclose: Gemini API (vision), Three.js, Claude (AI-assisted development, human-reviewed). Simulated/mocked: nothing in live mode; demo mode replays recorded real model outputs and says so on screen.

## 5. Decision engine (runs in OUR code; the model only proposes)
Input: region, model JSON {image_usable, top3[{species,p}]}.
Output states (exactly one):
1. ABSTAIN -> "Cannot determine. Treat as potentially venomous. Go to a hospital now." when ANY of: request error/timeout/429; malformed JSON; image_usable=false; non-image/corrupt file; top1 = none_of_these; top1 not in the regional checklist; top1.p < 0.60; ANY top-3 candidate that is WHO medically important has p >= 0.10.
2. POTENTIALLY VENOMOUS -> top1 is WHO-listed medically important (and no abstain trigger above is the only reason).
3. NOT LISTED -> only if top1 not listed, p >= 0.60, and no listed species in top-3 with p >= 0.10. Message: "Not on WHO's medically-important list for this region. This is NOT a safety statement. Any bite is an emergency."
No state ever shows the words safe/harmless. Static first aid and the disclaimer appear in all states.
Unit tests must cover every trigger (tests are part of the human-checked development evidence).

## 6. Evaluation (shown in app + README)
- Data: 56 CC-licensed iNaturalist research-grade images via GBIF, 20 species, 3 regions (South Asia, Sub-Saharan Africa, Latin America), 2 images/species. Attribution list in repo (data/image_credits).
- Pinned model for the final table: gemini-3.8-flash (temperature 0), same images, both conditions (open question vs regional checklist), plus repeat-consistency runs. Log modelVersion from API responses.
- Preliminary run (mixed models, disclosed as flawed): checklist species top-1 37/56 (66%); open 13/56 (23%); venomous called not-listed 2/30 at raw top-1; conservative rule flagged 30/30 venomous but also 12/26 (46%) not-listed; 8 wrong checklist answers had p >= 0.8.
- Final table columns: species top-1, genus, abstention rate, venomous flagged (n/30), not-listed flagged (n/26), confident-wrong (p>=0.8), repeat agreement. Per-region rows.
- Limits box: small n, clean research-grade photos, closed 20-species set, not clinical validation, LLM probabilities are not calibrated.

## 7. Demo cases (recorded real outputs, replayable, plus live BYOK mode)
Ordinary 1: clear venomous species photo -> POTENTIALLY VENOMOUS.
Ordinary 2: clear non-listed species -> NOT LISTED banner (not safe).
Repeat: same venomous image twice -> same state and same top-1.
Demanding: off-list or ambiguous snake -> ABSTAIN.
Failure A: invalid/non-snake/blurry file -> ABSTAIN with no species.
Failure B: simulated API timeout/malformed response (a visible "simulate failure" toggle, labelled) -> ABSTAIN + retry + static guidance.

## 8. Architecture
Static site (Vite + vanilla JS + Three.js), no server, no keys in repo. GitHub Pages from /docs.
- Demo mode: bundled JSON of recorded results + image URLs (iNaturalist) so judges see real outputs.
- Live mode: user pastes their own Gemini key; kept in memory only; calls Gemini from the browser; same decision engine.
- Files: src/engine/decision.js (+tests), src/data/species.json (regional checklists + WHO flag + source note), src/data/eval_results.json, src/ui/*, src/three/snake.js, public/, README.md, LICENSE (MIT), docs/ (build).
- Species flags: use WHO Category 1/2 "medically important" and mark rear-fanged/mildly venomous as "not WHO-listed (may still be mildly venomous)" in the data note.

## 9. Design spec
- Theme: dark forest-night UI (near-black green #0b1210), scale-pattern texture, emerald (#2fbf71) for primary, amber (#ffb020) for caution, signal red (#ff3b30) reserved for ABSTAIN/emergency. High contrast, accessible, large touch targets.
- 3D hero: procedural Three.js snake (TubeGeometry along an animated spline, canvas-generated scale texture, subtle slither, eye and tongue flick), responds to pointer, pauses on prefers-reduced-motion. Also a small 3D snake that "recoils" on ABSTAIN. Original design only (no real brand/character).
- Layout: sticky header (logo, nav, "Not a medical device" chip), left sidebar (steps: Bitten? / Region / Photo / Result / Evaluation / About), main panel, footer (disclaimer, sources, license, credits, privacy note: free-tier Gemini may use prompts; photos are not stored by us).
- States must be unmistakable: ABSTAIN is the largest, reddest, first thing seen; static WHO guidance always visible, labelled "static, not AI".

## 10. Schedule (Asia/Dhaka, 28 Nov)
01:15-03:00 skeleton + design system (Opus). 03:00-10:00 Sonnet build (engine, tests, UI, 3D, data, eval view). 10:00-12:00 Opus testing and fixes. ~12:00 live link to the user for review. 12:00-17:00 Devpost fields, README, screenshots + captions, thumbnails. 17:00-21:00 demo video with motion graphics, YouTube upload. 21:00-23:00 final check and submit.
Cut list (in order): per-region eval charts -> sound/ambient -> recoil animation -> country-level checklists -> live mode (keep demo mode) .
Submission checklist: public GitHub repo with README (setup, eval, limits, AI + development disclosure), LICENSE, no keys; 2-4 min YouTube/Vimeo video (embedding on); Devpost description answering the 5 questions; team roster; each member's Participant Contact form; simulated features flagged.
