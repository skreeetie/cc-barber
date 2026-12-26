const NB = '\u00a0';

export const rub = (n) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NB)}${NB}₽`;

export const duration = (min) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h && `${h}${NB}ч`, m && `${m}${NB}мин`].filter(Boolean).join(' ');
};

/** plural(2, ['услуга', 'услуги', 'услуг']) → «услуги» */
export const plural = (n, [one, few, many]) => {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b > 1 && b < 5) return few;
  return many;
};

/** «89991234567» → «+7 999 123-45-67». Чужие и неполные номера возвращает как есть. */
export const phone = (raw) => {
  const text = raw.trim();
  const digits = text.replace(/\D/g, '');
  const local = digits.length === 11 && /^(7|8)/.test(digits) && !text.startsWith('+8') ? digits.slice(1)
    : digits.length === 10 && !text.startsWith('+') ? digits
    : null;
  return local ? local.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, '+7 $1 $2-$3-$4') : text;
};

export const rating = (n) => n.toFixed(2).replace('.', ',');
