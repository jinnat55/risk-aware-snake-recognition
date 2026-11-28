/** Shared evaluation report (used by the Evaluation and Run benchmark screens). */
import { html, raw } from '../dom.js';
import checklist from '../../data/species.json';
import { computeMetrics, decisionOf, fmtRatio, fmtPct, top1Of } from '../../eval/metrics.js';

const REGION_LABEL = { overall: 'All regions', ...Object.fromEntries(Object.entries(checklist.regions).map(([k, r]) => [k, r.label])) };
const pct = (p) => `${Math.round(p * 100)}%`;

const cell = (r) => html`<td>${fmtRatio(r)} <span class="hint">(${fmtPct(r)})</span></td>`;

/** Phone layout: one card per region instead of a 12-column table. */
export function metricsCards(metrics) {
  const rows = (m) => [
    ['Photos', html`${m.n_images}`],
    ['Species top-1, open question', html`${fmtRatio(m.species_top1.open)} (${fmtPct(m.species_top1.open)})`],
    ['Species top-1, checklist', html`${fmtRatio(m.species_top1.checklist)} (${fmtPct(m.species_top1.checklist)})`],
    ['Genus top-1, open / checklist', html`${fmtRatio(m.genus_top1.open)} / ${fmtRatio(m.genus_top1.checklist)}`],
    ['Venomous photos flagged', html`${fmtRatio(m.venomous_flagged)} (${fmtPct(m.venomous_flagged)})`],
    ['Not-listed photos flagged', html`${fmtRatio(m.not_listed_flagged)} (${fmtPct(m.not_listed_flagged)})`],
    ['Cannot determine (abstained)', html`${fmtRatio(m.abstain)} (${fmtPct(m.abstain)})`],
    ['Confident wrong, p ≥ 0.8 (checklist)', html`${fmtRatio(m.confident_wrong.checklist)}`],
    ['Repeat agreement', html`${fmtRatio(m.repeat_agreement)}`],
    ['Venomous called not-listed by raw top-1', html`${fmtRatio(m.raw_top1_venomous_called_not_listed)}`],
  ];
  return html`<div class="eval-cards">${Object.keys(metrics).map(
    (k) => html`<section class="eval-card" aria-label="${REGION_LABEL[k] ?? k}">
      <h3>${REGION_LABEL[k] ?? k}</h3>
      <dl>${rows(metrics[k]).map(([t, v]) => html`<div><dt>${t}</dt><dd>${v}</dd></div>`)}</dl>
    </section>`
  )}</div>`;
}

export function metricsTable(metrics) {
  const keys = Object.keys(metrics);
  return html`<div class="table-wrap table-wrap--metrics"><table class="eval-table">
    <caption class="sr-only">Evaluation metrics per region and overall</caption>
    <thead><tr>
      <th scope="col">Region</th><th scope="col">Photos</th>
      <th scope="col">Species top-1, open question</th><th scope="col">Species top-1, checklist</th>
      <th scope="col">Genus top-1, open</th><th scope="col">Genus top-1, checklist</th>
      <th scope="col">Venomous photos flagged (potentially venomous or cannot determine)</th>
      <th scope="col">Not-listed photos flagged (potentially venomous or cannot determine)</th>
      <th scope="col">Cannot determine (abstained)</th>
      <th scope="col">Confident wrong, p ≥ 0.8 (checklist)</th>
      <th scope="col">Repeat agreement</th>
      <th scope="col">Venomous called not-listed by raw top-1</th>
    </tr></thead>
    <tbody>${keys.map((k) => {
      const m = metrics[k];
      return html`<tr>
        <th scope="row">${REGION_LABEL[k] ?? k}</th><td>${m.n_images}</td>
        ${cell(m.species_top1.open)}${cell(m.species_top1.checklist)}${cell(m.genus_top1.open)}${cell(m.genus_top1.checklist)}
        ${cell(m.venomous_flagged)}${cell(m.not_listed_flagged)}${cell(m.abstain)}
        <td>${fmtRatio(m.confident_wrong.checklist)}</td>${cell(m.repeat_agreement)}${cell(m.raw_top1_venomous_called_not_listed)}
      </tr>`;
    })}</tbody></table></div>`;
}

