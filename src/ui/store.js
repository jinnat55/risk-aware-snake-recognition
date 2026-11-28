/**
 * App state. Plain object + subscribe. Nothing here is persisted:
 * the Gemini key lives in memory only and is gone on reload (by design).
 */
const state = {
  mode: 'demo', // 'demo' (replay recorded real outputs) | 'live' (BYOK Gemini)
  region: null, // key of species.json regions
  apiKey: '', // live mode only, never written to storage
  photo: null, // { file: File, url: string } live mode only
  decision: null, // output of decide()
  meta: null, // { model, modelVersion, latencyMs, recordedAt, replay: boolean }
  model: 'gemini-3.1-flash-lite', // live mode model id (shown in the UI)
  caseId: null, // selected demo case
  lastRun: null, // { type: 'demo'|'live' } so Retry can re-run
  simulate: { timeout: false, malformed: false, rate_limit: false }, // visible failure toggles (labelled)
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
