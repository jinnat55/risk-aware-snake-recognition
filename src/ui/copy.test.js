/**
 * Copy and first-aid checks for every user-facing string (DECISION_BRIEF sections 2, 3, 5).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import checklist from '../data/species.json';
import { decide, STATES } from '../engine/decision.js';
import { FIRST_AID, firstAid } from './components/firstAid.js';
import { outcomeBanner } from './components/outcome.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');

function filesUnder(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return filesUnder(p);
    return /\.(js|json)$/.test(f) && !f.endsWith('.test.js') ? [p] : [];
  });
}

// "safety statement" is fine ("This is NOT a safety statement"); "safe", "safely" and "harmless" are not.
const FORBIDDEN = /\bsafe(ly)?\b|\bharmless\b/i;

describe('user-facing copy', () => {
  const files = [...filesUnder(join(root, 'src', 'ui')), join(root, 'index.html'), join(root, 'src', 'data', 'species.json')];
  it.each(files.map((f) => [f.replace(root, ''), f]))('%s never says safe or harmless', (_, f) => {
    const lines = readFileSync(f, 'utf8').split('\n').filter((l) => FORBIDDEN.test(l));
    expect(lines).toEqual([]);
  });

  const nl = { image_usable: true, top3: [{ species: 'Ptyas mucosa', p: 0.9 }] };
  it('NOT LISTED banner always carries the not-a-safety-statement text and "any bite is an emergency"', () => {
    for (const [region, sp] of [['south_asia', 'Ptyas mucosa'], ['sub_saharan_africa', 'Dasypeltis scabra'], ['latin_america', 'Boa constrictor']]) {
      const d = decide({ region, checklist, response: { ...nl, top3: [{ species: sp, p: 0.95 }] } });
      expect(d.state).toBe(STATES.NOT_LISTED);
      const out = outcomeBanner(d).s;
      expect(out).toContain('This is NOT a safety statement.');
      expect(out).toContain('Any bite is an emergency.');
      expect(FORBIDDEN.test(out)).toBe(false);
    }
  });
  it('ABSTAIN banner tells the user to treat it as venomous and go to a hospital', () => {
    const out = outcomeBanner(decide({ region: 'south_asia', checklist, error: { type: 'timeout' } })).s;
    expect(out).toMatch(/Treat as potentially venomous/);
    expect(out).toMatch(/Go to a hospital now/);
  });
});

describe('static WHO first aid matches DECISION_BRIEF section 3 (WHO Box 1)', () => {
  const doText = FIRST_AID.do.join(' ').toLowerCase();
  const dontText = FIRST_AID.dont.join(' ').toLowerCase();
  it.each([
    ['move away', /move away/],
    ['remove rings and tight items', /rings.*tight/],
    ['reassure', /reassure/],
    ['immobilize completely and splint', /completely still.*splint/],
    ['get to a health facility fast', /health facility as fast as possible/],
    ['paracetamol for pain', /paracetamol.*pain/],
    ['left-side recovery position if vomiting', /vomit.*left side.*recovery position/],
    ['monitor airway and breathing', /breathing and airway/],
  ])('does: %s', (_, re) => expect(doText).toMatch(re));
  it.each([
    ['no tight arterial tourniquet', /tight \(arterial\) tourniquet/],
    ['no cutting', /do not cut/],
    ['no suction', /do not suck/],
    ['no black stones', /black stones/],
    ['no herbal or traditional remedies', /herbal or traditional remedies/],
    ['not transported lying flat on the back', /lying flat on their back/],
  ])('does not: %s', (_, re) => expect(dontText).toMatch(re));
  it('is labelled as static WHO guidance, not AI, and links WHO', () => {
    const out = firstAid().s;
    expect(out).toContain('Static WHO guidance, not AI');
    expect(out).toContain('https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment');
  });
  it('the no-JavaScript fallback in index.html also gives the key first aid', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    const ns = html.slice(html.indexOf('<noscript>'), html.indexOf('</noscript>'));
    expect(ns).toMatch(/health facility/);
    expect(ns).toMatch(/tourniquet/);
  });
});
