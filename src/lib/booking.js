/** Правила заявки. Один и тот же код проверяет её в браузере и на сервере. */
import { services } from '../data/services.js';
import { masters } from '../data/masters.js';
import { site } from '../data/site.js';
import { addDays, describeDate, moscowNow } from './moscow.js';

export const DAYS_AHEAD = 14;

export const parts = [
  { id: 'morning', title: 'Утро', from: 10, to: 13 },
  { id: 'day', title: 'День', from: 13, to: 17 },
  { id: 'evening', title: 'Вечер', from: 17, to: 22 },
];

/** Часы с поправкой на режим работы в выбранный день. */
export const partHours = (part, date) => {
  const [open, close] = site.hours[describeDate(date).weekdayIndex];
  return [Math.max(part.from, open), Math.min(part.to, close)];
};

/** Сегодня нельзя выбрать время, до конца которого меньше часа. */
export const partAvailable = (part, date, now = new Date()) => {
  const today = moscowNow(now);
  if (date !== today.date) return date > today.date;
  return partHours(part, date)[1] - today.hour >= 1;
};

export const bookingDays = (now = new Date()) => {
  const today = moscowNow(now).date;
  return Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)).filter((d) =>
    parts.some((p) => partAvailable(p, d, now)),
  );
};

export const totals = (ids) =>
  services
    .filter((s) => ids.includes(s.id))
    .reduce((a, s) => ({ minutes: a.minutes + s.minutes, price: a.price + s.price, count: a.count + 1 }), { minutes: 0, price: 0, count: 0 });

/** Добавляет или убирает услугу и снимает те, что с ней не сочетаются. */
export const toggleService = (ids, id) => {
  if (ids.includes(id)) return ids.filter((x) => x !== id);
  const { excludes } = services.find((s) => s.id === id);
  return [...ids.filter((x) => !excludes.includes(x)), id];
};

const EMAIL = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\.]{2,}$/;
const line = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '');
const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '');

export const validateBooking = (raw, now = new Date()) => {
  const input = raw && typeof raw === 'object' ? raw : {};
  const known = new Set(services.map((s) => s.id));
  const value = {
    services: [...new Set(Array.isArray(input.services) ? input.services : [])].filter((id) => known.has(id)),
    master: masters.some((m) => m.id === input.master) ? input.master : 'any',
    date: line(input.date, 10),
    part: line(input.part, 16),
    name: line(input.name, 80),
    email: line(input.email, 254),
    phone: line(input.phone, 32),
    comment: text(input.comment, 600),
    consent: input.consent === true,
  };
  const errors = {};
  const part = parts.find((p) => p.id === value.part);

  if (!value.services.length) errors.services = 'Выберите хотя бы одну услугу';
  if (!bookingDays(now).includes(value.date)) errors.date = 'Выберите день';
  if (!part) errors.part = 'Выберите время';
  else if (!errors.date && !partAvailable(part, value.date, now)) errors.part = 'Это время сегодня уже прошло, выберите другое';
  if (value.name.length < 2) errors.name = 'Напишите, как к вам обращаться';
  if (!value.email) errors.email = 'Укажите почту, на неё придёт подтверждение';
  else if (!EMAIL.test(value.email)) errors.email = 'Проверьте адрес: он должен быть вида name@mail.ru';
  if (value.phone && value.phone.replace(/\D/g, '').length < 10) errors.phone = 'В номере не хватает цифр';
  if (!value.consent) errors.consent = 'Без согласия мы не можем принять заявку';

  return { ok: !Object.keys(errors).length, errors, value };
};
