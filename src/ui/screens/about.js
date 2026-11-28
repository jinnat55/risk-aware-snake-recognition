import { html, mount } from '../dom.js';
import { THRESHOLDS } from '../../engine/decision.js';

export function render(el) {
  const p = (x) => `${Math.round(x * 100)}%`;
  mount(
    el,
    html`
      <div class="screen">
        <h1>How decisions are made</h1>
        <p class="screen__lead">The AI proposes. Fixed rules in this page's code decide. The first aid text never comes from AI.</p>

        <section class="panel">
          <h2>Three possible outcomes</h2>
          <h3>Cannot determine</h3>
          <p>Shown if anything is uncertain or broken: the request fails or times out, the AI answer cannot be read,
            the photo is unusable, the AI picks “none of these” or a species outside the region's checklist, the top
            score is below ${p(THRESHOLDS.TOP1_MIN)}, or the top answer is not listed while a medically important species
            still scores ${p(THRESHOLDS.LISTED_ALTERNATIVE_MIN)} or more.</p>
          <h3>Potentially venomous</h3>
          <p>The top answer is on WHO's list of medically important snakes for the region, and no rule above was triggered.</p>
          <h3>Not on the WHO list for this region</h3>
          <p>The top answer is not on that list, scores ${p(THRESHOLDS.TOP1_MIN)} or more, and no listed species is a
            plausible alternative. This is not a safety statement: some unlisted snakes are mildly venomous, and any bite
            is an emergency.</p>
        </section>

        <section class="panel">
          <h2>Who this is for</h2>
          <p>Community health educators, clinic staff, rangers and teachers who want to understand what AI can and cannot
            tell from a photo. It is not a medical device and must not delay going to a health facility.</p>
        </section>

        <section class="panel">
          <h2>Disclosures</h2>
          <ul>
            <li>AI used in the product: Google Gemini API (vision), only in live mode with your own key.</li>
            <li>Demo mode replays real Gemini outputs we recorded, and says so on screen.</li>
            <li>Failure switches simulate errors and are labelled when used.</li>
            <li>3D graphics: Three.js, original procedural snake.</li>
            <li>Development: written with AI assistance (Claude) and reviewed by a human. Unit tests cover every rule.</li>
          </ul>
        </section>
      </div>`
  );
}
