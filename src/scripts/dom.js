export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/** Меняет текст и коротко «роняет» новый на место старого. */
export const bump = (el, value) => {
  if (el.textContent === value) return;
  el.textContent = value;
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
};
