/** Всё расписание живёт по Москве (UTC+3, без перехода на летнее время). */
const DAY = 86_400_000;
const WEEK = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const MONTH = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const shift = (now) => new Date(now.getTime() + 3 * 3_600_000);
export const iso = (d) => d.toISOString().slice(0, 10);

export const moscowNow = (now = new Date()) => {
  const d = shift(now);
  return { date: iso(d), weekday: d.getUTCDay(), hour: d.getUTCHours() + d.getUTCMinutes() / 60 };
};

export const addDays = (date, n) => iso(new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY));

export const describeDate = (date) => {
  const d = new Date(`${date}T00:00:00Z`);
  return { weekday: WEEK[d.getUTCDay()], weekdayIndex: d.getUTCDay(), day: d.getUTCDate(), month: MONTH[d.getUTCMonth()] };
};

export const openStatus = (hours, now = new Date()) => {
  const { weekday, hour } = moscowNow(now);
  const [from, to] = hours[weekday];
  if (hour >= from && hour < to) return { open: true, text: `Открыто до ${to}:00` };
  if (hour < from) return { open: false, text: `Закрыто, откроемся в ${from}:00` };
  return { open: false, text: `Закрыто, откроемся завтра в ${hours[(weekday + 1) % 7][0]}:00` };
};
