/**
 * Outcome banner for a decide() result. The visual weight is deliberate:
 * ABSTAIN is the largest and reddest thing on the page. Emerald is never used
 * for an outcome, so nothing reads as "all clear".
 */
import { html } from '../dom.js';
import { REASON_COPY, STATES } from '../../engine/decision.js';

const CLASS = {
  [STATES.ABSTAIN]: 'outcome--abstain',
  [STATES.POTENTIALLY_VENOMOUS]: 'outcome--venomous',
  [STATES.NOT_LISTED]: 'outcome--not-listed',
};

const pct = (p) => `${Math.round(p * 100)}%`;

/** @param {ReturnType<import('../../engine/decision.js').decide>} d */
export function outcomeBanner(d) {
  const abstain = d.state === STATES.ABSTAIN;
  // The label is already the headline; do not repeat it at the start of the message.
  const message = d.message.startsWith(`${d.label}.`) ? d.message.slice(d.label.length + 1).trim() : d.message;
  return html`
    <section class="outcome ${CLASS[d.state]} is-new" role="alert" aria-labelledby="outcome-label">
      <div>
        <p class="outcome__label" id="outcome-label">${d.label}</p>
        <p class="outcome__message">${message}</p>
        ${abstain && d.reasons.length
          ? html`<ul class="reasons" aria-label="Why the tool did not decide">
              ${d.reasons.map((r) => html`<li>${REASON_COPY[r] ?? r}</li>`)}
            </ul>`
          : ''}
        ${!abstain && d.top1
          ? html`<p class="outcome__detail">
              Most likely: <strong>${d.top1.common ?? d.top1.species}</strong>
              (<em>${d.top1.species}</em>), model score ${pct(d.top1.p)}.
              ${d.top1.note ? html`<br />${d.top1.note}` : ''}
            </p>`
          : ''}
      </div>
      ${abstain ? html`<div class="outcome__recoil scene-stage" data-recoil-slot aria-hidden="true"></div>` : ''}
    </section>`;
}

/** Candidate table: what the model proposed, and which are WHO-listed for the region. */
export function candidatesTable(d) {
  if (!d.candidates?.length) return '';
  return html`
    <table class="candidates">
      <caption class="sr-only">Model candidates</caption>
      <thead><tr><th scope="col">Model proposal</th><th scope="col">Score</th><th scope="col">WHO list (this region)</th></tr></thead>
      <tbody>
        ${d.candidates.map(
          (c) => html`<tr>
            <td><em>${c.species}</em>${c.inChecklist ? '' : html` <span class="tag">not on checklist</span>`}</td>
            <td>
              <div class="bar ${c.listed ? 'bar--listed' : ''}" role="img" aria-label="${pct(c.p)}"><span style="width:${pct(c.p)}"></span></div>
              ${pct(c.p)}
            </td>
            <td>${c.listed === null ? 'Unknown' : c.listed ? 'Medically important' : 'Not listed'}</td>
          </tr>`
        )}
      </tbody>
    </table>
    <p class="firstaid__source">Scores are the model's own numbers. They are not calibrated probabilities.</p>`;
}
