/**
 * Decision engine. Deterministic: the model only PROPOSES species; this code
 * decides the safety outcome. No network, no randomness, no DOM.
 *
 * Rules (DECISION_BRIEF.md section 5). Exactly one state is returned.
 *
 * 1. ABSTAIN  ("Cannot determine. Treat as potentially venomous. Go to a hospital now.")
 *    when ANY of:
 *      - REQUEST_ERROR / TIMEOUT / RATE_LIMIT   request failed, timed out, or HTTP 429
 *      - INVALID_FILE                           non-image or corrupt upload (checked by caller)
 *      - MALFORMED                              response is not valid JSON or wrong shape
 *      - IMAGE_UNUSABLE                         model says image_usable = false
 *      - NONE_OF_THESE                          top-1 is "none_of_these"
 *      - UNKNOWN_REGION                         region not in the checklist file
 *      - NOT_IN_CHECKLIST                       top-1 species not in the regional checklist
 *      - LOW_CONFIDENCE                         top-1 p < 0.60
 *      - LISTED_ALTERNATIVE                     top-1 is NOT listed, but another top-3
 *                                               candidate that IS WHO-listed has p >= 0.10
 * 2. POTENTIALLY_VENOMOUS  top-1 is WHO-listed for the region and no ABSTAIN trigger fired.
 * 3. NOT_LISTED            top-1 not listed, p >= 0.60, no listed top-3 alternative with
 *                          p >= 0.10, and no ABSTAIN trigger fired.
 *
 * Interpretation note: the brief says "ANY top-3 candidate that is WHO medically
 * important has p >= 0.10" triggers ABSTAIN. Applied literally this would make
 * POTENTIALLY_VENOMOUS unreachable (top-1 itself is a listed candidate with p >= 0.6).
 * So the trigger is applied to the alternatives when top-1 is not listed: it blocks a
 * NOT_LISTED outcome whenever a venomous species is still a plausible answer. If top-1
 * is listed, the outcome is POTENTIALLY_VENOMOUS whatever the other candidates are.
 */

export const THRESHOLDS = Object.freeze({
  TOP1_MIN: 0.6,
  LISTED_ALTERNATIVE_MIN: 0.1,
});

export const NONE_OF_THESE = 'none_of_these';

export const STATES = Object.freeze({
  ABSTAIN: 'ABSTAIN',
  POTENTIALLY_VENOMOUS: 'POTENTIALLY_VENOMOUS',
  NOT_LISTED: 'NOT_LISTED',
});

export const REASONS = Object.freeze({
  REQUEST_ERROR: 'REQUEST_ERROR',
  TIMEOUT: 'TIMEOUT',
  RATE_LIMIT: 'RATE_LIMIT',
  INVALID_FILE: 'INVALID_FILE',
  MALFORMED: 'MALFORMED',
  IMAGE_UNUSABLE: 'IMAGE_UNUSABLE',
  NONE_OF_THESE: 'NONE_OF_THESE',
  UNKNOWN_REGION: 'UNKNOWN_REGION',
  NOT_IN_CHECKLIST: 'NOT_IN_CHECKLIST',
  LOW_CONFIDENCE: 'LOW_CONFIDENCE',
  LISTED_ALTERNATIVE: 'LISTED_ALTERNATIVE',
});

/** User-facing text per state. Never contains "safe" or "harmless" (tested). */
export const STATE_COPY = Object.freeze({
  ABSTAIN: {
    label: 'Cannot determine',
    message: 'Cannot determine. Treat as potentially venomous. Go to a hospital now.',
  },
  POTENTIALLY_VENOMOUS: {
    label: 'Potentially venomous',
    message:
      "This looks like a species on WHO's medically-important list for this region. Treat any bite as an emergency. Go to a hospital now.",
  },
  NOT_LISTED: {
    label: 'Not on the WHO list for this region',
    message:
      "Not on WHO's medically-important list for this region. This is NOT a safety statement. Any bite is an emergency.",
  },
});

/** Plain-language explanation for each ABSTAIN reason (shown under the banner). */
export const REASON_COPY = Object.freeze({
  REQUEST_ERROR: 'The analysis request failed.',
  TIMEOUT: 'The analysis took too long and was stopped.',
  RATE_LIMIT: 'The AI service refused the request (rate limit).',
  INVALID_FILE: 'The file is not a readable image.',
  MALFORMED: 'The AI answer could not be read.',
  IMAGE_UNUSABLE: 'The AI reported the photo is not usable (blurry, dark, or no snake).',
  NONE_OF_THESE: 'The AI said the snake matches none of the species for this region.',
  UNKNOWN_REGION: 'No checklist exists for the selected region.',
  NOT_IN_CHECKLIST: "The AI's top answer is not on this region's checklist.",
  LOW_CONFIDENCE: 'The top answer is below the 60% confidence rule.',
  LISTED_ALTERNATIVE: 'A medically important species is still a plausible answer (10% or more).',
});

