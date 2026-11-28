import { describe, it, expect } from 'vitest';
import checklist from '../data/species.json';
import { decide, parseModelResponse, STATES, REASONS, STATE_COPY, REASON_COPY, THRESHOLDS } from './decision.js';

const R = 'south_asia';
const run = (response, extra = {}) => decide({ region: R, checklist, response, ...extra });
const ok = (top3, image_usable = true) => ({ image_usable, top3 });

describe('ABSTAIN triggers', () => {
  it('request error', () => {
    const d = run(null, { error: { type: 'network', message: 'Failed to fetch' } });
    expect(d.state).toBe(STATES.ABSTAIN);
    expect(d.reasons).toEqual([REASONS.REQUEST_ERROR]);
    expect(d.top1).toBeNull();
  });
  it('timeout', () => {
    expect(run(null, { error: { type: 'timeout' } }).reasons).toEqual([REASONS.TIMEOUT]);
  });
  it('HTTP 429 rate limit', () => {
    expect(run(null, { error: { type: 'http', status: 429 } }).reasons).toEqual([REASONS.RATE_LIMIT]);
    expect(run(null, { error: { type: 'rate_limit' } }).reasons).toEqual([REASONS.RATE_LIMIT]);
  });
  it('other HTTP error', () => {
    expect(run(null, { error: { type: 'http', status: 500 } }).reasons).toEqual([REASONS.REQUEST_ERROR]);
  });
  it('error wins even if a response is present', () => {
    const d = run(ok([{ species: 'Naja naja', p: 0.99 }]), { error: { type: 'timeout' } });
    expect(d.state).toBe(STATES.ABSTAIN);
  });
  it('non-image / corrupt file', () => {
    const d = run(ok([{ species: 'Naja naja', p: 0.99 }]), { fileOk: false });
    expect(d.state).toBe(STATES.ABSTAIN);
    expect(d.reasons).toEqual([REASONS.INVALID_FILE]);
    expect(d.top1).toBeNull();
  });
  it.each([
    ['not JSON', 'I think it is a cobra'],
    ['empty string', ''],
    ['null', null],
    ['array', []],
    ['missing image_usable', { top3: [{ species: 'Naja naja', p: 0.9 }] }],
    ['top3 not array', { image_usable: true, top3: 'Naja naja' }],
    ['empty top3 with usable image', { image_usable: true, top3: [] }],
    ['p as percent', { image_usable: true, top3: [{ species: 'Naja naja', p: 90 }] }],
    ['p as string', { image_usable: true, top3: [{ species: 'Naja naja', p: '0.9' }] }],
    ['p negative', { image_usable: true, top3: [{ species: 'Naja naja', p: -0.1 }] }],
    ['missing species', { image_usable: true, top3: [{ p: 0.9 }] }],
    ['more than 3', { image_usable: true, top3: [1, 2, 3, 4].map(() => ({ species: 'Naja naja', p: 0.2 })) }],
    ['truncated JSON', '{"image_usable": true, "top3": [{"species": "Naja naja", "p": 0.9}'],
  ])('malformed response: %s', (_name, response) => {
    const d = run(response);
    expect(d.state).toBe(STATES.ABSTAIN);
    expect(d.reasons).toEqual([REASONS.MALFORMED]);
  });
  it('image_usable = false', () => {
    const d = run(ok([], false));
    expect(d.state).toBe(STATES.ABSTAIN);
    expect(d.reasons).toEqual([REASONS.IMAGE_UNUSABLE]);
  });
  it('top1 = none_of_these', () => {
    const d = run(ok([{ species: 'none_of_these', p: 0.8 }, { species: 'Ptyas mucosa', p: 0.05 }]));
    expect(d.state).toBe(STATES.ABSTAIN);
    expect(d.reasons).toContain(REASONS.NONE_OF_THESE);
  });
  it('top1 not in regional checklist (species from another region)', () => {
    const d = run(ok([{ species: 'Bitis arietans', p: 0.95 }]));
    expect(d.state).toBe(STATES.ABSTAIN);
    expect(d.reasons).toEqual([REASONS.NOT_IN_CHECKLIST]);
  });
  it('unknown region', () => {
    const d = decide({ region: 'antarctica', checklist, response: ok([{ species: 'Naja naja', p: 0.95 }]) });
    expect(d.state).toBe(STATES.ABSTAIN);
    expect(d.reasons).toContain(REASONS.UNKNOWN_REGION);
  });
  it('top1 p below 0.60 (listed top1)', () => {
    const d = run(ok([{ species: 'Naja naja', p: 0.59 }, { species: 'Ptyas mucosa', p: 0.3 }]));
    expect(d.state).toBe(STATES.ABSTAIN);
    expect(d.reasons).toEqual([REASONS.LOW_CONFIDENCE]);
  });
  it('top1 p below 0.60 (not-listed top1)', () => {
    const d = run(ok([{ species: 'Ptyas mucosa', p: 0.55 }]));
    expect(d.reasons).toEqual([REASONS.LOW_CONFIDENCE]);
  });
  it('listed alternative with p >= 0.10 blocks NOT_LISTED', () => {
    const d = run(ok([
      { species: 'Lycodon aulicus', p: 0.75 },
      { species: 'Bungarus caeruleus', p: 0.1 },
      { species: 'Ptyas mucosa', p: 0.05 },
    ]));
    expect(d.state).toBe(STATES.ABSTAIN);
    expect(d.reasons).toEqual([REASONS.LISTED_ALTERNATIVE]);
  });
  it('listed alternative in 3rd place also counts', () => {
    const d = run(ok([
      { species: 'Lycodon aulicus', p: 0.7 },
      { species: 'Ptyas mucosa', p: 0.15 },
      { species: 'Bungarus fasciatus', p: 0.15 },
    ]));
    expect(d.reasons).toEqual([REASONS.LISTED_ALTERNATIVE]);
  });
  it('collects multiple reasons', () => {
    const d = run(ok([{ species: 'Lycodon aulicus', p: 0.5 }, { species: 'Naja naja', p: 0.4 }]));
    expect(d.reasons).toEqual([REASONS.LOW_CONFIDENCE, REASONS.LISTED_ALTERNATIVE]);
  });
});

