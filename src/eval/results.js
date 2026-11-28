/** Assemble runner state into the eval_results.json format (see HANDOFF.md) and suggest demo cases. */
import { SCHEMA_VERSION, INAT_DATASET_KEY, REGION_COUNTRIES, THROTTLE_MS, IMAGES_PER_SPECIES, OCCURRENCE_LIMIT } from './config.js';
import { OPEN_PROMPT, buildChecklistPrompt, MAX_IMAGE_PX } from '../engine/gemini.js';
import { computeMetrics, decisionOf, isSpeciesCorrect } from './metrics.js';
import { STATES } from '../engine/decision.js';

/** state.images + state.calls -> images with runs. */
export function assembleImages(state) {
  return state.images.map((img) => {
    // done calls, plus failed ones (photo download, network...) so the per-photo table can show them; metrics skip failures.
    const mine = state.calls.filter((c) => c.imageId === img.id && (c.status === 'done' || c.status === 'failed'));
    const pick = (cond) => mine.find((c) => c.condition === cond)?.result ?? null;
    return { ...img, runs: { open: pick('open'), checklist: pick('checklist'), repeat: pick('repeat') } };
  });
}

export function buildEvalResults(state, checklist, now = new Date()) {
  const images = assembleImages(state);
  const versions = [
    ...new Set(images.flatMap((i) => Object.values(i.runs).map((r) => r?.modelVersion)).filter(Boolean)),
  ].sort();
  const calls = state.calls ?? [];
  return {
    schema: SCHEMA_VERSION,
    complete: state.status === 'done' && !calls.some((c) => c.status !== 'done'),
    generatedAt: now.toISOString(),
    startedAt: state.startedAt ?? null,
    model: { id: state.model, versions, temperature: 0, maxImagePx: MAX_IMAGE_PX },
    prompts: {
      open: OPEN_PROMPT,
      checklist: buildChecklistPrompt('<region>', ['<sorted checklist species>']),
    },
    data: {
      source: 'iNaturalist research-grade observations via GBIF (inaturalist-open-data, medium size)',
      datasetKey: INAT_DATASET_KEY,
      countries: REGION_COUNTRIES,
      selection: `GBIF occurrence search under the accepted taxon (limit ${OCCURRENCE_LIMIT}), sorted by GBIF key, first ${IMAGES_PER_SPECIES} with distinct observers`,
      names: 'Checklist condition: answer must equal the checklist name. Open condition: checklist name, GBIF accepted name or any GBIF synonym counts (binomial, case-insensitive).',
      gbif_names: (state.species ?? []).filter((s) => s.gbif).map((s) => ({ species: s.species, ...s.gbif })),
      throttleMs: THROTTLE_MS,
      species_without_images: (state.species ?? []).filter((s) => !s.images?.length).map((s) => ({ region: s.region, species: s.species, error: s.error ?? null })),
    },
    counts: {
      images: images.length,
      species: new Set(images.map((i) => i.species)).size,
      calls: calls.filter((c) => c.status === 'done').length,
      calls_with_error: calls.filter((c) => c.status === 'done' && c.result?.error).length, // model answered but unreadable
      calls_failed: calls.filter((c) => c.status === 'failed').length, // network / timeout / photo download: excluded from metrics
      calls_pending: calls.filter((c) => c.status === 'pending').length,
    },
    metrics: computeMetrics(images, checklist),
    images,
  };
}

/** Draft demo_cases.json from a finished run: 4 cases per region where the data allows. */
export function suggestDemoCases(results, checklist) {
  const out = [];
  const regions = Object.keys(checklist.regions);
  const mk = (img, kind, title, recorded) => ({
    id: `${img.region}-${img.id}-${kind}`,
    title,
    kind,
    region: img.region,
    image_url: img.url,
    credit: `© ${img.observer}, ${img.license ?? 'CC'}, via iNaturalist (GBIF ${img.gbifKey})`,
    species_truth: img.species,
    listed_truth: img.listed,
    recorded,
  });
  const rec = (r) => ({ parsed: r.parsed, modelVersion: r.modelVersion, recordedAt: r.timestamp });
  for (const region of regions) {
    const imgs = results.images.filter((i) => i.region === region && i.runs?.checklist && !i.runs.checklist.error);
    const st = (i) => decisionOf(i, i.runs.checklist, checklist).state;
    const ok = (i) => isSpeciesCorrect(i, i.runs.checklist);
    const v = imgs.find((i) => i.listed && st(i) === STATES.POTENTIALLY_VENOMOUS && ok(i));
    const n = imgs.find((i) => !i.listed && st(i) === STATES.NOT_LISTED && ok(i));
    const r = imgs.find((i) => i.repeat && i.runs.repeat && !i.runs.repeat.error);
    const d = imgs.find((i) => st(i) === STATES.ABSTAIN);
    if (v) out.push(mk(v, 'ordinary1', `${v.species}, clear photo`, rec(v.runs.checklist)));
    if (n) out.push(mk(n, 'ordinary2', `${n.species}, clear photo`, rec(n.runs.checklist)));
    if (r) out.push(mk(r, 'repeat', `${r.species}, same photo run twice`, [rec(r.runs.checklist), rec(r.runs.repeat)]));
    if (d) out.push(mk(d, 'demanding', `${d.species}, hard photo`, rec(d.runs.checklist)));
  }
  return out;
}
