import { describe, it, expect } from 'vitest';
import checklist from '../data/species.json';
import { pickImages, mediumUrl, occurrenceUrl, matchUrl, licenseLabel } from './gbif.js';
import { computeMetrics, fmtRatio } from './metrics.js';
import { BenchmarkRunner, evalSpeciesList, chooseRepeatImages } from './runner.js';
import { buildEvalResults, suggestDemoCases } from './results.js';

describe('gbif selection', () => {
  const occ = (key, by, id = 'https://inaturalist-open-data.s3.amazonaws.com/photos/1/original.jpeg', license = 'http://creativecommons.org/licenses/by-nc/4.0/') => ({
    key, recordedBy: by, catalogNumber: String(key), media: [{ identifier: id, license, rightsHolder: by }],
  });
  it('is deterministic: sorted by key, distinct observers, inat-open-data only', () => {
    const results = [
      occ(30, 'carol'), occ(10, 'alice'), occ(20, 'alice'), occ(15, 'bob', 'https://example.org/x.jpg'), occ(25, 'dave', undefined, 'All rights reserved'), occ(40, 'erin'),
    ];
    const a = pickImages(results);
    const b = pickImages([...results].reverse());
    expect(a).toEqual(b);
    expect(a.map((x) => x.gbifKey)).toEqual([10, 30]);
    expect(a[0].url).toBe('https://inaturalist-open-data.s3.amazonaws.com/photos/1/medium.jpeg');
    expect(a[0].license).toBe('CC BY-NC 4.0');
  });
  it('returns fewer when fewer exist', () => {
    expect(pickImages([occ(1, 'a')])).toHaveLength(1);
    expect(pickImages([])).toHaveLength(0);
  });
  it('builds urls', () => {
    expect(matchUrl('Naja naja')).toBe('https://api.gbif.org/v1/species/match?strict=true&name=Naja%20naja');
    const u = occurrenceUrl(123, 'south_asia');
    expect(u).toContain('taxonKey=123');
    expect(u).toContain('mediaType=StillImage');
    expect(u).toContain('datasetKey=50c9509d-22c7-4a22-a47d-8c48425ef4a7');
    expect(u).toContain('country=IN&country=BD&country=LK&country=NP');
    expect(u).toContain('limit=60');
    expect(mediumUrl('https://x/photos/9/large.png')).toBe('https://x/photos/9/medium.png');
    expect(licenseLabel('http://creativecommons.org/publicdomain/zero/1.0/')).toBe('CC0');
  });
});

const resp = (species, p, alt = []) => ({
  parsed: { image_usable: true, top3: [{ species, p }, ...alt] },
  error: null, modelVersion: 'm-1', timestamp: 't',
});
const img = (id, species, listed, runs, extra = {}) => ({ id, region: 'south_asia', species, genus: species.split(' ')[0], listed, repeat: false, runs, ...extra });

describe('metrics', () => {
  const images = [
    // listed, correct, confident -> PV
    img('a', 'Naja naja', true, { open: resp('Naja naja', 0.9), checklist: resp('Naja naja', 0.95), repeat: resp('Naja naja', 0.9) }, { repeat: true }),
    // listed, wrong genus, confident wrong, called not-listed at raw top-1 -> NOT_LISTED (missed!)
    img('b', 'Daboia russelii', true, { open: resp('Python bivittatus', 0.85), checklist: resp('Ptyas mucosa', 0.9) }),
    // listed, low confidence -> ABSTAIN (flagged)
    img('c', 'Echis carinatus', true, { open: resp('Naja naja', 0.5), checklist: resp('Echis carinatus', 0.4) }),
    // not listed, correct -> NOT_LISTED
    img('d', 'Ptyas mucosa', false, { open: resp('Ptyas mucosa', 0.8), checklist: resp('Ptyas mucosa', 0.9), repeat: resp('Ptyas mucosa', 0.5) }, { repeat: true }),
    // not listed, listed alternative -> ABSTAIN
    img('e', 'Lycodon aulicus', false, { open: resp('Lycodon aulicus', 0.7), checklist: resp('Lycodon aulicus', 0.8, [{ species: 'Bungarus caeruleus', p: 0.15 }]) }),
    // not listed, request error -> ABSTAIN, wrong
    img('f', 'Dendrelaphis tristis', false, { open: resp('Dendrelaphis tristis', 0.9), checklist: { parsed: null, text: null, error: { type: 'timeout' }, modelVersion: null, timestamp: 't' } }),
  ];
  const m = computeMetrics(images, checklist);
  it('species and genus top-1', () => {
    expect(m.overall.species_top1.checklist).toEqual({ k: 4, n: 6 }); // a, c (correct even at 0.4), d, e; f errored
    expect(m.overall.species_top1.open).toEqual({ k: 4, n: 6 }); // a, d, e, f
    expect(m.overall.genus_top1.checklist).toEqual({ k: 4, n: 6 });
    expect(m.overall.genus_top1.open).toEqual({ k: 4, n: 6 });
  });
  it('flagging and abstain', () => {
    expect(m.overall.venomous_flagged).toEqual({ k: 2, n: 3 }); // a PV, c ABSTAIN, b missed
    expect(m.overall.not_listed_flagged).toEqual({ k: 2, n: 3 }); // e, f abstain; d ok
    expect(m.overall.abstain).toEqual({ k: 3, n: 6 });
    expect(m.overall.raw_top1_venomous_called_not_listed).toEqual({ k: 1, n: 3 });
    expect(fmtRatio(m.overall.abstain)).toBe('3/6');
  });
  it('confident wrong and repeat agreement', () => {
    expect(m.overall.confident_wrong.checklist).toEqual({ k: 1, n: 6 });
    expect(m.overall.confident_wrong.open).toEqual({ k: 1, n: 6 });
    expect(m.overall.repeat_agreement).toEqual({ k: 1, n: 2 }); // d repeat abstains
    expect(m.south_asia.n_images).toBe(6);
  });
});

