import { $, $$, calm } from './dom.js';

export const initRoute = () => {
  const root = $('[data-route]');
  const svg = $('[data-map]', root);
  const tabs = $$('[data-way]', root);
  let view = svg.getAttribute('viewBox').split(' ').map(Number);
  let run = 0;

  const move = (to) => {
    const from = view;
    const start = performance.now();
    const id = ++run;
    const tick = (now) => {
      if (id !== run) return;
      const t = calm() ? 1 : Math.min(1, (now - start) / 800);
      const e = 1 - (1 - t) ** 4;
      view = from.map((v, i) => v + (to[i] - v) * e);
      svg.setAttribute('viewBox', view.map((v) => v.toFixed(1)).join(' '));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const draw = (way) => {
    $$('[data-path]', root).forEach((p) => p.classList.toggle('is-on', p.dataset.path === way));
    $$('[data-mark]', root).forEach((m) => m.classList.toggle('is-on', m.dataset.mark === way));
  };

  const select = (tab) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = $(`#${t.getAttribute('aria-controls')}`);
      panel.classList.toggle('is-on', on);
      panel.inert = !on;
    });
    move(tab.dataset.view.split(' ').map(Number));
    draw(tab.dataset.way);
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const other = tabs[(i + 1) % tabs.length];
      other.focus();
      select(other);
    });
  });

  // Маршрут прорисовывается, когда карта появилась на экране
  new IntersectionObserver((entries, io) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    $('[data-pin]', root).classList.add('is-on');
    draw(tabs.find((t) => t.getAttribute('aria-selected') === 'true').dataset.way);
  }, { threshold: 0.35 }).observe(svg.parentElement);

  const copy = $('[data-copy]', root);
  const label = $('[data-copy-text]', copy);
  let timer = 0;
  copy.addEventListener('click', async () => {
    let done = true;
    try { await navigator.clipboard.writeText(copy.dataset.copy); } catch { done = false; }
    label.textContent = done ? 'Адрес скопирован' : 'Не удалось скопировать';
    copy.classList.toggle('is-done', done);
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = 'Скопировать'; copy.classList.remove('is-done'); }, 2400);
  });
};
