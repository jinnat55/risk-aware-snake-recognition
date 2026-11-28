/**
 * Static WHO first aid. NOT AI output. Text follows WHO "Box 1" on
 * https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment
 * Do not edit wording without re-checking the source.
 */
import { html, raw } from '../dom.js';

export const WHO_URL =
  'https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment';

export const FIRST_AID = {
  do: [
    'Move away from the snake. Do not try to catch or kill it.',
    'Remove rings, watches, bracelets and tight clothing from the bitten limb.',
    'Reassure the person and keep them calm.',
    'Keep the person and the bitten limb completely still. Use a splint or sling if you can.',
    'Get to a health facility as fast as possible.',
    'Paracetamol may be given for pain.',
    'If the person vomits, lay them on their left side (recovery position).',
    'Watch their breathing and airway closely on the way.',
  ],
  dont: [
    'Do not use a tight (arterial) tourniquet.',
    'Do not cut or remove tissue at the bite.',
    'Do not suck the wound.',
    'Do not use "black stones".',
    'Do not use herbal or traditional remedies.',
    'Do not carry the person lying flat on their back.',
  ],
};

/** @param {{urgent?: boolean, headingLevel?: 2|3}} [opts] */
export function firstAid({ urgent = false, headingLevel = 2 } = {}) {
  const H = `h${headingLevel}`;
  return html`
    <section class="firstaid ${urgent ? 'firstaid--urgent' : ''}" aria-labelledby="fa-title">
      <div class="firstaid__head">
        ${raw(`<${H} id="fa-title">First aid while you get help</${H}>`)}
        <span class="tag">Static WHO guidance, not AI</span>
      </div>
      <div class="firstaid__cols">
        <div class="firstaid__do">
          <h3>Do</h3>
          <ol>${FIRST_AID.do.map((t) => html`<li>${t}</li>`)}</ol>
        </div>
        <div class="firstaid__dont">
          <h3>Do not</h3>
          <ul>${FIRST_AID.dont.map((t) => html`<li>${t}</li>`)}</ul>
        </div>
      </div>
      <p class="firstaid__source">
        Source: <a href="${WHO_URL}" target="_blank" rel="noopener">WHO, snakebite envenoming: treatment</a>.
        Some bites need pressure immobilization; follow WHO and local health workers for that.
      </p>
    </section>`;
}
