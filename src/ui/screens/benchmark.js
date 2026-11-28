import { html, mount, announce } from '../dom.js';
import { store } from '../store.js';
import checklist from '../../data/species.json';
import { BenchmarkRunner } from '../../eval/runner.js';
import { buildEvalResults, suggestDemoCases } from '../../eval/results.js';
import { THROTTLE_MS } from '../../eval/config.js';
import { fullReport } from '../components/evalView.js';
import { DEFAULT_MODEL } from '../../engine/gemini.js';
import { saveProgress, loadProgress, clearProgress } from '../../eval/persist.js';

let runner = null; // lives in memory for the whole page session
let restored = false; // true when the state came from this browser's autosave

// Warn before closing the tab mid-run (progress is autosaved, but the in-flight call is lost).
window.addEventListener('beforeunload', (e) => {
  if (runner && (runner.state.status === 'running' || runner.state.status === 'discovering')) {
    e.preventDefault();
    e.returnValue = '';
  }
});

function download(name, obj) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Reproducible evaluation, run in the browser with the user's own key. */
export function render(el) {
  const s = store.get();
  mount(
    el,
    html`
      <div class="screen screen--wide">
        <h1>Run the benchmark</h1>
        <p class="screen__lead">Reproduce the evaluation yourself with your own Gemini key. It takes about 10 minutes and about 120 model calls.</p>
        <div class="notice"><p>For each of up to 30 test species (10 per region; species with no usable CC photo are skipped) it looks up up to 2 CC-licensed iNaturalist photos on GBIF
          (sorted by GBIF key, distinct observers), then asks the model twice per photo (open question and regional checklist) at temperature 0,
          one call at least ${THROTTLE_MS / 1000} s after the previous one, plus a repeat run on 6 photos. Your key stays in this tab's memory.
          Free-tier Gemini may use prompts. Nothing is sent to us. Progress (model answers and photo credits, never your key or the photos)
          is saved in this browser so a reload can resume; “Clear saved progress” removes it.</p></div>
        <p class="notice notice--warn" data-restored hidden>Restored saved progress from this browser. Enter your key and press Resume.</p>

        <section class="panel keypanel" aria-labelledby="bk-h">
          <h2 id="bk-h">Setup</h2>
          <div class="field"><label for="bk-key">Your Gemini API key</label>
            <input id="bk-key" type="password" autocomplete="off" spellcheck="false" data-key value="${s.apiKey}" /></div>
          <div class="field"><label for="bk-model">Model id</label>
            <input id="bk-model" type="text" autocomplete="off" spellcheck="false" data-model value="${s.model || DEFAULT_MODEL}" /></div>
          <div class="screen__actions">
            <button class="btn btn--primary" type="button" data-start>Start</button>
            <button class="btn btn--ghost" type="button" data-pause disabled>Pause</button>
            <label class="btn btn--ghost" style="cursor:pointer">Load saved state (JSON)
              <input class="sr-only" type="file" accept="application/json,.json" data-load /></label>
          </div>
          <p class="notice notice--danger" role="alert" data-error hidden></p>
        </section>

        <section class="panel" aria-labelledby="pr-h">
          <h2 id="pr-h">Progress</h2>
          <div class="progress" role="progressbar" aria-label="Benchmark progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-bar><span style="width:0%"></span></div>
          <p data-progress role="status">Not started.</p>
          <p class="notice notice--warn" data-notice hidden></p>
          <p class="hint" data-failed hidden></p>
          <div class="screen__actions">
            <button class="btn btn--ghost" type="button" data-retry-failed hidden>Retry failed calls</button>
            <button class="btn btn--ghost" type="button" data-clear>Clear saved progress</button>
          </div>
          <div class="screen__actions">
            <button class="btn btn--ghost" type="button" data-dl-state disabled>Download state (JSON)</button>
            <button class="btn btn--ghost" type="button" data-dl-results disabled>Download eval_results.json</button>
            <button class="btn btn--ghost" type="button" data-dl-demo disabled>Download demo_cases draft</button>
          </div>
        </section>
        <div data-report></div>
      </div>`
  );
  const $ = (q) => el.querySelector(q);
  const err = $('[data-error]');
  let lastStatus = '';

  function paint(state) {
    const prog = runner.progress();
    const total = prog.species.total + prog.calls.total;
    const done = prog.species.done + prog.calls.done;
    const pctDone = total ? Math.round((100 * done) / total) : 0;
    $('[data-bar] span').style.width = `${pctDone}%`;
    $('[data-bar]').setAttribute('aria-valuenow', String(pctDone));
    const text = {
      idle: 'Not started.',
      discovering: `Finding photos on GBIF: ${prog.species.done}/${prog.species.total} species. ${state.current}`,
      running: `Model calls: ${prog.calls.done}/${prog.calls.total}. ${state.current}. About ${Math.ceil(prog.etaSeconds / 60)} min left.`,
      paused: `Paused. Species ${prog.species.done}/${prog.species.total}, calls ${prog.calls.done}/${prog.calls.total}. Press Resume to continue.`,
      done: `Finished: ${prog.calls.done} calls on ${state.images.length} photos${prog.calls.failed ? `, ${prog.calls.failed} failed` : ''}. Results below.`,
    }[state.status];
    const active = state.status === 'discovering' || state.status === 'running';
    $('[data-progress]').textContent = text;
    const notice = $('[data-notice]');
    notice.textContent = state.notice || '';
    notice.hidden = !state.notice;
    const failedEl = $('[data-failed]');
    failedEl.hidden = !prog.calls.failed;
    failedEl.textContent = prog.calls.failed
      ? `${prog.calls.failed} calls failed for network, timeout or photo-download reasons (for example the photo host refused the download). They are left out of the numbers, not counted as model errors. You can retry them.`
      : '';
    $('[data-retry-failed]').hidden = !(prog.calls.failed && !active);
    if (state.status !== 'idle') saveProgress(state);
    $('[data-pause]').disabled = !active;
    $('[data-start]').disabled = active || state.status === 'done';
    $('[data-start]').textContent = state.status === 'paused' ? 'Resume' : 'Start';
    const has = state.images.length > 0 || state.species.some((x) => x.discovered);
    $('[data-dl-state]').disabled = !has;
    $('[data-dl-results]').disabled = !state.calls.some((c) => c.status === 'done');
    $('[data-dl-demo]').disabled = state.status !== 'done';
    if (state.status !== lastStatus && (state.status === 'done' || state.status === 'paused')) announce(text);
    if (state.status === 'done' && lastStatus !== 'done') {
      const res = buildEvalResults(state, checklist);
      mount($('[data-report]'), html`<h2>Your results</h2>${fullReport(res)}`);
    }
    lastStatus = state.status;
  }

  function ensureRunner() {
    const { apiKey, model } = store.get();
    if (!runner) runner = new BenchmarkRunner({ apiKey, model, checklist, onUpdate: paint });
    else {
      runner.apiKey = apiKey;
      runner.model = model;
      runner.state.model = model;
      runner.onUpdate = paint;
    }
    return runner;
  }

  $('[data-key]').addEventListener('input', (e) => store.set({ apiKey: e.target.value.trim() }));
  $('[data-model]').addEventListener('input', (e) => store.set({ model: e.target.value.trim() || DEFAULT_MODEL }));
  $('[data-start]').addEventListener('click', () => {
    err.hidden = true;
    if (!store.get().apiKey) {
      err.textContent = 'Enter your Gemini API key first.';
      err.hidden = false;
      return;
    }
    ensureRunner().resume().catch((e) => {
      err.textContent = `Stopped: ${e.message}`;
      err.hidden = false;
    });
  });
  $('[data-pause]').addEventListener('click', () => runner?.pause());
  $('[data-retry-failed]').addEventListener('click', () => {
    if (!store.get().apiKey) {
      err.textContent = 'Enter your Gemini API key first.';
      err.hidden = false;
      return;
    }
    err.hidden = true;
    ensureRunner();
    lastStatus = '';
    runner.retryFailed().catch((e) => {
      err.textContent = `Stopped: ${e.message}`;
      err.hidden = false;
    });
  });
  $('[data-clear]').addEventListener('click', () => {
    if (runner && (runner.state.status === 'running' || runner.state.status === 'discovering')) runner.pause();
    clearProgress();
    runner = null;
    restored = false;
    render(el);
  });
  $('[data-dl-state]').addEventListener('click', () => download('benchmark_state.json', runner.snapshot()));
  $('[data-dl-results]').addEventListener('click', () => download('eval_results.json', buildEvalResults(runner.state, checklist)));
  $('[data-dl-demo]').addEventListener('click', () => download('demo_cases_draft.json', suggestDemoCases(buildEvalResults(runner.state, checklist), checklist)));
  $('[data-load]').addEventListener('change', async (e) => {
    try {
      const snap = JSON.parse(await e.target.files[0].text());
      ensureRunner().load(snap);
      err.hidden = true;
    } catch (ex) {
      err.textContent = ex.message || 'Could not read that file.';
      err.hidden = false;
    }
  });
  if (!runner) {
    const saved = loadProgress();
    if (saved) {
      try {
        runner = new BenchmarkRunner({ apiKey: '', model: saved.model || DEFAULT_MODEL, checklist, onUpdate: () => {} });
        runner.load(saved);
        store.set({ model: runner.model });
        $('[data-model]').value = runner.model;
        restored = true;
      } catch {
        clearProgress();
        runner = null;
      }
    }
  }
  $('[data-restored]').hidden = !(restored && runner && runner.state.status !== 'done');
  if (runner) {
    runner.onUpdate = paint;
    lastStatus = '';
    paint(runner.state);
  }
}