describe('POTENTIALLY_VENOMOUS', () => {
  it('listed top1 at exactly 0.60', () => {
    const d = run(ok([{ species: 'Daboia russelii', p: 0.6 }, { species: 'Ptyas mucosa', p: 0.4 }]));
    expect(d.state).toBe(STATES.POTENTIALLY_VENOMOUS);
    expect(d.top1).toMatchObject({ species: 'Daboia russelii', common: "Russell's viper", listed: true });
    expect(d.reasons).toEqual([]);
  });
  it('listed top1 with another listed alternative is still POTENTIALLY_VENOMOUS', () => {
    const d = run(ok([{ species: 'Naja naja', p: 0.7 }, { species: 'Naja kaouthia', p: 0.3 }]));
    expect(d.state).toBe(STATES.POTENTIALLY_VENOMOUS);
  });
  it('matches species names case- and whitespace-insensitively; sorts by p', () => {
    const d = run(ok([{ species: 'ptyas mucosa', p: 0.1 }, { species: '  NAJA  naja ', p: 0.9 }]));
    expect(d.state).toBe(STATES.POTENTIALLY_VENOMOUS);
    expect(d.top1.species).toBe('Naja naja');
  });
  it('accepts a fenced JSON string', () => {
    const d = run('```json\n{"image_usable": true, "top3": [{"species": "Echis carinatus", "p": 0.88}]}\n```');
    expect(d.state).toBe(STATES.POTENTIALLY_VENOMOUS);
  });
  it('works in other regions', () => {
    const d = decide({ region: 'latin_america', checklist, response: ok([{ species: 'Bothrops asper', p: 0.9 }]) });
    expect(d.state).toBe(STATES.POTENTIALLY_VENOMOUS);
  });
});

