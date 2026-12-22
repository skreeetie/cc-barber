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

export const rating = (n) => n.toFixed(2).replace('.', ',');
