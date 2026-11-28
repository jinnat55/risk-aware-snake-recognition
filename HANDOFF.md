# Handoff: skeleton to Sonnet builder

Status at handoff: `npm test` passes (41 tests), `npm run build` passes (output in `docs/`). Screens render in headless Chrome without console errors. No git remote touched, no keys anywhere.

## What exists

```
index.html                  page shell: sticky header, sidebar stepper, <main id="main">, footer (disclaimer, sources, privacy, credits)
vite.config.js              base './', outDir docs, vitest config
src/main.js                 registers routes, keeps the header mode chip in sync with store.mode
src/engine/decision.js      COMPLETE. decide(), parseModelResponse(), STATES, REASONS, STATE_COPY, REASON_COPY, THRESHOLDS
src/engine/decision.test.js covers every trigger + copy rule (no "safe"/"harmless") + checklist shape
src/data/species.json       3 regions x 16 species, {scientific, common, listed, note?}; source_note
src/data/eval_results.json  [] placeholder (schema below)
src/data/demo_cases.json    [] placeholder (schema below)
src/three/snake.js          createSnake(container, {variant:'hero'|'compact', label}) -> {recoil, setPaused, dispose, ok}; also export recoil() for all instances
src/ui/styles.css           design tokens (:root) + every component class
src/ui/dom.js               html`` (auto-escaping), raw(), mount(), announce() (aria-live)
src/ui/store.js             in-memory state {mode, region, apiKey, photo, decision, meta, simulate}
src/ui/router.js            hash router, sets aria-current on stepper, focuses h1, runs screen cleanup
src/ui/fixtures.js          LAYOUT-PREVIEW inputs only (not model outputs)
src/ui/components/firstAid.js  static WHO text (FIRST_AID, WHO_URL), firstAid({urgent})
src/ui/components/outcome.js   outcomeBanner(decision), candidatesTable(decision)
src/ui/screens/*.js         bitten (hero + 3D), emergency, region, photo, result, evaluation, about
public/favicon.svg
```

Flow: `#bitten` -> yes -> `#emergency` (static) | no -> `#region` -> `#photo` -> `#result`. `#evaluation`, `#about` from sidebar. Each screen exports `render(el, {go})` and may return a cleanup function (used to dispose WebGL).

Data contract: screens put `decide()` output in `store.decision` and display info in `store.meta` (`{model, modelVersion, replay, simulated, preview}`), then `go('result')`. The result screen only reads the store. Do not compute outcomes anywhere except `decide()`.

## Design rules (keep)

- Emerald `--emerald` is for interface actions only. Never colour an outcome green.
- ABSTAIN: largest and reddest (`.outcome--abstain`, includes recoil snake slot). POTENTIALLY VENOMOUS: amber. NOT LISTED: neutral steel.
- Never use "safe" or "harmless" in any label (a test checks engine copy; check UI copy by hand).
- First aid always renders below the banner on the result screen, and is labelled "Static WHO guidance, not AI".
- Fonts are system stacks (only three/vite/vitest were allowed). Optional upgrade: `@fontsource/atkinson-hyperlegible` for body; the CSS already names it first.

## TODO for the builder (in this order)

1. **Demo mode replay** (`screens/photo.js`, analyze handler). Fill `src/data/demo_cases.json` with REAL recorded outputs only:
   ```json
   {"id":"sa-daboia-1","region":"south_asia","title":"Russell's viper, clear photo","subtitle":"Ordinary case",
    "image":{"url":"https://inaturalist-open-data...","credit":"© name, CC BY-NC","source":"iNaturalist obs 123"},
    "model":"gemini-3.8-flash","modelVersion":"<from API>","recordedAt":"2026-11-28T..Z",
    "response":"<raw model text exactly as returned>", "error":null, "fileOk":true}
   ```
   Brief section 7 cases: venomous -> POTENTIALLY VENOMOUS; not-listed -> NOT LISTED; repeat (same image twice); off-list/ambiguous -> ABSTAIN; invalid/non-snake -> ABSTAIN. Run `decide({region, checklist, response, error, fileOk})`, set `meta.replay = true`, show the photo + credit on the result screen.
2. **Gemini live client** `src/engine/gemini.js` (new): BYOK from `store.apiKey` (never persist, never log). Browser fetch to `generativelanguage.googleapis.com/v1beta/models/<model>:generateContent?key=` (or `x-goog-api-key` header), inline base64 image, `temperature: 0`, `responseMimeType: 'application/json'` + response schema `{image_usable:boolean, top3:[{species,p}]}`, prompt lists the region checklist names + `none_of_these`. `AbortController` timeout (~20 s) -> `{type:'timeout'}`; 429 -> `{type:'rate_limit'}`; other -> `{type:'http',status}` / `{type:'network'}`. Return `{text, modelVersion}`; pass `text` raw into `decide()` (it handles fences/malformed). Validate the file first (`createImageBitmap` try/catch, type, size cap) -> `fileOk`.
3. **Result screen**: show the photo thumbnail and its credit; "Retry" re-runs the last request; loading state while Gemini runs (button busy + live region "Analyzing photo"). Remove or keep-but-label the layout preview buttons.
4. **Evaluation view** reading `eval_results.json`. Row schema expected by `screens/evaluation.js`:
   `{region, condition:'checklist'|'open', model, modelVersion, n, species_top1, genus_top1, abstain_rate, venomous_flagged:"30/30", not_listed_flagged:"12/26", confident_wrong, repeat_agreement}` (fractions as 0..1 numbers or "a/b" strings). Add overall row, model/version/date caption. Optional per-region chart is first on the cut list.
