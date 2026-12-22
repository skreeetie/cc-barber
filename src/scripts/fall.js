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
        // То, что осталось выше экрана (переход по якорю), показываем без ожидания
        if (!isIntersecting && boundingClientRect.bottom > 0) continue;
        seen.unobserve(target);
        if (target.hasAttribute('data-fall-group')) $$('[data-fall]', target).forEach(land);
        else {
          target.style.setProperty('--i', queue++);
          land(target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );

  $$('[data-fall-group]').forEach((el) => seen.observe(el));
  $$('[data-fall]').filter((el) => !el.parentElement.closest('[data-fall-group]')).forEach((el) => seen.observe(el));
};
