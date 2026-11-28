import { html, mount } from '../dom.js';
import { createSnake } from '../../three/snake.js';

/** Step 1: the first question. "Yes" goes straight to static emergency guidance. */
export function render(el, { go }) {
  mount(
    el,
    html`
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero__stage" data-snake-slot></div>
        <div class="hero__copy">
          <h1 id="hero-title">Has someone been bitten?</h1>
          <p>If yes, first aid comes first. Photo checks can wait.</p>
          <div class="hero__question">
            <button class="btn btn--danger btn--lg" type="button" data-yes>Yes, someone was bitten</button>
            <button class="btn btn--ghost btn--lg" type="button" data-no>No, check a snake photo</button>
          </div>
        </div>
      </section>
      <div class="screen">
        <h2>An AI that knows when to say “I can't tell”</h2>
        <p>
          Gemini looks at a photo and proposes species from a regional checklist. Fixed rules in this page's code,
          not the AI, decide what you see. When the evidence is weak, the answer is “Cannot determine”, and you are
          told to treat the snake as potentially venomous.
        </p>
        <p>
          We publish how often it abstains and how often it is wrong, with the limits of a small test.
          <a href="#evaluation">See the evaluation</a>.
        </p>
      </div>`
  );
  el.querySelector('[data-yes]').addEventListener('click', () => go('emergency'));
  el.querySelector('[data-no]').addEventListener('click', () => go('region'));

  const snake = createSnake(el.querySelector('[data-snake-slot]'), {
    variant: 'hero',
    label: 'Animated 3D illustration of a snake. Decorative.',
  });
  return () => snake.dispose();
}
