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

/** Часы работы в конкретный день: [открытие, закрытие] или null, если выходной. */
export const hoursOn = ({ hours, special = {} }, date) =>
  date in special ? special[date] : hours[describeDate(date).weekdayIndex];

export const openStatus = (schedule, now = new Date()) => {
  const { date, hour } = moscowNow(now);
  const today = hoursOn(schedule, date);
  if (today && hour >= today[0] && hour < today[1]) return { open: true, text: `Открыто до ${today[1]}:00` };
  if (today && hour < today[0]) return { open: false, text: `Закрыто, откроемся в ${today[0]}:00` };
  for (let n = 1; n <= 31; n++) {
    const next = addDays(date, n);
    const day = hoursOn(schedule, next);
    if (!day) continue;
    const d = describeDate(next);
    return { open: false, text: `Закрыто, откроемся ${n === 1 ? 'завтра' : `${d.day} ${d.month}`} в ${day[0]}:00` };
  }
  return { open: false, text: 'Закрыто' };
};

/** Ближайшие дни с особым режимом: их показывает подвал. */
export const specialDays = ({ special = {} }, now = new Date(), ahead = 14) => {
  const { date: today } = moscowNow(now);
  const last = addDays(today, ahead);
  return Object.keys(special).filter((d) => d >= today && d <= last).sort().map((date) => {
    const { day, month } = describeDate(date);
    const h = special[date];
    return { date, title: `${day} ${month}`, text: h ? `${h[0]}:00–${h[1]}:00` : 'закрыто' };
  });
};
