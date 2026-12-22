import { services } from '../data/services.js';
import { masters } from '../data/masters.js';
import { parts, partHours, totals } from './booking.js';
import { describeDate } from './moscow.js';
import { duration, rub } from './format.js';

const escape = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Собирает письмо администратору. Ответ на него уходит сразу клиенту. */
export const bookingMail = (b) => {
  const d = describeDate(b.date);
  const part = parts.find((p) => p.id === b.part);
  const [from, to] = partHours(part, b.date);
  const sum = totals(b.services);
  const master = masters.find((m) => m.id === b.master)?.name ?? 'любой свободный';

  const rows = [
    ['Имя', b.name],
    ['Почта', b.email],
    ['Телефон', b.phone || 'не указан'],
    ['Услуги', services.filter((s) => b.services.includes(s.id)).map((s) => s.title).join(', ')],
    ['Итого', `${rub(sum.price)}, ${duration(sum.minutes)}`],
    ['Мастер', master],
    ['День', `${d.weekday}, ${d.day} ${d.month}`],
    ['Время', `${part.title.toLowerCase()}, с ${from} до ${to}`],
    ['Комментарий', b.comment || 'нет'],
    ['Согласие на обработку данных', 'дано'],
  ];

  return {
    subject: `Заявка: ${b.name}, ${d.day} ${d.month}, ${part.title.toLowerCase()}`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    html: `<table cellpadding="8" style="font:16px/24px sans-serif;border-collapse:collapse">${rows
      .map(([k, v]) => `<tr><td style="color:#666;vertical-align:top">${k}</td><td>${escape(v).replace(/\n/g, '<br>')}</td></tr>`)
      .join('')}</table>`,
  };
};
