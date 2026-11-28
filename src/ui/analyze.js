/**
 * Runs one analysis (demo replay or live Gemini call or labelled simulated
 * failure) and puts the decide() output into the store. Outcomes are computed
 * ONLY by decide().
 */
import { store } from './store.js';
import checklist from '../data/species.json';
import demoCases from '../data/demo_cases.json';
import { decide } from '../engine/decision.js';
import { replayCase } from '../engine/replay.js';
import { buildChecklistPrompt, callGemini, downscaleToJpeg, toDecideInput, validateImageFile } from '../engine/gemini.js';

export const activeSimulation = (sim) => (sim.timeout ? 'timeout' : sim.rate_limit ? 'rate limit (429)' : sim.malformed ? 'malformed answer' : null);

/** Labelled Failure B: what decide() returns when the API times out, refuses (429) or answers garbage. */
function simulatedDecision(region, sim) {
  if (sim.timeout) return decide({ region, checklist, error: { type: 'timeout' } });
  if (sim.rate_limit) return decide({ region, checklist, error: { type: 'rate_limit', status: 429 } });
  return decide({ region, checklist, response: 'Sorry, I think this might be a cobra?' });
}

export async function runAnalysis() {
  const s = store.get();
  const run = s.lastRun;
  const region = s.region;
  if (!run || !region) throw new Error('Nothing to run');
  const sim = activeSimulation(s.simulate);

  if (run.type === 'demo') {
    const c = demoCases.find((x) => x.id === run.caseId);
    if (!c) throw new Error('Unknown demo case');
    const caseInfo = { title: c.title, kind: c.kind, species_truth: c.species_truth, listed_truth: c.listed_truth };
    const photo = { url: c.image_url, credit: c.credit };
    if (sim) {
      // Failure B on a recorded case: the recorded answer is NOT used. Retry turns the switch off and replays it.
      store.set({ region: c.region, decision: simulatedDecision(c.region, s.simulate), meta: { replay: false, simulated: sim, model: 'gemini-3.1-flash-lite', photo, caseInfo } });
      return;
    }
    const { runs, agree } = replayCase(c, checklist);
    store.set({
      region: c.region,
      decision: runs[0].decision,
      meta: {
        replay: true,
        model: 'gemini-3.1-flash-lite',
        modelVersion: runs[0].modelVersion,
        recordedAt: runs[0].recordedAt,
        runs,
        agree,
        photo,
        caseInfo,
      },
    });
    return;
  }

  // live (or simulated failure)
  const photo = s.photo;
  const photoMeta = photo ? { url: photo.url, credit: 'Your photo (not stored by us)' } : null;
  const finish = (decision, extra = {}) =>
    store.set({ decision, meta: { replay: false, model: s.model, photo: photoMeta, ...extra } });

  // Failure A: invalid / non-image / corrupt file -> ABSTAIN, no species. Works without a key.
  if (photo?.file) {
    const v = await validateImageFile(photo.file);
    if (!v.ok) {
      finish(decide({ region, checklist, fileOk: false }), { invalidReason: v.reason, photo: null });
      return;
    }
  }
  // Failure B: labelled simulation replaces the API call.
  if (sim) {
    finish(simulatedDecision(region, s.simulate), { simulated: sim });
    return;
  }
  if (!photo?.file) throw new Error('Choose a photo first.');
  if (!s.apiKey) throw new Error('Enter your Gemini API key first.');

  const regionData = checklist.regions[region];
  const prompt = buildChecklistPrompt(regionData.label, regionData.species.map((x) => x.scientific));
  const t0 = performance.now();
  let call;
  try {
    const img = await downscaleToJpeg(photo.file);
    call = await callGemini({ apiKey: s.apiKey, model: s.model, prompt, imageBase64: img.base64, mime: img.mime });
  } catch {
    call = { error: { type: 'network' }, modelVersion: null };
  }
  const input = toDecideInput(call);
  finish(decide({ region, checklist, ...input }), {
    modelVersion: call.modelVersion,
    latencyMs: Math.round(performance.now() - t0),
    errorType: call.error?.type ?? null,
  });
}
