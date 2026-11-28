import { html, mount } from '../dom.js';
import results from '../../data/eval_results.json';

/**
 * Evaluation view. Reads src/data/eval_results.json (schema in HANDOFF.md).
 * TODO(sonnet): per-region rows + overall row, model + modelVersion + date caption.
 */
const COLS = [
  ['region', 'Region'],
  ['condition', 'Condition'],
  ['species_top1', 'Species top-1'],
  ['genus_top1', 'Genus top-1'],
  ['abstain_rate', 'Abstained'],
  ['venomous_flagged', 'Venomous flagged'],
  ['not_listed_flagged', 'Not-listed flagged'],
  ['confident_wrong', 'Confident wrong (p ≥ 0.8)'],
  ['repeat_agreement', 'Repeat agreement'],
];

const fmt = (v) => (v == null ? '–' : typeof v === 'number' && v <= 1 && !Number.isInteger(v) ? `${Math.round(v * 100)}%` : String(v));

export function render(el) {
  mount(
    el,
    html`
      <div class="screen screen--wide">
        <h1>How well does it work?</h1>
        <p class="screen__lead">Measured on a small, fixed set of photos. Read the limits before the numbers.</p>

        <section class="panel limits" aria-labelledby="limits-title">
          <h2 id="limits-title">Limits</h2>
          <ul>
            <li>Small test: 56 photos across 3 regions (TODO: confirm species count, see HANDOFF).</li>
            <li>Clean, research-grade iNaturalist photos. Real field photos are harder.</li>
            <li>Closed set of 20 species. Real regions have many more.</li>
            <li>This is not clinical validation.</li>
            <li>The AI's confidence numbers are not calibrated probabilities.</li>
          </ul>
        </section>

        <section class="panel" aria-labelledby="final-title">
          <div class="panel__title"><h2 id="final-title">Final run</h2><span class="tag">gemini-3.8-flash, temperature 0</span></div>
          ${results.length
            ? html`<div class="table-wrap"><table class="eval-table">
                <thead><tr>${COLS.map(([, label]) => html`<th scope="col">${label}</th>`)}</tr></thead>
                <tbody>${results.map((row) => html`<tr>${COLS.map(([k]) => html`<td>${fmt(row[k])}</td>`)}</tr>`)}</tbody>
              </table></div>`
            : html`<div class="empty"><p><strong>Final results are being added.</strong></p>
                <p>The table will show, per region: species and genus accuracy, how often the tool abstained, how many
                venomous snakes were flagged (out of 30), how many not-listed snakes were flagged (out of 26), confident
                wrong answers, and agreement across repeat runs.</p></div>`}
        </section>

        <section class="panel" aria-labelledby="prelim-title">
          <div class="panel__title"><h2 id="prelim-title">Preliminary run</h2><span class="tag">Mixed models, flawed, shown for honesty</span></div>
          <ul>
            <li>With the regional checklist, the top answer was the right species for 37 of 56 photos (66%). Without it: 13 of 56 (23%).</li>
            <li>Using the raw top answer, 2 of 30 venomous snakes would have been called “not listed”.</li>
            <li>The cautious rules flagged all 30 of 30 venomous snakes, but also 12 of 26 (46%) not-listed snakes. That is the price of caution.</li>
            <li>8 wrong checklist answers came with a confidence of 0.8 or more. Confidence alone is not enough.</li>
          </ul>
        </section>

        <section class="panel" aria-labelledby="context-title">
          <h2 id="context-title">Context</h2>
          <p>Even the best systems in the SnakeCLEF 2024 challenge (83.6 on Track 1) vary by region, from about 76 in
            Southern Africa to 91 in Central America. Good, but not good enough to decide alone when a life may depend on it.</p>
        </section>
      </div>`
  );
}
