import { html, mount } from '../dom.js';
import { store } from '../store.js';
import checklist from '../../data/species.json';

/** Step 2: choose the region. The checklist (and the WHO list) depends on it. */
export function render(el, { go }) {
  const { region } = store.get();
  const regions = Object.entries(checklist.regions);
  mount(
    el,
    html`
      <div class="screen">
        <h1>Where was the snake seen?</h1>
        <p class="screen__lead">The AI only picks from species found in this region, and the WHO list differs by region.</p>
        <fieldset class="choices">
          <legend class="sr-only">Region</legend>
          ${regions.map(([key, r]) => {
            const listed = r.species.filter((s) => s.listed).length;
            return html`<label class="choice">
              <input type="radio" name="region" value="${key}" ${region === key ? 'checked' : ''} />
              <span class="choice__title">${r.label}</span>
              <span class="choice__meta">${r.species.length} species in this demo checklist, ${listed} medically important</span>
            </label>`;
          })}
        </fieldset>
        <details class="panel">
          <summary><strong>See the checklists</strong></summary>
          ${regions.map(
            ([, r]) => html`<h3>${r.label}</h3>
              <ul>${r.species.map(
                (s) => html`<li><em>${s.scientific}</em>, ${s.common}: ${s.listed ? 'medically important (WHO)' : 'not WHO-listed'}${s.note ? html`. ${s.note}` : ''}</li>`
              )}</ul>`
          )}
          <p class="firstaid__source">${checklist.source_note}</p>
        </details>
        <div class="screen__actions">
          <button class="btn btn--primary" type="button" data-next ${region ? '' : 'disabled'}>Continue to photo</button>
        </div>
      </div>`
  );
  const next = el.querySelector('[data-next]');
  el.querySelectorAll('input[name="region"]').forEach((input) =>
    input.addEventListener('change', () => {
      store.set({ region: input.value, decision: null });
      next.disabled = false;
    })
  );
  next.addEventListener('click', () => go('photo'));
}
