import { $, $$, calm } from './dom.js';

export const initHeader = () => {
  const header = $('[data-header]');
  const hero = $('[data-hero]');
  let last = scrollY;

  const update = () => {
    const y = Math.max(0, scrollY);
    header.classList.toggle('is-solid', y > 24);
    if (hero) header.classList.toggle('is-past', y > hero.offsetHeight * 0.6);
    if (Math.abs(y - last) > 8) {
      header.classList.toggle('is-hidden', y > last && y > 320);
      last = y;
    }
  };
  addEventListener('scroll', update, { passive: true });
  update();
};

export const initMenu = () => {
  const menu = $('[data-menu]');
  const panel = $('.menu__panel', menu);
  let after = null;

  const close = (then) => {
    if (menu.classList.contains('is-closing')) return;
    after = typeof then === 'function' ? then : null;
    menu.classList.add('is-closing');
    const done = () => {
      menu.classList.remove('is-closing');
      menu.close();
      after?.();
    };
    calm() ? done() : setTimeout(done, 400);
  };

  $('[data-menu-open]').addEventListener('click', () => {
    menu.showModal();
    panel.scrollTop = 0;
  });
  $('[data-menu-close]').addEventListener('click', close);
  menu.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  menu.addEventListener('click', (e) => { if (!panel.contains(e.target)) close(); });

  $$('[data-menu-link]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const target = a.hash && a.pathname === location.pathname && $(a.hash);
      if (!target) return;
      e.preventDefault();
      close(() => {
        history.pushState(null, '', a.hash);
        target.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
      });
    }),
  );
};