5. **Failure toggles**: already wired for timeout/malformed through `decide()`. Add "invalid file" path (Failure A) for live upload. Keep the "Simulated failure" notice on the result.
6. **Accessibility pass**: keyboard through whole flow, screen reader check of the banner (`role="alert"`), contrast of `--text-faint` uses, 44px targets on mobile, reduced motion (snake renders a still pose; CSS animations off). Check 390 px and 1366 px.
7. Snake polish (optional, time-boxed): richer pose (partial coil near tail), less saturated green under the emerald rim light, check recoil reads clearly in the small ABSTAIN slot.
8. README: live link, video, screenshot, final table, image credits file `data/image_credits`.

## Things I was unsure about

- **Brief rule "ANY listed top-3 candidate with p >= 0.10 -> ABSTAIN"**: applied literally, POTENTIALLY VENOMOUS could never happen (top-1 itself is a listed candidate). Implemented as: applies to the *alternatives* when top-1 is NOT listed (it blocks NOT LISTED). Listed top-1 with p >= 0.60 -> POTENTIALLY VENOMOUS regardless of other candidates. Documented in decision.js; please confirm with the user.
- A listed top-1 with p < 0.60 gives ABSTAIN (per brief), not POTENTIALLY VENOMOUS. Both tell the user to treat it as venomous.
- **Evaluation counts don't add up**: brief says 56 images, 20 species, 2 images/species (that is 40), and 30 venomous + 26 not-listed = 56 (28 species at 2 each). I removed "2 photos per species" from the UI limits text and left a TODO; confirm the real species count before publishing.
- The species.json has 48 species (the 20 test species plus extras), but I did not know which are the 20 test species; add an `in_eval: true` field if the eval view needs it.
- WHO Category (1 vs 2) is not stored; I did not want to guess per species. `listed` = medically important (either category).
- Mildly venomous notes: Ahaetulla nasuta, Psammophis sibilans, Leptophis ahaetulla, Oxyrhopus petolarius, Imantodes cenchoa marked rear-fanged. Worth a quick fact-check.
- Bundle is ~600 kB (three.js). Fine for Pages; could lazy-load the 3D module if first paint matters.


---

# Build status (Sonnet build pass)

Done: gemini client (`src/engine/gemini.js`), replay (`src/engine/replay.js`), live + demo + failure A/B + retry (`src/ui/analyze.js`, photo/result screens), benchmark (`src/eval/*`, `#benchmark` screen), evaluation screen, species.json `in_eval`.
Evaluation set: 30 species (10 per region, 5 WHO-listed + 5 not), up to 2 photos each (56 in the first run). Non-eval species are checklist distractors. WHO Category 1/2 is not stored.
ABSTAIN interpretation (listed-alternative p >= 0.10 applies to non-top candidates when top-1 is not listed) is confirmed by the user.

## demo_cases.json format (array)

```json
[{
  "id": "sa-naja-naja-1-ordinary1",
  "title": "Naja naja, clear photo",
  "kind": "ordinary1",            // ordinary1 | ordinary2 | repeat | demanding
  "region": "south_asia",         // south_asia | sub_saharan_africa | latin_america
  "image_url": "https://inaturalist-open-data.s3.amazonaws.com/photos/123/medium.jpg",
  "credit": "© observer, CC BY-NC 4.0, via iNaturalist (GBIF 123)",
  "species_truth": "Naja naja",
  "listed_truth": true,
  "recorded": { "parsed": {"image_usable": true, "top3": [{"species": "Naja naja", "p": 0.9}]},
                "modelVersion": "<API modelVersion>", "recordedAt": "2026-11-28T10:00:00Z" }
}]
```
For `kind: "repeat"`, `recorded` is an array of exactly 2 such objects. A record may carry `text` (raw malformed text) or `error` ({type}) instead of `parsed`. The benchmark screen's "Download demo_cases draft" button writes this format (4 cases per region where the data allows).

## eval_results.json format (object)

