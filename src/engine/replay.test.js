import { describe, it, expect } from 'vitest';
import { replayCase } from './replay.js';
import { STATES } from './decision.js';
import checklist from '../data/species.json';

// Synthetic fixture shaped like a recorded case (test only, not a real model output).
const rec = (species, p) => ({
  parsed: { image_usable: true, top3: [{ species, p }, { species: 'Ptyas mucosa', p: 0.05 }, { species: 'none_of_these', p: 0.01 }] },
  modelVersion: 'fixture-001',
  recordedAt: '2026-01-01T00:00:00Z',
});
const base = { id: 't', region: 'south_asia', title: 't', image_url: '', credit: '', species_truth: 'x', listed_truth: true };

describe('replayCase', () => {
  it('replays a recorded venomous answer through decide()', () => {
    const { runs, agree } = replayCase({ ...base, kind: 'ordinary1', recorded: rec('Daboia russelii', 0.9) }, checklist);
    expect(runs).toHaveLength(1);
    expect(runs[0].decision.state).toBe(STATES.POTENTIALLY_VENOMOUS);
    expect(runs[0].modelVersion).toBe('fixture-001');
    expect(agree).toBeNull();
  });
  it('replays not-listed and abstain outcomes', () => {
    expect(replayCase({ ...base, recorded: rec('Ptyas mucosa', 0.9) }, checklist).runs[0].decision.state).toBe(STATES.NOT_LISTED);
    expect(replayCase({ ...base, recorded: rec('Ptyas mucosa', 0.4) }, checklist).runs[0].decision.state).toBe(STATES.ABSTAIN);
  });
  it('compares two runs of a repeat case', () => {
    const same = replayCase({ ...base, kind: 'repeat', recorded: [rec('Naja naja', 0.9), rec('Naja naja', 0.85)] }, checklist);
    expect(same.agree).toBe(true);
    const diff = replayCase({ ...base, kind: 'repeat', recorded: [rec('Naja naja', 0.9), rec('Naja naja', 0.3)] }, checklist);
    expect(diff.agree).toBe(false);
  });
  it('a recorded error or missing output abstains', () => {
    const e = replayCase({ ...base, recorded: { parsed: null, error: { type: 'timeout' } } }, checklist);
    expect(e.runs[0].decision.state).toBe(STATES.ABSTAIN);
    const m = replayCase({ ...base, recorded: { parsed: null } }, checklist);
    expect(m.runs[0].decision.reasons).toContain('MALFORMED');
  });
});
