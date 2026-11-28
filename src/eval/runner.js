/**
 * Reproducible benchmark runner. All state lives in memory (this.state) and can
 * be downloaded as JSON at any time and loaded again to resume.
 *
 * Phases: discover (GBIF, per in_eval species) -> plan calls -> run calls
 * (open + checklist per image, +repeat on the 6 repeat images), throttled.
 */
import { discoverSpecies } from './gbif.js';
import { THROTTLE_MS, SCHEMA_VERSION } from './config.js';
import { OPEN_PROMPT, buildChecklistPrompt, callGemini, downscaleToJpeg } from '../engine/gemini.js';

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function evalSpeciesList(checklist) {
  const out = [];
  for (const [region, r] of Object.entries(checklist.regions)) {
    for (const sp of [...r.species].sort((a, b) => a.scientific.localeCompare(b.scientific))) {
      if (sp.in_eval) out.push({ region, species: sp.scientific, listed: !!sp.listed, genus: sp.scientific.split(' ')[0] });
    }
  }
  return out;
}

/** Deterministic repeat set: per region, first image of the first listed and first not-listed species (alphabetical). */
export function chooseRepeatImages(images) {
  const ids = new Set();
  for (const region of [...new Set(images.map((i) => i.region))]) {
    for (const listed of [true, false]) {
      const first = images
        .filter((i) => i.region === region && i.listed === listed)
        .sort((a, b) => a.species.localeCompare(b.species) || a.id.localeCompare(b.id))[0];
      if (first) ids.add(first.id);
    }
  }
  return ids;
}

export function planCalls(images) {
  const calls = [];
  for (const img of images) {
    calls.push({ id: `${img.id}:open`, imageId: img.id, condition: 'open', status: 'pending', result: null });
    calls.push({ id: `${img.id}:checklist`, imageId: img.id, condition: 'checklist', status: 'pending', result: null });
    if (img.repeat) {
      calls.push({ id: `${img.id}:repeat`, imageId: img.id, condition: 'repeat', status: 'pending', result: null });
    }
  }
  return calls;
}

/** Errors that are about the network, quota or photo download, not the model. Left out of the metrics. */
export const INFRA_ERRORS = Object.freeze(['image_fetch', 'network', 'rate_limit', 'timeout', 'http']);
export const isInfraError = (run) => !!run?.error && INFRA_ERRORS.includes(run.error.type);

/** Extra waits (ms) when the API keeps answering 429 after the client's own retries. Then the run pauses. */
export const RATE_LIMIT_WAITS = Object.freeze([30000, 60000]);

const uniq = (a) => [...new Set(a.filter(Boolean))];

export class BenchmarkRunner {
  constructor({
    apiKey,
    model,
    checklist,
    fetchImpl = (...a) => fetch(...a),
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
    now = () => Date.now(),
    callModel = callGemini,
    prepareImage = defaultPrepare,
    throttleMs = THROTTLE_MS,
    rateLimitWaits = RATE_LIMIT_WAITS,
    onUpdate = () => {},
  }) {
    Object.assign(this, { apiKey, model, checklist, fetchImpl, sleep, now, callModel, prepareImage, throttleMs, rateLimitWaits, onUpdate });
    this.paused = false;
    this.running = false;
    this.cache = new Map();
    this.lastCallAt = 0;
    this.state = {
      schema: SCHEMA_VERSION,
      status: 'idle', // idle | discovering | running | paused | done
      model,
      startedAt: null,
      finishedAt: null,
      current: '',
      notice: '', // why the run paused by itself, if it did
      species: evalSpeciesList(checklist).map((s) => ({ ...s, discovered: false, images: [], error: null })),
      images: [],
      calls: [],
    };
  }

