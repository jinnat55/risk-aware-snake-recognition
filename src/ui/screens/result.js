import { html, mount, announce } from '../dom.js';
import { store } from '../store.js';
import { STATES } from '../../engine/decision.js';
import { outcomeBanner, candidatesTable } from '../components/outcome.js';
import { firstAid } from '../components/firstAid.js';
import { mountSnake } from '../../three/lazy.js';
import { runAnalysis } from '../analyze.js';
import { KIND_LABEL } from '../../engine/replay.js';

const pct = (p) => `${Math.round(p * 100)}%`;

function photoFigure(photo) {
  if (!photo?.url) return '';
  return html`<figure class="result-photo" data-photo>
    <img src="${photo.url}" alt="The photo that was analyzed" loading="lazy" referrerpolicy="no-referrer" />
    <figcaption>${photo.credit}</figcaption>
  </figure>`;
}

function runCard(r, i) {
  const d = r.decision;
  return html`<div class="run-card run-card--${d.state.toLowerCase()}">
    <h3>Run ${i + 1}</h3>
    <p class="run-card__state">${d.label}</p>
    <p>Top answer: ${d.top1 ? html`<em>${d.top1.species}</em> (${pct(d.top1.p)})` : 'none'}</p>
    <p class="firstaid__source">${r.modelVersion ?? 'model version not recorded'}${r.recordedAt ? `, recorded ${r.recordedAt}` : ''}</p>
  </div>`;
}

/**
 * Step 4: the outcome. Order on the page is fixed: banner (first thing seen), where the answer came from
 * (replay / simulated / refused file), first aid, then details.
 * Static first aid and the disclaimer appear in every state.
 */
export function render(el, { go }) {
  let snake = null;
  const { decision, meta, region } = store.get();

  function paint(d, info) {
    snake?.dispose();
    snake = null;
    mount(
      el,
      html`
        <div class="screen">
          <h1 class="sr-only">Result</h1>
          ${outcomeBanner(d)}
          ${info?.replay
            ? html`<div class="notice notice--warn notice--provenance"><p><strong>Recorded real model output (replay), not live.</strong>
                This is what ${info.model ?? 'the model'} returned when we ran this photo earlier${info.recordedAt ? ` (${info.recordedAt})` : ''}.
                ${info.caseInfo ? html`Case: ${info.caseInfo.title} (${KIND_LABEL[info.caseInfo.kind] ?? info.caseInfo.kind}).` : ''}</p></div>`
            : ''}
          ${info?.simulated
            ? html`<div class="notice notice--warn notice--provenance"><p><strong>Simulated failure (${info.simulated}).</strong> You turned this on to test the abstain path. No AI answer was used.</p></div>`
            : ''}
          ${info?.invalidReason
            ? html`<div class="notice notice--warn notice--provenance"><p><strong>The file was refused.</strong> ${info.invalidReason} No species is shown.</p></div>`
            : ''}
          ${firstAid({ urgent: d.state === STATES.ABSTAIN })}
          ${photoFigure(info?.photo)}
          ${info?.runs?.length > 1
            ? html`<section class="panel" aria-labelledby="rep-h">
                <div class="panel__title"><h2 id="rep-h">Same photo, two recorded runs</h2>
                  <span class="tag">${info.agree ? 'Runs agree' : 'Runs differ'}</span></div>
                <div class="run-compare">${info.runs.map(runCard)}</div>
                <p><strong>${info.agree ? 'Both runs gave the same outcome and the same top answer.' : 'The two runs did not give the same outcome or top answer. This is why the rules abstain when unsure.'}</strong></p>
              </section>`
            : ''}
          <section class="panel" aria-labelledby="why-title">
            <div class="panel__title"><h2 id="why-title">What the AI proposed</h2><span class="tag">AI proposal, rules decide</span></div>
            ${d.candidates.length ? candidatesTable(d) : html`<p>No species shown. The tool stopped before using any AI answer.</p>`}
            ${info?.caseInfo
              ? html`<p class="firstaid__source">Reference label for this photo (iNaturalist research-grade identification): <em>${info.caseInfo.species_truth}</em>.</p>`
              : ''}
            <p class="firstaid__source">
              Rules: below ${Math.round(d.thresholds.TOP1_MIN * 100)}% top score, or a medically important species at
              ${Math.round(d.thresholds.LISTED_ALTERNATIVE_MIN * 100)}% or more when the top answer is not listed, gives “Cannot determine”.
              <a href="#about">How decisions are made</a>.
            </p>
            ${info?.model && !info.simulated && !info.invalidReason
              ? html`<p class="firstaid__source">Model: ${info.model}${info.modelVersion ? html` (version reported: ${info.modelVersion})` : ''}${info.replay ? ', recorded output replayed' : ', live call'}${info.errorType ? html`. Request problem: ${info.errorType}.` : ''}</p>`
              : ''}
          </section>
          <div class="screen__actions">
            ${d.state === STATES.ABSTAIN ? html`<button class="btn btn--primary" type="button" data-retry>Retry</button>` : ''}
            <a class="btn btn--ghost" href="#photo">Try another photo</a>
          </div>
        </div>`
    );
    const img = el.querySelector('[data-photo] img');
    img?.addEventListener('error', () => {
      const fig = img.closest('figure');
      fig.classList.add('result-photo--missing');
      img.replaceWith(Object.assign(document.createElement('p'), { textContent: 'The photo could not be loaded (offline or removed). The recorded result above is unaffected.' }));
    });
    el.querySelector('[data-retry]')?.addEventListener('click', retry);
    const slot = el.querySelector('[data-recoil-slot]');
    if (slot) {
      snake = mountSnake(slot, { variant: 'compact', label: 'The small snake calmly slides back behind a leaf. Decorative.' });
      setTimeout(() => snake?.recoil(), 120);
    }
    announce(`${d.label}. ${d.message}`);
  }

  async function retry() {
    const st = store.get();
    if (!st.lastRun) return go('photo');
    // Retry means: run the same request again, for real (simulation off).
    store.set({ simulate: { timeout: false, malformed: false, rate_limit: false } });
    const needsPhoto = st.lastRun.type === 'live' && (!st.photo || !st.apiKey);
    if (needsPhoto) return go('photo');
    snake?.dispose();
    snake = null;
    mount(el, html`<div class="screen"><h1 class="sr-only">Result</h1>
      <div class="notice" role="status"><p><span class="spinner" aria-hidden="true"></span> Analyzing photo again…</p></div>
      ${firstAid({ urgent: true })}</div>`);
    announce('Analyzing photo again');
    try {
      await runAnalysis();
    } catch {
      return go('photo');
    }
    paint(store.get().decision, store.get().meta);
  }

  if (decision) {
    paint(decision, meta);
  } else {
    mount(
      el,
      html`
        <div class="screen">
          <h1>No result yet</h1>
          <p class="screen__lead">Choose a region and add a photo, or pick a recorded case, to get a result.</p>
          <div class="screen__actions"><a class="btn btn--primary" href="${region ? '#photo' : '#region'}">Start a check</a></div>
          ${firstAid({ urgent: false })}
        </div>`
    );
  }
  return () => snake?.dispose();
}
