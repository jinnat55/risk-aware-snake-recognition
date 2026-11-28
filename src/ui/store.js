/**
 * App state. Plain object + subscribe. Nothing here is persisted:
 * the Gemini key lives in memory only and is gone on reload (by design).
 */
const state = {
  mode: 'demo', // 'demo' (replay recorded real outputs) | 'live' (BYOK Gemini)
  region: null, // key of species.json regions
  apiKey: '', // live mode only, never written to storage
  photo: null, // { file?: File, url: string, source: 'upload' | 'demo', caseId?: string }
  decision: null, // output of decide()
  meta: null, // { model, modelVersion, latencyMs, recordedAt, replay: boolean }
  simulate: { timeout: false, malformed: false }, // visible failure toggles (labelled)
};

const subs = new Set();

export const store = {
  get: () => state,
  set(patch) {
    Object.assign(state, patch);
    subs.forEach((fn) => fn(state));
  },
  subscribe(fn) {
    subs.add(fn);
    return () => subs.delete(fn);
  },
};