  /** Load a downloaded or autosaved snapshot to resume. */
  load(snapshot) {
    if (!snapshot || snapshot.schema !== SCHEMA_VERSION || !Array.isArray(snapshot.calls)) throw new Error('Not a benchmark state file.');
    const { apiKey, ...rest } = snapshot; // never carry a key, even if a file has one
    this.state = { notice: '', ...rest, status: rest.status === 'done' ? 'done' : rest.status === 'idle' ? 'idle' : 'paused' };
    this.model = rest.model ?? this.model;
    this.onUpdate(this.state);
  }

  snapshot() {
    return JSON.parse(JSON.stringify(this.state));
  }

  progress() {
    const calls = this.state.calls;
    const done = calls.filter((c) => c.status === 'done').length;
    const failed = calls.filter((c) => c.status === 'failed').length;
    const pending = calls.length - done - failed;
    const sp = this.state.species;
    return {
      species: { done: sp.filter((s) => s.discovered).length, total: sp.length },
      calls: { done, failed, total: calls.length },
      etaSeconds: Math.round((pending * this.throttleMs) / 1000),
    };
  }

  pause(notice = '') {
    this.paused = true;
    if (this.state.status !== 'done') this.state.status = 'paused';
    if (notice) this.state.notice = notice;
    this.onUpdate(this.state);
  }

  /** start() and resume() are the same: continue from wherever the state is. */
  start() {
    return this.resume();
  }
  async resume() {
    if (this.state.status === 'done') return;
    this.state.notice = '';
    if (this.running) {
      // Pressed Resume while the last call before a pause is still in flight: just keep going.
      this.paused = false;
      this.state.status = this.state.calls.length ? 'running' : 'discovering';
      this.onUpdate(this.state);
      return;
    }
    this.running = true;
    this.paused = false;
    this.state.startedAt ??= new Date(this.now()).toISOString();
    try {
      await this.discover();
      if (this.paused) return;
      if (!this.state.calls.length) this.plan();
      await this.runCalls();
    } finally {
      this.running = false;
      this.onUpdate(this.state);
    }
  }

  /** Put failed calls (photo download, network, timeout, rate limit) back in the queue and run them again. */
  async retryFailed() {
    const failed = this.state.calls.filter((c) => c.status === 'failed');
    if (!failed.length) return;
    failed.forEach((c) => {
      c.status = 'pending';
      c.result = null;
    });
    failed.forEach((c) => this.cache.delete(c.imageId));
    this.state.status = 'paused';
    this.state.finishedAt = null;
    await this.resume();
  }

  async discover() {
    this.state.status = 'discovering';
    for (const sp of this.state.species) {
      if (this.paused) return;
      if (sp.discovered) continue;
      this.state.current = `Finding photos: ${sp.species}`;
      this.onUpdate(this.state);
      const r = await discoverSpecies({ species: sp.species, region: sp.region, fetchImpl: this.fetchImpl, sleep: this.sleep });
      sp.error = r.error;
      sp.taxonKey = r.taxonKey;
      sp.gbif = { matched: r.matched ?? null, status: r.status ?? null, acceptedName: r.acceptedName ?? null, synonyms: r.synonyms ?? [] };
      sp.images = r.images.map((im, n) => ({ id: `${slug(sp.species)}-${n + 1}`, ...im }));
      sp.discovered = !r.retryable; // network failures are tried again on Resume
      this.onUpdate(this.state);
      await this.sleep(150);
    }
    const missing = this.state.species.filter((s) => !s.discovered).length;
    if (missing) this.pause(`GBIF could not be reached for ${missing} species. Check your connection and press Resume to try again.`);
  }

  plan() {
    this.state.images = this.state.species.flatMap((sp) =>
      sp.images.map((im) => ({
        ...im,
        region: sp.region,
        species: sp.species, // checklist name: the truth for the checklist condition
        acceptedName: sp.gbif?.acceptedName ?? null,
        names: uniq([sp.species, sp.gbif?.acceptedName, ...(sp.gbif?.synonyms ?? [])]), // accepted in the open condition
        genus: sp.genus,
        listed: sp.listed,
        repeat: false,
      }))
    );
    const rep = chooseRepeatImages(this.state.images);
    this.state.images.forEach((i) => (i.repeat = rep.has(i.id)));
    this.state.calls = planCalls(this.state.images);
  }