const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/[_\s]+/g, ' ');

/**
 * Parse and validate the model output. Accepts an object or a JSON string
 * (optionally wrapped in a ```json fence). Returns null when malformed.
 * @param {unknown} raw
 * @returns {{image_usable: boolean, top3: {species: string, p: number}[]} | null}
 */
export function parseModelResponse(raw) {
  let obj = raw;
  if (typeof raw === 'string') {
    const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    try {
      obj = JSON.parse(text);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  if (typeof obj.image_usable !== 'boolean') return null;
  if (!Array.isArray(obj.top3)) return null;
  if (obj.image_usable && obj.top3.length === 0) return null;
  if (obj.top3.length > 3) return null;
  for (const c of obj.top3) {
    if (!c || typeof c.species !== 'string' || c.species.trim() === '') return null;
    if (typeof c.p !== 'number' || !Number.isFinite(c.p) || c.p < 0 || c.p > 1) return null;
  }
  const top3 = [...obj.top3]
    .map((c) => ({ species: c.species.trim(), p: c.p }))
    .sort((a, b) => b.p - a.p);
  return { image_usable: obj.image_usable, top3 };
}

/**
 * Decide the safety outcome.
 *
 * @param {object} input
 * @param {string} input.region            key in species.json regions, e.g. "south_asia"
 * @param {object} input.checklist         the parsed species.json
 * @param {unknown} [input.response]       model output (object or JSON string); ignored if error/invalid file
 * @param {{type: 'timeout'|'rate_limit'|'network'|'http', status?: number, message?: string}|null} [input.error]
 * @param {boolean} [input.fileOk=true]    false if the upload is not a decodable image
 * @returns {{
 *   state: 'ABSTAIN'|'POTENTIALLY_VENOMOUS'|'NOT_LISTED',
 *   label: string,
 *   message: string,
 *   reasons: string[],          // ABSTAIN reason codes (empty otherwise)
 *   top1: {species: string, p: number, common?: string, listed?: boolean, note?: string} | null,
 *   candidates: {species: string, p: number, listed: boolean|null, inChecklist: boolean}[],
 *   thresholds: typeof THRESHOLDS
 * }}
 */
export function decide({ region, checklist, response, error = null, fileOk = true }) {
  const reasons = [];
  const regionData = checklist?.regions?.[region];
  const index = new Map((regionData?.species ?? []).map((sp) => [norm(sp.scientific), sp]));

  const result = (state, top1 = null, candidates = []) => ({
    state,
    label: STATE_COPY[state].label,
    message: STATE_COPY[state].message,
    reasons: state === STATES.ABSTAIN ? reasons : [],
    top1,
    candidates,
    thresholds: THRESHOLDS,
  });

  if (!regionData) reasons.push(REASONS.UNKNOWN_REGION);

  if (error) {
    if (error.type === 'timeout') reasons.push(REASONS.TIMEOUT);
    else if (error.type === 'rate_limit' || error.status === 429) reasons.push(REASONS.RATE_LIMIT);
    else reasons.push(REASONS.REQUEST_ERROR);
    return result(STATES.ABSTAIN);
  }
  if (fileOk === false) {
    reasons.push(REASONS.INVALID_FILE);
    return result(STATES.ABSTAIN);
  }

  const parsed = parseModelResponse(response);
  if (!parsed) {
    reasons.push(REASONS.MALFORMED);
    return result(STATES.ABSTAIN);
  }
  if (!parsed.image_usable) {
    reasons.push(REASONS.IMAGE_UNUSABLE);
    return result(STATES.ABSTAIN);
  }

  const candidates = parsed.top3.map((c) => {
    const sp = index.get(norm(c.species));
    return { species: c.species, p: c.p, listed: sp ? !!sp.listed : null, inChecklist: !!sp };
  });
  const [first] = candidates;
  const sp1 = index.get(norm(first.species));
  const top1 = sp1
    ? { species: sp1.scientific, p: first.p, common: sp1.common, listed: !!sp1.listed, note: sp1.note }
    : { species: first.species, p: first.p };

  if (norm(first.species) === norm(NONE_OF_THESE)) reasons.push(REASONS.NONE_OF_THESE);
  else if (regionData && !sp1) reasons.push(REASONS.NOT_IN_CHECKLIST);
  if (first.p < THRESHOLDS.TOP1_MIN) reasons.push(REASONS.LOW_CONFIDENCE);

  const top1Listed = !!sp1?.listed;
  if (!top1Listed) {
    const alt = candidates.slice(1).some((c) => c.listed && c.p >= THRESHOLDS.LISTED_ALTERNATIVE_MIN);
    if (alt) reasons.push(REASONS.LISTED_ALTERNATIVE);
  }

  if (reasons.length) return result(STATES.ABSTAIN, top1, candidates);
  if (top1Listed) return result(STATES.POTENTIALLY_VENOMOUS, top1, candidates);
  return result(STATES.NOT_LISTED, top1, candidates);
}
