import { html, mount } from '../dom.js';
import results from '../../data/eval_results.json';
import { fullReport, limitsBox } from '../components/evalView.js';

/** Evaluation screen. Reads src/data/eval_results.json (format in HANDOFF.md). */
export function render(el) {
  const has = results && Array.isArray(results.images) && results.images.length > 0;
  mount(
    el,
    html`
      <div class="screen screen--wide">
        <h1>How well does it work?</h1>
        <p class="screen__lead">Measured on a small, fixed set of photos. Read the limits before the numbers.</p>
        ${has
          ? fullReport(results)
          : html`${limitsBox(null)}
            <section class="panel" aria-labelledby="final-title">
              <h2 id="final-title">Results</h2>
              <div class="empty"><p><strong>Final results are being added.</strong></p>
                <p>No evaluation data is bundled in this build yet. The table will show, per region and overall: species and genus accuracy
                with and without the regional checklist, how many venomous photos were flagged, how many not-listed photos were flagged,
                how often the tool abstained, confident wrong answers, and agreement across repeat runs. You can reproduce it yourself with
                your own key on the <a href="#benchmark">Run benchmark</a> screen.</p></div>
            </section>`}

        ${has ? plainWords(results.metrics.overall) : ''}

        <section class="panel" aria-labelledby="context-title">
          <h2 id="context-title">Context</h2>
          <p>In the SnakeCLEF 2024 challenge, the best Track 1 score was 83.6 against a baseline of 64.3, and results vary by region
            (India 81.16, Central America 91.01, Southern Africa about 75.8). Good, but not good enough to decide alone when a life may depend on it.</p>
        </section>
      </div>`
  );
}

const pct = (k, n) => `${k} of ${n} (${Math.round((100 * k) / n)}%)`;

/** Plain-language reading of the overall numbers, computed from the bundled results (never hand-typed). */
function plainWords(o) {
  const c = o.species_top1.checklist, op = o.species_top1.open, vf = o.venomous_flagged, nf = o.not_listed_flagged;
  return html`<section class="panel" aria-labelledby="plain-title">
    <div class="panel__title"><h2 id="plain-title">In plain words</h2></div>
    <ul>
      <li>With the regional checklist, the top answer was the right species for ${pct(c.k, c.n)} photos. Without it: ${pct(op.k, op.n)}.</li>
      <li>Using only the model's top answer, ${o.raw_top1_venomous_called_not_listed.k} of ${o.raw_top1_venomous_called_not_listed.n} venomous snakes would have been called “not listed”. With our rules, ${vf.n - vf.k} of ${vf.n} were.</li>
      <li>The price of caution: ${o.abstain.k} of ${o.n_images} photos got “Cannot determine”, and ${nf.k} of ${nf.n} not-listed snakes were flagged.</li>
      <li>${o.confident_wrong.checklist.k} of ${o.n_images} checklist answers were wrong while the model was 0.8 or more confident, so confidence alone is not enough.</li>
    </ul>
  </section>`;
}
