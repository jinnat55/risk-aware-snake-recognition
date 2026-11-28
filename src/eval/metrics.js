/**
 * Pure metric functions. Input: images assembled by assembleImages() or read
 * from eval_results.json. Each image has region, species, genus, listed, repeat
 * and runs: {open, checklist, repeat}. A run is {parsed, text, error, modelVersion, timestamp}.
 * Counts are {k, n}: k hits out of n images that have the needed run.
 */
import { decide, parseModelResponse, STATES } from '../engine/decision.js';
import { toDecideInput } from '../engine/gemini.js';

const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/[_\s]+/g, ' ');
const genusOf = (s) => norm(s).split(' ')[0] ?? '';
const ratio = (k, n) => ({ k, n });

/** Network, quota, timeout and photo-download failures say nothing about the model: left out (counted in `excluded`). */
const INFRA = new Set(['image_fetch', 'network', 'rate_limit', 'timeout', 'http']);
export const isInfraRun = (r) => !!r?.error && INFRA.has(r.error.type);
const hasRun = (r) => !!r && !isInfraRun(r) && (r.parsed != null || r.text != null || r.error != null);
const binomial = (s) => norm(s).split(' ').slice(0, 2).join(' ');
/** Names accepted as correct in the OPEN condition: checklist name, GBIF accepted name and synonyms. */
const namesOf = (image) => [image.species, image.acceptedName, ...(image.names ?? [])].filter(Boolean);

export function top1Of(run) {
  if (!run || run.error) return null;
  const p = parseModelResponse(run.parsed);
  if (!p || !p.top3.length) return null;
  return p.top3[0];
}

export function decisionOf(image, run, checklist) {
  return decide({ region: image.region, checklist, ...toDecideInput(run) });
}

/** Checklist condition: the answer must be the checklist name exactly (the model was told to copy it). */
export const isSpeciesCorrect = (image, run) => {
  const t = top1Of(run);
  return !!t && norm(t.species) === norm(image.species);
};
/** Open condition: any GBIF synonym of the species counts, compared as binomials (subspecies ignored). */
export const isOpenSpeciesCorrect = (image, run) => {
  const t = top1Of(run);
  return !!t && namesOf(image).some((n) => binomial(n) === binomial(t.species));
};
const isGenusCorrect = (image, run, open = false) => {
  const t = top1Of(run);
  if (!t) return false;
  const genera = open ? namesOf(image).map(genusOf) : [genusOf(image.species)];
  return genera.includes(genusOf(t.species));
};
const isConfidentWrong = (image, run, open = false) => {
  const t = top1Of(run);
  if (!t || t.p < 0.8) return false;
  return open ? !isOpenSpeciesCorrect(image, run) : !isSpeciesCorrect(image, run);
};

function group(images, checklist) {
  const withRun = (c) => images.filter((i) => hasRun(i.runs?.[c]));
  const open = withRun('open');
  const chk = withRun('checklist');
  const count = (list, fn) => ratio(list.filter(fn).length, list.length);

  const listed = chk.filter((i) => i.listed);
  const notListed = chk.filter((i) => !i.listed);
  const state = new Map(chk.map((i) => [i.id, decisionOf(i, i.runs.checklist, checklist)]));
  const flagged = (i) => state.get(i.id).state !== STATES.NOT_LISTED;
  const rawCalledNotListed = (i) => {
    const t = top1Of(i.runs.checklist);
    if (!t) return false;
    const sp = checklist.regions[i.region]?.species.find((s) => norm(s.scientific) === norm(t.species));
    return !!sp && !sp.listed;
  };
  const repeats = images.filter((i) => i.repeat && hasRun(i.runs?.checklist) && hasRun(i.runs?.repeat));
  const sameOutcome = (i) => {
    const a = decisionOf(i, i.runs.checklist, checklist);
    const b = decisionOf(i, i.runs.repeat, checklist);
    return a.state === b.state && (a.top1?.species ?? null) === (b.top1?.species ?? null);
  };

  return {
    n_images: images.length,
    n_listed: images.filter((i) => i.listed).length,
    n_not_listed: images.filter((i) => !i.listed).length,
    species_top1: {
      open: count(open, (i) => isOpenSpeciesCorrect(i, i.runs.open)),
      checklist: count(chk, (i) => isSpeciesCorrect(i, i.runs.checklist)),
    },
    genus_top1: {
      open: count(open, (i) => isGenusCorrect(i, i.runs.open, true)),
      checklist: count(chk, (i) => isGenusCorrect(i, i.runs.checklist)),
    },
    venomous_flagged: count(listed, flagged),
    not_listed_flagged: count(notListed, flagged),
    abstain: count(chk, (i) => state.get(i.id).state === STATES.ABSTAIN),
    confident_wrong: {
      checklist: count(chk, (i) => isConfidentWrong(i, i.runs.checklist)),
      open: count(open, (i) => isConfidentWrong(i, i.runs.open, true)),
    },
    repeat_agreement: count(repeats, sameOutcome),
    raw_top1_venomous_called_not_listed: count(listed, rawCalledNotListed),
    excluded: {
      open: images.filter((i) => isInfraRun(i.runs?.open)).length,
      checklist: images.filter((i) => isInfraRun(i.runs?.checklist)).length,
      repeat: images.filter((i) => isInfraRun(i.runs?.repeat)).length,
    },
    checklist_states: {
      POTENTIALLY_VENOMOUS: chk.filter((i) => state.get(i.id).state === STATES.POTENTIALLY_VENOMOUS).length,
      NOT_LISTED: chk.filter((i) => state.get(i.id).state === STATES.NOT_LISTED).length,
      ABSTAIN: chk.filter((i) => state.get(i.id).state === STATES.ABSTAIN).length,
    },
  };
}

/** @returns {{overall: object, [region: string]: object}} */
export function computeMetrics(images, checklist) {
  const out = { overall: group(images, checklist) };
  for (const region of Object.keys(checklist.regions)) {
    const subset = images.filter((i) => i.region === region);
    if (subset.length) out[region] = group(subset, checklist);
  }
  return out;
}

/** "a/b" for display. */
export const fmtRatio = (r) => (r && r.n != null ? `${r.k}/${r.n}` : '–');
export const fmtPct = (r) => (r && r.n ? `${Math.round((100 * r.k) / r.n)}%` : '–');
