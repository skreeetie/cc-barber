import { $, $$, calm, clamp } from './dom.js';

/** Слайдер на нативной прокрутке: палец, колесо и клавиатура работают без скрипта, стрелки и счётчик добавляет он. */
export const initSliders = () => $$('[data-slider]').forEach((root) => {
  const track = $('[data-track]', root);
  const slides = $$('[data-slide]', root);
  const prev = $('[data-prev]', root);
  const next = $('[data-next]', root);
  const current = $('[data-current]', root);
  const paged = root.hasAttribute('data-slider-pages');
  const dots = $$('[data-goto]', root);
  let index = 0;
  let frame = 0;

  const max = () => track.scrollWidth - track.clientWidth;
  const left = (i) => clamp(slides[i].offsetLeft - slides[0].offsetLeft, 0, max());
  const nearest = () => {
    const x = track.scrollLeft;
    // У правого края несколько слайдов видны сразу: считаем текущим последний
    if (max() - x < 2) return slides.length - 1;
    return slides.reduce((best, _, i) => (Math.abs(left(i) - x) < Math.abs(left(best) - x) ? i : best), 0);
  };
  const go = (i) => track.scrollTo({ left: left(clamp(i, 0, slides.length - 1)), behavior: calm() ? 'auto' : 'smooth' });

  const render = () => {
    frame = 0;
    const x = track.scrollLeft;
    const part = 1 / slides.length;
    root.style.setProperty('--progress', (part + (1 - part) * clamp(x / (max() || 1), 0, 1)).toFixed(4));
    prev.setAttribute('aria-disabled', String(x < 2));
    next.setAttribute('aria-disabled', String(max() - x < 2));
    const now = nearest();
    if (now === index) return;
    index = now;
    if (current) current.textContent = String(index + 1);
    if (paged) slides.forEach((s, i) => { s.classList.toggle('is-active', i === index); s.inert = i !== index; });
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === index)));
  };

  if (paged) slides.forEach((s, i) => { s.inert = i !== 0; });
  track.addEventListener('scroll', () => { frame ||= requestAnimationFrame(render); }, { passive: true });
  new ResizeObserver(render).observe(track);

  const step = (d) => {
    const x = track.scrollLeft;
    if (d > 0) go(slides.findIndex((_, i) => left(i) > x + 8) === -1 ? slides.length - 1 : slides.findIndex((_, i) => left(i) > x + 8));
    else go(slides.findLastIndex((_, i) => left(i) < x - 8));
  };
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  dots.forEach((d) => d.addEventListener('click', () => go(Number(d.dataset.goto))));
  track.addEventListener('keydown', (e) => {
    if (e.target !== track || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1);
  });

  // Перетаскивание мышью
  let drag = null;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button) return;
    drag = { x: e.clientX, from: track.scrollLeft, moved: false, speed: 0, last: e.clientX };
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    drag.moved = true;
    track.classList.add('is-dragging');
    drag.speed = 0.7 * drag.speed + 0.3 * (e.clientX - drag.last);
    drag.last = e.clientX;
    track.scrollLeft = drag.from - dx;
  });
  const release = () => {
    if (!drag) return;
    const { moved, speed } = drag;
    drag = null;
    if (!moved) return;
    const aim = track.scrollLeft - speed * 12;
    let i = slides.reduce((best, _, n) => (Math.abs(left(n) - aim) < Math.abs(left(best) - aim) ? n : best), 0);
    if (paged) i = clamp(i, index - 1, index + 1);
    go(i);
    // Возвращаем прилипание, когда плавная прокрутка закончилась, иначе будет рывок
    const restore = () => track.classList.remove('is-dragging');
    'onscrollend' in window ? track.addEventListener('scrollend', restore, { once: true }) : setTimeout(restore, 500);
    setTimeout(restore, 900);
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  render();
});
