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
  const stage = $('[data-menu-stage]', menu);
  const panel = $('[data-menu-panel]', menu);
  let closing = false;

  const open = () => {
    menu.showModal();
    // Фокус на слое, который стоит на месте, а не на крестике за краем экрана: прокручивать не к чему,
    // и кольцо фокуса не вспыхивает после касания
    stage.focus({ preventScroll: true });
    menu.scrollLeft = 0; // для браузеров без overflow: clip
    panel.scrollTop = 0;
    void panel.offsetWidth; // фиксируем стартовое положение, от него пойдёт переход
    menu.classList.add('is-open');
  };

  const close = async (then) => {
    if (closing || !menu.open) return;
    closing = true;
    menu.classList.remove('is-open');
    // Ждём сам переход, а не таймер: панель успевает уехать до конца
    await Promise.allSettled(panel.getAnimations().map((a) => a.finished));
    closing = false;
    menu.close();
    then?.();
  };

  $('[data-menu-open]').addEventListener('click', open);
  $('[data-menu-close]').addEventListener('click', () => close());
  menu.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  menu.addEventListener('close', () => menu.classList.remove('is-open'));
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