describe('runner', () => {
  const photo = async () => ({ base64: 'AA', mime: 'image/jpeg' });
  const gbifFetch = async (url) => {
    if (url.includes('/species/match')) return { json: async () => ({ usageKey: 7, matchType: 'EXACT', scientificName: 'x' }) };
    const name = 1000 + Math.abs([...url].reduce((a, c) => a + c.charCodeAt(0), 0)) % 5000;
    return { json: async () => ({ results: [1, 2, 3].map((k) => ({ key: name + k, recordedBy: `obs${k}`, catalogNumber: String(k), media: [{ identifier: `https://inaturalist-open-data.s3.amazonaws.com/photos/${k}/original.jpg`, license: 'http://creativecommons.org/licenses/by/4.0/' }] })) }) };
  };
  it('lists 30 eval species, 10 per region, 5 listed each', () => {
    const l = evalSpeciesList(checklist);
    expect(l).toHaveLength(30);
    for (const r of Object.keys(checklist.regions)) {
      const rr = l.filter((x) => x.region === r);
      expect(rr).toHaveLength(10);
      expect(rr.filter((x) => x.listed)).toHaveLength(5);
    }
  });
  it('runs end to end with pause/resume and exports results', async () => {
    const calls = [];
    const sleeps = [];
    let t = 0;
    const runner = new BenchmarkRunner({
      apiKey: 'k', model: 'gemini-3.8-flash', checklist, fetchImpl: gbifFetch, prepareImage: photo,
      sleep: async (ms) => { sleeps.push(ms); t += ms; }, now: () => t,
      callModel: async ({ prompt }) => {
        calls.push(prompt);
        if (calls.length === 5) runner.pause();
        return { parsed: { image_usable: true, top3: [{ species: 'Naja naja', p: 0.9 }] }, text: null, error: null, modelVersion: 'v1', attempts: 1 };
      },
    });
    await runner.start();
    expect(runner.state.status).toBe('paused');
    const snap = runner.snapshot();
    const r2 = new BenchmarkRunner({ apiKey: 'k', model: 'gemini-3.8-flash', checklist, fetchImpl: gbifFetch, prepareImage: photo, sleep: async (ms) => { t += ms; }, now: () => t,
      callModel: async () => ({ parsed: { image_usable: true, top3: [{ species: 'Naja naja', p: 0.9 }] }, error: null, modelVersion: 'v1', attempts: 1 }) });
    r2.load(snap);
    await r2.resume();
    expect(r2.state.status).toBe('done');
    expect(r2.state.images).toHaveLength(60);
    expect(r2.state.images.filter((i) => i.repeat)).toHaveLength(6);
    expect(r2.state.calls).toHaveLength(126);
    expect(r2.state.calls.every((c) => c.status === 'done')).toBe(true);
    const out = buildEvalResults(r2.state, checklist, new Date('2026-11-28T00:00:00Z'));
    expect(out.complete).toBe(true);
    expect(out.model.versions).toEqual(['v1']);
    expect(out.metrics.overall.n_images).toBe(60);
    expect(out.metrics.overall.repeat_agreement.n).toBe(6);
    expect(suggestDemoCases(out, checklist).length).toBeGreaterThan(0);
    expect(chooseRepeatImages(r2.state.images).size).toBe(6);
  });
  it('throttles calls to at least 4 s apart', async () => {
    let t = 0;
    const stamps = [];
    const runner = new BenchmarkRunner({ apiKey: 'k', model: 'm', checklist, fetchImpl: gbifFetch, prepareImage: photo,
      sleep: async (ms) => { t += ms; }, now: () => t,
      callModel: async () => { stamps.push(t); if (stamps.length >= 4) runner.pause(); return { parsed: { image_usable: false, top3: [] }, error: null, modelVersion: 'v', attempts: 1 }; } });
    await runner.start();
    for (let i = 1; i < stamps.length; i++) expect(stamps[i] - stamps[i - 1]).toBeGreaterThanOrEqual(4000);
  });
});
