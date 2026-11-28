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

        <section class="panel" aria-labelledby="prelim-title">
          <div class="panel__title"><h2 id="prelim-title">Preliminary run</h2><span class="tag">Mixed models, flawed, shown for honesty</span></div>
          <ul>
            <li>With the regional checklist, the top answer was the right species for 37 of 56 photos (66%). Without it: 13 of 56 (23%).</li>
            <li>Using the raw top answer, 2 of 30 venomous snakes would have been called “not listed”.</li>
            <li>The cautious rules flagged all 30 of 30 venomous snakes, but also 12 of 26 (46%) not-listed snakes. That is the price of caution.</li>
            <li>8 wrong checklist answers came with a confidence of 0.8 or more. Confidence alone is not enough.</li>
          </ul>
          <p class="firstaid__source">This earlier run mixed several model versions and is not comparable with the final table above.</p>
        </section>

        <section class="panel" aria-labelledby="context-title">
          <h2 id="context-title">Context</h2>
          <p>In the SnakeCLEF 2024 challenge, the best Track 1 score was 83.6 against a baseline of 64.3, and results vary by region
            (India 81.16, Central America 91.01, Southern Africa about 75.8). Good, but not good enough to decide alone when a life may depend on it.</p>
        </section>
      </div>`
  );
}