```json
{ "schema": 1, "complete": true, "generatedAt": "ISO", "startedAt": "ISO",
  "model": {"id": "gemini-3.8-flash", "versions": ["<modelVersion>"], "temperature": 0, "maxImagePx": 768},
  "prompts": {"open": "...", "checklist": "..."},
  "data": {"source": "...", "datasetKey": "...", "countries": {}, "selection": "...", "throttleMs": 4000, "species_without_images": []},
  "counts": {"images": 56, "species": 30, "calls": 118, "calls_with_error": 0},
  "metrics": {"overall": {...}, "south_asia": {...}, "sub_saharan_africa": {...}, "latin_america": {...}},
  "images": [{ "id": "naja-naja-1", "region": "...", "species": "Naja naja", "genus": "Naja", "listed": true, "repeat": false,
               "gbifKey": 1, "taxonKey": 2, "observer": "...", "rightsHolder": "...", "license": "CC BY 4.0", "licenseUrl": "...",
               "inatObsId": "...", "sourceUrl": "...", "occurrenceUrl": "https://www.gbif.org/occurrence/1", "url": ".../medium.jpg",
               "runs": { "open": RUN, "checklist": RUN, "repeat": RUN|null } }] }
RUN = {"parsed": object|null, "text": string|null (malformed only), "error": null|{"type","status"}, "modelVersion": "...", "timestamp": "ISO", "attempts": 1}
```
`metrics` groups hold {k,n} pairs: species_top1.{open,checklist}, genus_top1.{open,checklist}, venomous_flagged, not_listed_flagged, abstain, confident_wrong.{checklist,open}, repeat_agreement, raw_top1_venomous_called_not_listed, plus checklist_states counts. The Evaluation screen recomputes metrics from `images` with the same pure functions (`src/eval/metrics.js`), so `images` is the source of truth. Replace `src/data/eval_results.json` with the downloaded file.

---

# Review pass (Opus tester), 28 Nov

Changed (all tested, see `npm test`):
- Failure A works without a key (file is validated before the key check). Failure B on a recorded demo case now abstains, and Retry turns the switch off and replays that case (before, Retry in demo mode only sent you back to the photo screen).
- Result screen: the outcome banner is the first thing on the page; replay / simulated / refused-file notices sit directly under it.
- Benchmark runner: network, timeout, rate-limit and photo-download failures are marked `failed` (retryable with "Retry failed calls") and left out of the metrics (`metrics.*.excluded`), instead of being counted as model errors. Photo download falls back from `fetch` to `<img crossorigin>` + canvas. After the client's own 429 retries the runner waits 30 s and 60 s, then pauses itself with a notice (the call stays pending). GBIF unreachable -> pauses, Resume retries discovery. Resume pressed during the last in-flight call no longer gets lost.
- GBIF synonyms: occurrences are searched under the accepted taxon; each image records `acceptedName` and `names` (checklist name, accepted name, GBIF synonyms). Checklist condition compares with the checklist name; open condition accepts any of `names` (binomial, case-insensitive).
- Resume after reload: progress autosaves to localStorage key `rasr.benchmark.v1` (no key, no photo bytes; tested). "Clear saved progress" removes it.
- 3D: Three.js is a lazy chunk loaded at idle (first-load JS ~76 kB instead of ~630 kB). Phones / low-power devices: pixel ratio <= 1.5, no MSAA, fewer segments, half-size texture, no clearcoat/sheen, 30 fps cap.
- Mobile: hero shorter on phones so both bitten answers fit in a 640 px tall screen; metrics show as one card per region under 700 px; charts readable at 390 px; brand link 44 px.
- Copy: removed "refused safely"; `src/ui/copy.test.js` scans all UI files, index.html and species.json for safe/harmless and checks the first aid against WHO Box 1.

Format additions: `eval_results.json` `counts.calls_failed`, `counts.calls_pending`, `data.names`, `data.gbif_names`; image `acceptedName`, `names`; `metrics.<group>.excluded {open, checklist, repeat}`; `complete` is true only when every call is `done`. Runner call status: `pending | done | failed`.

---

# Visual redesign (28 Nov)

- Theme: rainforest at golden hour. Tokens in `src/ui/styles.css` `:root`. Leaf green `--emerald` (#8fe0a2) is still for actions only; gold `--gold` is decorative light and focus, never a signal. ABSTAIN signal red, POTENTIALLY VENOMOUS amber, NOT LISTED grey-steel: unchanged in meaning.
- Type: system serif stack (Iowan Old Style / Palatino / Georgia) for headings, system sans for body and for outcome labels.
- `src/three/snake.js` is now a procedural forest scene (backdrop shader, layered foliage, mist, light shafts, pollen/fireflies/glints, drifting leaves) with a small calm vine snake on a branch. Same exports (`createSnake`, `recoil`, `isLowPower`). `recoil()` plays a calm retreat: the head lowers and the snake slides behind a leaf. No tongue, closed mouth. Framing reads `--scene-fx` / `--scene-fy` from the container's CSS.
- `src/ui/assets/forest.svg` is the poster shown before Three.js loads and the full non-WebGL fallback (`.scene-stage`).
- Reduced motion: one composed still frame (the ABSTAIN window shows the snake already behind the leaf).
