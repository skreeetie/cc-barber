import { $$ } from './dom.js';

/** Блоки падают на место, когда до них долистали. Группа падает целиком, по очереди. */
export const initFall = () => {
  const land = (el) => {
    el.classList.add('is-down');
    const finish = (e) => {
      if (e.target !== el || !e.animationName.includes('drop')) return;
      // Анимация своё отработала: убираем атрибут, чтобы не мешать hover-переходам
      el.removeAttribute('data-fall');
      el.classList.remove('is-down');
      el.removeEventListener('animationend', finish);
    };
    el.addEventListener('animationend', finish);
  };

  const seen = new IntersectionObserver(
    (entries) => {
      let queue = 0;
      for (const { isIntersecting, target, boundingClientRect } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        if (target.hasAttribute('data-fall-group')) $$('[data-fall]', target).forEach(land);
        else {
          // Блоки выше экрана в очередь не ставим, чтобы не задерживать видимые
          target.style.setProperty('--i', boundingClientRect.bottom < 0 ? 0 : queue++);
          land(target);
        }
      }
    },
    // Верхней границы нет: блок считается увиденным, даже если мимо него пролистнули рывком
    { rootMargin: '1000000px 0px -8% 0px' },
  );

  $$('[data-fall-group]').forEach((el) => seen.observe(el));
  $$('[data-fall]').filter((el) => !el.parentElement.closest('[data-fall-group]')).forEach((el) => seen.observe(el));
};
