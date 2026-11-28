import { html, mount } from '../dom.js';
import { firstAid } from '../components/firstAid.js';

/** Shown immediately when someone has been bitten. Static content only, works without AI or network. */
export function render(el) {
  mount(
    el,
    html`
      <div class="screen">
        <div class="emergency-hero">
          <h1>Go to a health facility now</h1>
          <p>Every snakebite is a medical emergency, even if the snake looked small or the person feels fine.</p>
        </div>
        ${firstAid({ urgent: true })}
        <div class="notice">
          <p>
            Identifying the snake is not needed to start treatment. Do not go back to find, catch or photograph it.
            If someone already has a photo, health workers may find it useful.
          </p>
        </div>
        <div class="screen__actions">
          <a class="btn btn--ghost" href="#region">Check a photo someone already took</a>
        </div>
      </div>`
  );
}
