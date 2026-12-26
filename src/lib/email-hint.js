/** Замечает опечатки в почте. Письмо — единственный ответ на заявку, поэтому ошибка в адресе стоит нам гостя. */
const COMMON = ['mail.ru', 'yandex.ru', 'gmail.com', 'bk.ru', 'inbox.ru', 'list.ru', 'ya.ru', 'rambler.ru', 'icloud.com', 'outlook.com', 'hotmail.com', 'yahoo.com'];
/** Настоящие домены, похожие на популярные: их не поправляем. */
const REAL = new Set([...COMMON, 'mail.com', 'email.com', 'email.ru', 'ymail.com', 'gmx.com', 'yandex.com', 'yandex.by', 'yandex.kz', 'yandex.ua', 'yandex.uz', 'ok.ru', 'vk.ru', 'vk.com']);
const KNOWN = new Map([['gmail.ru', 'gmail.com'], ['icloud.ru', 'icloud.com'], ['outlook.ru', 'outlook.com']]);

/** Сколько правок отделяет одно слово от другого. Переставленные соседние буквы считаются за одну. */
const distance = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
};

/** «ivan@gmial.com» → «ivan@gmail.com». Если поправлять нечего, возвращает null. */
export const suggestEmail = (raw) => {
  const match = /^([^\s@]+)@([^\s@]+)$/.exec(String(raw).trim());
  if (!match) return null;
  const [, user, typed] = match;
  const domain = typed.toLowerCase().replace(/,/g, '.').replace(/\.+$/, '');
  const fixed = KNOWN.get(domain) ?? (REAL.has(domain) ? domain : null)
    ?? (domain.includes('.') ? null : COMMON.find((c) => c.split('.')[0] === domain))
    ?? COMMON.map((c) => [c, distance(domain, c)])
      // Короткие домены слишком похожи друг на друга, длинным прощаем две опечатки
      .filter(([c, n]) => n <= (c.length < 6 ? 0 : c.length < 9 ? 1 : 2))
      .sort((a, b) => a[1] - b[1])[0]?.[0];
  return fixed && fixed !== typed.toLowerCase() ? `${user}@${fixed}` : null;
};
