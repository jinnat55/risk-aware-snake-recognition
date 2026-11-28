import { html, mount, announce } from '../dom.js';
import { store } from '../store.js';
import checklist from '../../data/species.json';
import { decide, STATES, STATE_COPY } from '../../engine/decision.js';
import { outcomeBanner, candidatesTable } from '../components/outcome.js';
import { firstAid } from '../components/firstAid.js';
import { createSnake } from '../../three/snake.js';
import { PREVIEW_INPUTS } from '../fixtures.js';

/**
 * Step 4: the outcome. Order on the page is fixed: banner, first aid, then details.
 * Static first aid and the disclaimer appear in every state.
 */
export function render(el, { go }) {
  let snake = null;
  const { decision, meta, region } = store.get();

  function paint(d, info) {
    snake?.dispose();
    snake = null;
    const isPreview = info?.preview;
    mount(
      el,
      html`
        <div class="screen">
          <h1 class="sr-only">Result</h1>
          ${isPreview
            ? html`<div class="notice notice--warn"><p><strong>Layout preview.</strong> Sample input run through the real rules. Not a model result.</p></div>`
            : ''}
          ${info?.simulated
            ? html`<div class="notice notice--warn"><p><strong>Simulated failure (${info.simulated}).</strong> You turned this on to test the abstain path.</p></div>`
            : ''}
          ${outcomeBanner(d)}
          ${firstAid({ urgent: d.state === STATES.ABSTAIN })}
          <section class="panel" aria-labelledby="why-title">
            <div class="panel__title"><h2 id="why-title">What the AI proposed</h2><span class="tag">AI proposal, rules decide</span></div>
            ${d.candidates.length ? candidatesTable(d) : html`<p>No species shown. The tool stopped before using any AI answer.</p>`}
            <p class="firstaid__source">
              Rules: below ${Math.round(d.thresholds.TOP1_MIN * 100)}% top score, or a medically important species at
              ${Math.round(d.thresholds.LISTED_ALTERNATIVE_MIN * 100)}% or more when the top answer is not listed, gives “Cannot determine”.
              <a href="#about">How decisions are made</a>.
            </p>
            ${info?.model ? html`<p class="firstaid__source">Model: ${info.model}${info.modelVersion ? html` (${info.modelVersion})` : ''}${info.replay ? ', recorded output replayed' : ''}</p>` : ''}
          </section>
          <div class="screen__actions">
            ${d.state === STATES.ABSTAIN && info?.simulated ? html`<button class="btn btn--primary" type="button" data-retry>Retry</button>` : ''}
            <a class="btn btn--ghost" href="#photo">Try another photo</a>
          </div>
        </div>`
    );
    el.querySelector('[data-retry]')?.addEventListener('click', () => {
      // TODO(sonnet): re-run the last request (live/demo) with simulation off.
      store.set({ simulate: { timeout: false, malformed: false } });
      go('photo');
    });
    const slot = el.querySelector('[data-recoil-slot]');
    if (slot) {
      snake = createSnake(slot, { variant: 'compact', label: 'Snake recoiling. Decorative.' });
      setTimeout(() => snake?.recoil(), 120);
    }
    announce(`${d.label}. ${d.message}`);
  }

  if (decision) {
    paint(decision, meta);
  } else {
    mount(
      el,
      html`
        <div class="screen">
          <h1>No result yet</h1>
          <p class="screen__lead">Choose a region and add a photo to get a result.</p>
          <div class="screen__actions"><a class="btn btn--primary" href="${region ? '#photo' : '#region'}">Start a check</a></div>
          <hr style="border-color: var(--line); margin: var(--s-7) 0 var(--s-5)" />
          <h2>Preview the three outcomes</h2>
          <p>Sample inputs, run through the real rules, so you can see each screen. Not model results.</p>
          <div class="screen__actions">
            ${Object.keys(PREVIEW_INPUTS).map((k) => html`<button class="btn btn--ghost" type="button" data-preview="${k}">${STATE_COPY[k].label}</button>`)}
          </div>
        </div>`
    );
    el.querySelectorAll('[data-preview]').forEach((b) =>
      b.addEventListener('click', () => {
        const input = PREVIEW_INPUTS[b.dataset.preview];
        paint(decide({ ...input, checklist }), { preview: true });
      })
    );
  }
  return () => snake?.dispose();
}
