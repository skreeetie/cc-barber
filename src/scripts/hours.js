import { $$ } from './dom.js';
import { site } from '../data/site.js';
import { moscowNow, openStatus } from '../lib/moscow.js';

export const initHours = () => {
  const update = () => {
    const { text } = openStatus(site.hours);
    const { weekday } = moscowNow();
    $$('[data-open-status]').forEach((el) => { el.textContent = text; });
    $$('[data-weekday]').forEach((el) => el.classList.toggle('is-today', Number(el.dataset.weekday) === weekday));
  };
  update();
  setInterval(update, 60_000);
};