  async runCalls() {
    this.state.status = 'running';
    for (const call of this.state.calls) {
      if (this.paused) return;
      if (call.status !== 'pending') continue;
      const img = this.state.images.find((i) => i.id === call.imageId);
      this.state.current = `${img.species} (${call.condition})`;
      this.onUpdate(this.state);
      const wait = this.lastCallAt + this.throttleMs - this.now();
      if (wait > 0) await this.sleep(wait);
      if (this.paused) return;
      this.lastCallAt = this.now();
      let result = await this.callOne(img, call.condition);
      for (const ms of this.rateLimitWaits) {
        if (result.error?.type !== 'rate_limit' || this.paused) break;
        this.state.current = `Rate limited by the API. Waiting ${Math.round(ms / 1000)} s before trying ${img.species} again.`;
        this.onUpdate(this.state);
        await this.sleep(ms);
        if (this.paused) return;
        this.lastCallAt = this.now();
        result = await this.callOne(img, call.condition);
      }
      if (result.error?.type === 'rate_limit') {
        // Leave the call pending so Resume continues from here.
        this.pause('Paused: the Gemini API kept answering "too many requests" (HTTP 429). Wait a few minutes or check your quota, then press Resume.');
        return;
      }
      call.result = result;
      call.status = isInfraError(result) ? 'failed' : 'done';
      this.onUpdate(this.state);
    }
    this.state.status = 'done';
    this.state.finishedAt = new Date(this.now()).toISOString();
    this.state.current = '';
  }

  async callOne(img, condition) {
    const timestamp = new Date(this.now()).toISOString();
    let image;
    try {
      if (!this.cache.has(img.id)) this.cache.set(img.id, await this.prepareImage(img.url, this.fetchImpl));
      image = this.cache.get(img.id);
    } catch (e) {
      return { parsed: null, text: null, error: { type: 'image_fetch', message: String(e?.message ?? e) }, modelVersion: null, timestamp, attempts: 0 };
    }
    const region = this.checklist.regions[img.region];
    const prompt =
      condition === 'open'
        ? OPEN_PROMPT
        : buildChecklistPrompt(region.label, region.species.map((s) => s.scientific));
    const r = await this.callModel({ apiKey: this.apiKey, model: this.model, prompt, imageBase64: image.base64, mime: image.mime });
    return { parsed: r.parsed, text: r.error?.type === 'malformed' ? r.text : null, error: r.error, modelVersion: r.modelVersion, timestamp, attempts: r.attempts };
  }
}

/**
 * Download a photo and downscale it. iNaturalist's open-data bucket normally allows CORS fetches.
 * If fetch() fails (CORS, network), try an <img crossorigin> + canvas path. If both fail the call is
 * marked "image_fetch" (failed, left out of the metrics, retryable), never counted as a model error.
 */
async function defaultPrepare(url, fetchImpl) {
  try {
    // no-store: a retry must really go to the network, not reuse a cached failed (non-CORS) response
    const res = await fetchImpl(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await downscaleToJpeg(await res.blob());
  } catch (fetchErr) {
    try {
      return await downscaleToJpeg(await imageElementToBlob(url));
    } catch {
      throw new Error(`Photo could not be downloaded (${fetchErr?.message ?? 'network or CORS'})`);
    }
  }
}

async function imageElementToBlob(url) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.referrerPolicy = 'no-referrer';
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  c.getContext('2d').drawImage(img, 0, 0);
  const blob = await new Promise((res, rej) => {
    try {
      c.toBlob((b) => (b ? res(b) : rej(new Error('empty canvas'))), 'image/jpeg', 0.92);
    } catch (e) {
      rej(e); // tainted canvas (no CORS headers)
    }
  });
  return blob;
}