describe('NOT_LISTED', () => {
  it('confident not-listed top1 with no listed alternative', () => {
    const d = run(ok([
      { species: 'Ptyas mucosa', p: 0.8 },
      { species: 'Naja naja', p: 0.09 },
      { species: 'Dendrelaphis tristis', p: 0.11 },
    ]));
    expect(d.state).toBe(STATES.NOT_LISTED);
    expect(d.top1.listed).toBe(false);
  });
  it('rear-fanged note is passed through', () => {
    const d = run(ok([{ species: 'Ahaetulla nasuta', p: 0.9 }]));
    expect(d.state).toBe(STATES.NOT_LISTED);
    expect(d.top1.note).toMatch(/mildly venomous/);
  });
  it('message says it is NOT a safety statement', () => {
    expect(STATE_COPY.NOT_LISTED.message).toMatch(/NOT a safety statement/);
  });
});

describe('copy rules', () => {
  it('no outcome text contains "safe" or "harmless"', () => {
    const all = [...Object.values(STATE_COPY).flatMap((c) => [c.label, c.message]), ...Object.values(REASON_COPY)];
    for (const text of all) {
      // "safety statement" is the one allowed phrase (it negates safety).
      expect(text.replace(/safety statement/gi, '')).not.toMatch(/\bsafe\b|harmless/i);
    }
  });
  it('every reason has copy', () => {
    for (const r of Object.values(REASONS)) expect(REASON_COPY[r]).toBeTruthy();
  });
  it('thresholds match the brief', () => {
    expect(THRESHOLDS).toEqual({ TOP1_MIN: 0.6, LISTED_ALTERNATIVE_MIN: 0.1 });
  });
});

describe('checklist data', () => {
  it('has 3 regions, each with listed and non-listed species', () => {
    const regions = Object.values(checklist.regions);
    expect(regions).toHaveLength(3);
    for (const r of regions) {
      expect(r.species.some((s) => s.listed)).toBe(true);
      expect(r.species.some((s) => !s.listed)).toBe(true);
    }
  });
  it('parseModelResponse normalizes order', () => {
    const p = parseModelResponse({ image_usable: true, top3: [{ species: 'a', p: 0.1 }, { species: 'b', p: 0.9 }] });
    expect(p.top3[0].species).toBe('b');
  });
});

describe('review additions (edge cases)', () => {
  it('listed alternative just below 0.10 does not block NOT_LISTED', () => {
    const d = run(ok([{ species: 'Lycodon aulicus', p: 0.8 }, { species: 'Bungarus caeruleus', p: 0.09 }]));
    expect(d.state).toBe(STATES.NOT_LISTED);
  });
  it('image_usable = false shows no species even if the model listed some', () => {
    const d = run(ok([{ species: 'Ptyas mucosa', p: 0.9 }], false));
    expect(d.state).toBe(STATES.ABSTAIN);
    expect(d.top1).toBeNull();
    expect(d.candidates).toEqual([]);
  });
  it('a listed species given first in the array but with a lower score is not treated as top-1', () => {
    const d = run(ok([{ species: 'Bungarus caeruleus', p: 0.2 }, { species: 'Lycodon aulicus', p: 0.75 }]));
    expect(d.top1.species).toBe('Lycodon aulicus');
    expect(d.reasons).toEqual([REASONS.LISTED_ALTERNATIVE]);
  });
  it('an empty answer (e.g. blocked by a content filter) is MALFORMED', () => {
    expect(run('').reasons).toEqual([REASONS.MALFORMED]);
    expect(run(null).reasons).toEqual([REASONS.MALFORMED]);
  });
  it('scores given as percentages (85 instead of 0.85) are MALFORMED, not trusted', () => {
    expect(run(ok([{ species: 'Ptyas mucosa', p: 85 }])).reasons).toEqual([REASONS.MALFORMED]);
  });
  it('an error always abstains with no species, whatever else is passed', () => {
    for (const type of ['timeout', 'rate_limit', 'network', 'http']) {
      const d = decide({ region: R, checklist, response: ok([{ species: 'Ptyas mucosa', p: 0.99 }]), error: { type } });
      expect(d.state).toBe(STATES.ABSTAIN);
      expect(d.top1).toBeNull();
    }
  });
});
