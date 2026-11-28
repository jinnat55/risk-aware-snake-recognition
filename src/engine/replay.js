/**
 * Demo-mode replay. A demo case holds REAL recorded model output; this module
 * only feeds it through decide(). Nothing is generated here.
 *
 * demo_cases.json entry:
 * { id, title, kind: 'ordinary1'|'ordinary2'|'repeat'|'demanding', region,
 *   image_url, credit, species_truth, listed_truth,
 *   recorded: {parsed, modelVersion, recordedAt}        // repeat: array of 2 such objects
 *   (optional per record: text, error) }
 */
import { decide } from './decision.js';

export function replayCase(demoCase, checklist) {
  const records = Array.isArray(demoCase.recorded) ? demoCase.recorded : [demoCase.recorded];
  const runs = records.map((r) => ({
    decision: decide({
      region: demoCase.region,
      checklist,
      response: r?.parsed ?? r?.text ?? null,
      error: r?.error ?? null,
    }),
    modelVersion: r?.modelVersion ?? null,
    recordedAt: r?.recordedAt ?? null,
  }));
  const first = runs[0].decision;
  const agree =
    runs.length > 1
      ? runs.every((r) => r.decision.state === first.state && (r.decision.top1?.species ?? null) === (first.top1?.species ?? null))
      : null;
  return { runs, agree };
}

export const KIND_LABEL = {
  ordinary1: 'Ordinary case 1',
  ordinary2: 'Ordinary case 2',
  repeat: 'Repeat case',
  demanding: 'Demanding case',
};
