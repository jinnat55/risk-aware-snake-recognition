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
    onUpdate = () => {},
  }) {
    Object.assign(this, { apiKey, model, checklist, fetchImpl, sleep, now, callModel, prepareImage, throttleMs, onUpdate });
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
      species: evalSpeciesList(checklist).map((s) => ({ ...s, discovered: false, images: [], error: null })),
      images: [],
      calls: [],
    };
  }

  /** Load a downloaded snapshot to resume. */
  load(snapshot) {
    if (!snapshot || snapshot.schema !== SCHEMA_VERSION) throw new Error('Not a benchmark state file.');
    this.state = { ...snapshot, status: snapshot.status === 'done' ? 'done' : 'paused' };
    this.model = snapshot.model ?? this.model;
    this.onUpdate(this.state);
  }

  snapshot() {
    return JSON.parse(JSON.stringify(this.state));
  }

  progress() {
    const calls = this.state.calls;
    const done = calls.filter((c) => c.status === 'done').length;
    const sp = this.state.species;
    return {
      species: { done: sp.filter((s) => s.discovered).length, total: sp.length },
      calls: { done, total: calls.length },
      etaSeconds: Math.round(((calls.length - done) * this.throttleMs) / 1000),
    };
  }

  pause() {
    this.paused = true;
    if (this.state.status !== 'done') this.state.status = 'paused';
    this.onUpdate(this.state);
  }

  /** start() and resume() are the same: continue from wherever the state is. */
  start() {
    return this.resume();
  }
  async resume() {
    if (this.running || this.state.status === 'done') return;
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

  async discover() {
    this.state.status = 'discovering';
    for (const sp of this.state.species) {
      if (this.paused) return;
      if (sp.discovered) continue;
      this.state.current = `Finding photos: ${sp.species}`;
      this.onUpdate(this.state);
      const r = await discoverSpecies({ species: sp.species, region: sp.region, fetchImpl: this.fetchImpl });
      sp.error = r.error;
      sp.taxonKey = r.taxonKey;
      sp.images = r.images.map((im, n) => ({ id: `${slug(sp.species)}-${n + 1}`, ...im }));
      sp.discovered = true;
      this.onUpdate(this.state);
      await this.sleep(150);
    }
  }

  plan() {
    this.state.images = this.state.species.flatMap((sp) =>
      sp.images.map((im) => ({ ...im, region: sp.region, species: sp.species, genus: sp.genus, listed: sp.listed, repeat: false }))
    );
    const rep = chooseRepeatImages(this.state.images);
    this.state.images.forEach((i) => (i.repeat = rep.has(i.id)));
    this.state.calls = planCalls(this.state.images);
  }

  async runCalls() {
    this.state.status = 'running';
    for (const call of this.state.calls) {
      if (this.paused) return;
      if (call.status === 'done') continue;
      const img = this.state.images.find((i) => i.id === call.imageId);
      this.state.current = `${img.species} (${call.condition})`;
      this.onUpdate(this.state);
      const wait = this.lastCallAt + this.throttleMs - this.now();
      if (wait > 0) await this.sleep(wait);
      if (this.paused) return;
      this.lastCallAt = this.now();
      call.result = await this.callOne(img, call.condition);
      call.status = 'done';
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

async function defaultPrepare(url, fetchImpl) {
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return downscaleToJpeg(await res.blob());
}
