/** Tiny DOM helpers. `html` escapes interpolated values unless wrapped with raw(). */
const RAW = Symbol('raw');
export const raw = (s) => ({ [RAW]: true, s: String(s) });

export function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function html(strings, ...values) {
  return raw(
    strings.reduce((out, str, i) => {
      if (i === 0) return str;
      const v = values[i - 1];
      const s = Array.isArray(v) ? v.map((x) => (x?.[RAW] ? x.s : esc(x))).join('') : v?.[RAW] ? v.s : esc(v);
      return out + s + str;
    }, '')
  );
}

/** Render an html`` result into an element. */
export function mount(el, tpl) {
  el.innerHTML = tpl[RAW] ? tpl.s : esc(tpl);
  return el;
}

/** Announce text to screen readers (assertive live region in index.html). */
export function announce(text) {
  const el = document.getElementById('announcer');
  if (!el) return;
  el.textContent = '';
  requestAnimationFrame(() => (el.textContent = text));
}
