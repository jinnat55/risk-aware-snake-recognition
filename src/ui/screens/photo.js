import { html, mount } from '../dom.js';
import { store } from '../store.js';
import checklist from '../../data/species.json';
import demoCases from '../../data/demo_cases.json';
import { decide } from '../../engine/decision.js';

/**
 * Step 3: pick a recorded demo case or upload a photo (live mode, own Gemini key).
 * TODO(sonnet): wire demo replay + live Gemini call. See HANDOFF.md.
 * The failure toggles already work end-to-end through the real decision engine.
 */
export function render(el, { go }) {
  const s = store.get();
  if (!s.region) {
    mount(
      el,
      html`<div class="screen">
        <h1>Choose a region first</h1>
        <p class="screen__lead">The checklist depends on where the snake was seen.</p>
        <a class="btn btn--primary" href="#region">Choose region</a>
      </div>`
    );
    return;
  }
  const regionLabel = checklist.regions[s.region].label;
  const cases = demoCases.filter((c) => !c.region || c.region === s.region);

  mount(
    el,
    html`
      <div class="screen">
        <h1>Add a photo</h1>
        <p class="screen__lead">Region: ${regionLabel}. <a href="#region">Change</a></p>
        <div class="notice notice--warn"><p>Never approach a snake to take a photo. Use one taken from a distance.</p></div>

        <fieldset class="choices" aria-describedby="mode-hint">
          <legend class="sr-only">Mode</legend>
          <label class="choice">
            <input type="radio" name="mode" value="demo" ${s.mode === 'demo' ? 'checked' : ''} />
            <span class="choice__title">Demo mode</span>
            <span class="choice__meta">Replays real Gemini outputs we recorded. No key needed.</span>
          </label>
          <label class="choice">
            <input type="radio" name="mode" value="live" ${s.mode === 'live' ? 'checked' : ''} />
            <span class="choice__title">Live mode</span>
            <span class="choice__meta">Calls Gemini from your browser with your own API key.</span>
          </label>
        </fieldset>
        <p id="mode-hint" class="sr-only">Demo mode replays recorded results. Live mode needs your own Gemini API key.</p>

        <section data-panel="demo" ${s.mode === 'demo' ? '' : 'hidden'}>
          <h2>Recorded cases</h2>
          ${cases.length
            ? html`<fieldset class="choices">${cases.map(
                (c) => html`<label class="choice">
                  <input type="radio" name="case" value="${c.id}" />
                  <span class="choice__title">${c.title}</span>
                  <span class="choice__meta">${c.subtitle ?? ''}</span>
                </label>`
              )}</fieldset>`
            : html`<div class="empty"><p><strong>No recorded cases yet.</strong></p>
                <p>Recorded real model outputs will be listed here (src/data/demo_cases.json).</p></div>`}
        </section>

        <section data-panel="live" ${s.mode === 'live' ? '' : 'hidden'}>
          <h2>Your photo</h2>
          <label class="dropzone">
            <input class="sr-only" type="file" accept="image/jpeg,image/png,image/webp" data-file />
            <strong>Choose a photo</strong>
            <span class="hint">JPEG, PNG or WebP. It is sent only to Gemini and is not stored by us.</span>
          </label>
          <div class="field" style="margin-top: var(--s-5)">
            <label for="api-key">Gemini API key</label>
            <input id="api-key" type="password" autocomplete="off" spellcheck="false" data-key value="${s.apiKey}" />
            <p class="hint">Kept in this tab's memory only. Cleared when you reload. Free-tier keys may let Google use prompts.</p>
          </div>
        </section>

        <fieldset class="dev-toggles">
          <legend>Test a failure (simulated)</legend>
          <p class="hint">These switches fake a broken AI response to show what happens. They are labelled on the result.</p>
          <label class="switch"><input type="checkbox" data-sim="timeout" ${s.simulate.timeout ? 'checked' : ''} /> Simulate API timeout</label><br />
          <label class="switch"><input type="checkbox" data-sim="malformed" ${s.simulate.malformed ? 'checked' : ''} /> Simulate malformed AI answer</label>
        </fieldset>

        <p class="notice" data-status hidden></p>
        <div class="screen__actions">
          <button class="btn btn--primary btn--lg" type="button" data-analyze>Analyze photo</button>
        </div>
      </div>`
  );

  el.querySelectorAll('input[name="mode"]').forEach((r) =>
    r.addEventListener('change', () => {
      store.set({ mode: r.value });
      el.querySelector('[data-panel="demo"]').hidden = r.value !== 'demo';
      el.querySelector('[data-panel="live"]').hidden = r.value !== 'live';
    })
  );
  el.querySelector('[data-key]').addEventListener('input', (e) => store.set({ apiKey: e.target.value.trim() }));
  el.querySelectorAll('[data-sim]').forEach((cb) =>
    cb.addEventListener('change', () => store.set({ simulate: { ...store.get().simulate, [cb.dataset.sim]: cb.checked } }))
  );

  el.querySelector('[data-analyze]').addEventListener('click', () => {
    const { region, simulate } = store.get();
    if (simulate.timeout || simulate.malformed) {
      const decision = decide({
        region,
        checklist,
        error: simulate.timeout ? { type: 'timeout' } : null,
        response: simulate.malformed ? 'Sorry, I think this might be a cobra?' : null,
      });
      store.set({ decision, meta: { simulated: simulate.timeout ? 'timeout' : 'malformed' } });
      go('result');
      return;
    }
    // TODO(sonnet): demo mode -> look up selected case in demoCases, decide() on its recorded response.
    // TODO(sonnet): live mode -> validate file (fileOk), call gemini client with timeout, decide(), go('result').
    const status = el.querySelector('[data-status]');
    status.hidden = false;
    status.textContent = 'Analysis is not connected yet in this build. Use a failure switch to preview the abstain path.';
  });
}
