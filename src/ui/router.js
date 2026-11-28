/**
 * Hash router. Each screen module exports `render(container, ctx)` and may
 * return a cleanup function (used to dispose 3D scenes).
 */
import { announce } from './dom.js';

const STEP_FOR = { emergency: 'bitten' }; // sub-screens highlight their parent step
const ORDER = ['bitten', 'region', 'photo', 'result'];

export function createRouter({ routes, container, fallback = 'bitten', titles = {} }) {
  let cleanup = null;

  function current() {
    const id = location.hash.replace(/^#/, '');
    return routes[id] ? id : fallback;
  }

  function go(id) {
    if (location.hash === `#${id}`) show(id);
    else location.hash = id;
  }

  function show(id = current()) {
    if (typeof cleanup === 'function') cleanup();
    cleanup = null;
    container.innerHTML = '';
    const screen = document.createElement('div');
    screen.className = 'screen-enter';
    container.appendChild(screen);
    cleanup = routes[id].render(screen, { go }) ?? null;

    const step = STEP_FOR[id] ?? id;
    const idx = ORDER.indexOf(step);
    document.querySelectorAll('#stepper a[data-step]').forEach((a) => {
      const s = a.dataset.step;
      if (s === step) a.setAttribute('aria-current', 'step');
      else a.removeAttribute('aria-current');
      const i = ORDER.indexOf(s);
      a.dataset.done = String(idx > 0 && i >= 0 && i < idx);
    });
    const title = titles[id];
    if (title) document.title = `${title} | Risk-Aware Snake Recognition`;
    // move focus to the new screen heading for keyboard and screen reader users
    const h = screen.querySelector('h1');
    if (h) {
      h.setAttribute('tabindex', '-1');
      h.focus({ preventScroll: true });
      announce(h.textContent);
    }
    window.scrollTo({ top: 0 });
  }

  window.addEventListener('hashchange', () => show());
  return { show, go, current };
}
