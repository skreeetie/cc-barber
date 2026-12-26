import { $$ } from './dom.js';
import { site } from '../data/site.js';
import { moscowNow, openStatus, specialDays } from '../lib/moscow.js';

export const initHours = () => {
  const update = () => {
    const { open, text } = openStatus(site);
    const { weekday } = moscowNow();
    $$('[data-open-status]').forEach((el) => { el.textContent = text; el.classList.toggle('is-open', open); });
    $$('[data-weekday]').forEach((el) => el.classList.toggle('is-today', Number(el.dataset.weekday) === weekday));
    const special = specialDays(site);
    $$('[data-special-days]').forEach((el) => {
      el.hidden = !special.length;
      el.textContent = special.map((d) => `${d.title}: ${d.text}`).join(', ');
    });
  };
  update();
  setInterval(update, 60_000);
  // В фоновой вкладке таймер засыпает: обновляем сразу, как к ней вернулись
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
};
