import { html, mount, announce } from '../dom.js';
import { store } from '../store.js';
import checklist from '../../data/species.json';
import demoCases from '../../data/demo_cases.json';
import { runAnalysis } from '../analyze.js';
import { DEFAULT_MODEL } from '../../engine/gemini.js';
import { KIND_LABEL } from '../../engine/replay.js';

/**
 * Step 3: pick a recorded demo case (replay) or add a photo (live mode, own Gemini key).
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
  const cases = demoCases.filter((c) => c.region === s.region);
  if (s.caseId && !cases.some((c) => c.id === s.caseId)) store.set({ caseId: null });

  mount(
    el,
    html`
      <div class="screen">
        <h1>Add a photo</h1>
        <p class="screen__lead">Region: ${regionLabel}. <a href="#region">Change</a></p>
        <div class="notice notice--warn"><p>Never approach a snake to take a photo. Use one taken from a distance.</p></div>

        <fieldset class="choices">
          <legend class="sr-only">Mode</legend>
          <label class="choice">
            <input type="radio" name="mode" value="demo" ${s.mode === 'demo' ? 'checked' : ''} />
            <span class="choice__title">Demo mode</span>
            <span class="choice__meta">Replays real Gemini outputs we recorded earlier. Not live. No key needed.</span>
          </label>
          <label class="choice">
            <input type="radio" name="mode" value="live" ${s.mode === 'live' ? 'checked' : ''} />
            <span class="choice__title">Live mode</span>
            <span class="choice__meta">Calls Gemini from your browser with your own API key.</span>
          </label>
        </fieldset>

        <section data-panel="demo" ${s.mode === 'demo' ? '' : 'hidden'} aria-labelledby="demo-h">
          <h2 id="demo-h">Recorded cases</h2>
          ${cases.length
            ? html`<fieldset class="choices"><legend class="sr-only">Recorded case</legend>${cases.map(
                (c) => html`<label class="choice">
                  <input type="radio" name="case" value="${c.id}" ${s.caseId === c.id ? 'checked' : ''} />
                  <span class="choice__title">${c.title}</span>
                  <span class="choice__meta">${KIND_LABEL[c.kind] ?? c.kind}. Recorded real model output.</span>
                </label>`
              )}</fieldset>`
            : html`<div class="empty"><p><strong>No recorded demo cases for this region yet.</strong></p>
                <p>Recorded real model outputs appear here after the benchmark has run (src/data/demo_cases.json). You can still try Live mode with your own key, or use a labelled failure test below.</p></div>`}
        </section>

        <section data-panel="live" ${s.mode === 'live' ? '' : 'hidden'} aria-labelledby="live-h">
          <h2 id="live-h">Your photo</h2>
          <label class="dropzone" data-drop>
            <input class="sr-only" type="file" data-file />
            <strong>Choose or drop a photo</strong>
            <span class="hint">Any file is accepted for checking: a non-image or broken file is refused and gives “Cannot determine”. Max 8 MB. Resized to 768 px in your browser before sending.</span>
          </label>
          <p><label class="btn btn--ghost" style="cursor:pointer">Use camera
            <input class="sr-only" type="file" accept="image/*" capture="environment" data-camera /></label></p>
          <div class="photo-preview" data-preview hidden>
            <img alt="Your selected photo" />
            <p data-file-name></p>
          </div>

          <div class="panel keypanel">
            <div class="field">
              <label for="api-key">Your Gemini API key</label>
              <input id="api-key" type="password" autocomplete="off" spellcheck="false" data-key value="${s.apiKey}" />
            </div>
            <div class="field">
              <label for="model-id">Model</label>
              <input id="model-id" type="text" autocomplete="off" spellcheck="false" data-model value="${s.model || DEFAULT_MODEL}" />
              <p class="hint">Default ${DEFAULT_MODEL}. The model id is shown on every result.</p>
            </div>
            <p class="privacy-note"><strong>Privacy.</strong> Your key stays in this tab's memory only. It is never saved, logged or sent anywhere except Google's Gemini API, and it is gone when you reload.
              We store nothing: no photos, no results, no server. If your key is on Gemini's free tier, Google may use prompts and photos to improve its products. Use a paid key or a photo you do not mind sharing.</p>
          </div>
        </section>

        <fieldset class="dev-toggles">
          <legend>Simulate failure (test only)</legend>
          <p class="hint">Fakes a broken AI response to show the abstain path. The result is labelled “Simulated failure”.</p>
          <label class="switch"><input type="checkbox" data-sim="timeout" ${s.simulate.timeout ? 'checked' : ''} /> Simulate API timeout</label><br />
          <label class="switch"><input type="checkbox" data-sim="rate_limit" ${s.simulate.rate_limit ? 'checked' : ''} /> Simulate rate limit (HTTP 429)</label><br />
          <label class="switch"><input type="checkbox" data-sim="malformed" ${s.simulate.malformed ? 'checked' : ''} /> Simulate malformed AI answer</label>
        </fieldset>

        <p class="notice notice--danger" data-error role="alert" hidden></p>
        <p class="notice" data-status role="status" hidden></p>
        <div class="screen__actions">
          <button class="btn btn--primary btn--lg" type="button" data-analyze>Analyze photo</button>
        </div>
      </div>`
  );

  const $ = (q) => el.querySelector(q);
  const err = $('[data-error]');
  const status = $('[data-status]');
  const showErr = (m) => {
    err.textContent = m;
    err.hidden = !m;
    if (m) err.scrollIntoView({ block: 'nearest' });
  };

  el.querySelectorAll('input[name="mode"]').forEach((r) =>
    r.addEventListener('change', () => {
      store.set({ mode: r.value });
      $('[data-panel="demo"]').hidden = r.value !== 'demo';
      $('[data-panel="live"]').hidden = r.value !== 'live';
      showErr('');
    })
  );
  el.querySelectorAll('input[name="case"]').forEach((r) => r.addEventListener('change', () => store.set({ caseId: r.value })));
  $('[data-key]').addEventListener('input', (e) => store.set({ apiKey: e.target.value.trim() }));
  $('[data-model]').addEventListener('input', (e) => store.set({ model: e.target.value.trim() || DEFAULT_MODEL }));
  el.querySelectorAll('[data-sim]').forEach((cb) =>
    cb.addEventListener('change', () => store.set({ simulate: { ...store.get().simulate, [cb.dataset.sim]: cb.checked } }))
  );

  function setFile(file) {
    if (!file) return;
    const old = store.get().photo;
    if (old?.url) URL.revokeObjectURL(old.url);
    store.set({ photo: { file, url: URL.createObjectURL(file) } });
    const prev = $('[data-preview]');
    prev.hidden = false;
    prev.querySelector('img').src = store.get().photo.url;
    prev.querySelector('[data-file-name]').textContent = `${file.name || 'camera photo'} (${Math.round(file.size / 1024)} KB)`;
    showErr('');
  }
  if (s.photo) setFile(s.photo.file);
  $('[data-file]').addEventListener('change', (e) => setFile(e.target.files[0]));
  $('[data-camera]').addEventListener('change', (e) => setFile(e.target.files[0]));
  const drop = $('[data-drop]');
  ['dragenter', 'dragover'].forEach((ev) =>
    drop.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.dataset.drag = 'true';
    })
  );
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => (drop.dataset.drag = 'false')));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    setFile(e.dataTransfer?.files?.[0]);
  });

  $('[data-analyze]').addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const st = store.get();
    const simulating = Object.values(st.simulate).some(Boolean);
    showErr('');
    const demoCase = st.mode === 'demo' && st.caseId && cases.some((c) => c.id === st.caseId);
    if (demoCase) {
      store.set({ lastRun: { type: 'demo', caseId: st.caseId } });
    } else if (simulating || st.mode === 'live') {
      // The key is checked after the file: an invalid file is refused (Failure A) even without a key.
      if (!simulating && !st.photo) return showErr('Choose a photo first.');
      store.set({ lastRun: { type: 'live' } });
    } else {
      return showErr(cases.length ? 'Choose a recorded case first.' : 'No recorded cases yet. Switch to Live mode or use a failure test.');
    }
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    btn.textContent = 'Analyzing…';
    status.hidden = false;
    status.textContent = 'Analyzing photo. This can take up to a minute. Static first aid is on the next screen and in the footer.';
    announce('Analyzing photo');
    try {
      await runAnalysis();
      go('result');
    } catch (e) {
      showErr(e.message || 'Something went wrong.');
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      btn.textContent = 'Analyze photo';
      status.hidden = true;
    }
  });
}