/** Grouped horizontal bar chart in plain SVG. series: [{label, cls, get(m) -> {k,n}}] */
function barChart({ title, desc, metrics, series }) {
  const keys = Object.keys(metrics);
  const W = 350, rowH = 22, gap = 14, left = 112, right = 52; // small viewBox: readable text on a 390 px phone
  const groupH = series.length * rowH + gap;
  const H = keys.length * groupH + 6;
  const inner = W - left - right;
  let y = 4;
  const rows = keys.map((k) => {
    const g = series
      .map((s, i) => {
        const r = s.get(metrics[k]);
        const frac = r.n ? r.k / r.n : 0;
        const yy = y + i * rowH;
        return `<rect class="${s.cls}" x="${left}" y="${yy}" width="${Math.max(frac * inner, frac > 0 ? 2 : 0)}" height="${rowH - 4}" rx="3"/>
          <text x="${left + frac * inner + 6}" y="${yy + rowH - 7}">${r.k}/${r.n}</text>`;
      })
      .join('');
    const label = `<text class="muted" x="${left - 8}" y="${y + (series.length * rowH) / 2 + 2}" text-anchor="end">${REGION_LABEL[k]?.replace('Sub-Saharan Africa', 'Sub-Sah. Africa') ?? k}</text>`;
    y += groupH;
    return label + g;
  });
  return html`<figure class="chart">
    <h3>${title}</h3>
    ${raw(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}. ${desc}"><title>${title}</title>
      <line x1="${left}" y1="0" x2="${left}" y2="${H}" stroke="#3a5246"/>${rows.join('')}</svg>`)}
    <ul class="legend">${series.map((s) => html`<li><i class="${s.cls}"></i>${s.label}</li>`)}</ul>
  </figure>`;
}

export function charts(metrics) {
  return html`<div class="charts">
    ${barChart({
      title: 'Species top-1: open question vs regional checklist',
      desc: 'Share of photos where the top answer is the right species.',
      metrics,
      series: [
        { label: 'Open question', cls: 'fill-steel', get: (m) => m.species_top1.open },
        { label: 'Regional checklist', cls: 'fill-sky', get: (m) => m.species_top1.checklist },
      ],
    })}
    ${barChart({
      title: 'Photos flagged by the full decision engine',
      desc: 'Flagged means potentially venomous or cannot determine. Higher is cautious for venomous snakes; for not-listed snakes it is the cost of caution.',
      metrics,
      series: [
        { label: 'Venomous photos flagged', cls: 'fill-amber', get: (m) => m.venomous_flagged },
        { label: 'Not-listed photos flagged', cls: 'fill-steel', get: (m) => m.not_listed_flagged },
      ],
    })}
  </div>`;
}

export function limitsBox(results) {
  const n = results?.counts?.images ?? 56;
  const sp = results?.counts?.species ?? 30;
  return html`<section class="panel limits" aria-labelledby="limits-title">
    <h2 id="limits-title">Limits</h2>
    <ul>
      <li>Small test: ${n} photos, ${sp} species (10 per region: 5 on WHO's medically important list, 5 not), up to 2 photos per species. Some species had fewer photos.</li>
      <li>Clean, research-grade iNaturalist photos. Real field photos are harder.</li>
      <li>A closed set of ${sp} test species inside 48 checklist species. Real regions have many more.</li>
      <li>Ground truth is the iNaturalist community identification, not a laboratory check.</li>
      <li>This is not clinical validation and not a medical device.</li>
      <li>The AI's confidence numbers are not calibrated probabilities.</li>
      <li>One model, one run per condition, plus 6 repeat runs. Another day or model version may give different numbers.</li>
    </ul></section>`;
}

export function perImageTable(results) {
  const rows = results.images.map((i) => {
    const o = top1Of(i.runs.open);
    const c = top1Of(i.runs.checklist);
    const d = i.runs.checklist ? decisionOf(i, i.runs.checklist, checklist) : null;
    const err = i.runs.checklist?.error?.type;
    return html`<tr>
      <td><em>${i.species}</em></td>
      <td>${i.listed ? 'listed' : 'not listed'}</td>
      <td>${o ? html`<em>${o.species}</em> ${pct(o.p)}` : '–'}</td>
      <td>${c ? html`<em>${c.species}</em> ${pct(c.p)}` : err ? `error: ${err}` : '–'}</td>
      <td>${d ? d.label : '–'}</td>
      <td>${i.repeat ? 'yes' : ''}</td>
    </tr>`;
  });
  return html`<details class="panel">
    <summary><strong>Every photo, one row each (${results.images.length})</strong></summary>
    <div class="table-wrap"><table class="eval-table eval-table--left">
      <thead><tr><th scope="col">Species (reference)</th><th scope="col">WHO list</th><th scope="col">Open answer</th><th scope="col">Checklist answer</th><th scope="col">Outcome</th><th scope="col">Repeat run</th></tr></thead>
      <tbody>${rows}</tbody></table></div></details>`;
}

export function creditsList(results) {
  return html`<details class="panel">
    <summary><strong>Photo credits (${results.images.length})</strong></summary>
    <p class="hint">Photos are iNaturalist research-grade observations via GBIF, used under their Creative Commons licenses. Click a photo number for the GBIF record.</p>
    <ul class="credits-list">${results.images.map(
      (i) => html`<li><em>${i.species}</em>: © ${i.observer}, ${i.license ?? 'CC'}, <a href="${i.occurrenceUrl}" rel="noopener" target="_blank">GBIF ${i.gbifKey}</a>${i.sourceUrl ? html`, <a href="${i.sourceUrl}" rel="noopener" target="_blank">iNaturalist</a>` : ''}</li>`
    )}</ul></details>`;
}

export function caption(results) {
  const date = results.generatedAt ? results.generatedAt.slice(0, 10) : 'date unknown';
  const v = results.model?.versions?.length ? results.model.versions.join(', ') : 'not reported';
  return html`<p class="firstaid__source">Model <strong>${results.model?.id}</strong> (version reported by the API: ${v}), temperature ${results.model?.temperature ?? 0}, photos resized to ${results.model?.maxImagePx ?? 768} px. Run on ${date}.
    ${results.complete === false ? html` <strong>Partial run: not all calls finished.</strong>` : ''}
    ${results.counts?.calls_with_error ? html` ${results.counts.calls_with_error} of ${results.counts.calls} model answers could not be read; they count as wrong and as cannot determine.` : ''}
    ${results.counts?.calls_failed ? html` ${results.counts.calls_failed} calls failed for network, timeout, rate-limit or photo-download reasons and are left out of the numbers (not counted as model errors).` : ''}
    In the open question, the checklist name, the GBIF accepted name or a GBIF synonym all count as correct.</p>`;
}

export function fullReport(results) {
  const metrics = computeMetrics(results.images, checklist);
  return html`
    ${limitsBox(results)}
    <section class="panel" aria-labelledby="final-title">
      <div class="panel__title"><h2 id="final-title">Results</h2><span class="tag">${results.model?.id}, temperature 0</span></div>
      ${caption(results)}
      ${metricsTable(metrics)}
      ${metricsCards(metrics)}
      <p class="firstaid__source">“Flagged” means the full decision engine said potentially venomous or cannot determine. “Raw top-1” is the model's top answer before our rules.</p>
    </section>
    <section class="panel" aria-labelledby="chart-title"><h2 id="chart-title">Charts</h2>${charts(metrics)}</section>
    ${perImageTable(results)}
    ${creditsList(results)}`;
}
