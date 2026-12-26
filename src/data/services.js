/**
 * excludes: услуги, которые входят в эту или заменяются ею.
 * includes: из чего состоит комплекс. По этому списку сайт подсказывает, когда вместе выходит дешевле.
 */
export const serviceGroups = [
  {
    title: 'Волосы',
    items: [
      { id: 'cut', title: 'Мужская стрижка', note: 'Машинка и ножницы, мытьё, укладка', minutes: 60, price: 3200, excludes: ['clipper', 'long', 'combo', 'family'] },
      { id: 'clipper', title: 'Стрижка машинкой', note: 'Одна или две насадки, окантовка', minutes: 30, price: 1900, excludes: ['cut', 'long', 'combo'] },
      { id: 'long', title: 'Удлинённая стрижка', note: 'Волосы от 10 см, только ножницы', minutes: 75, price: 3800, excludes: ['cut', 'clipper', 'combo'] },
      { id: 'kid', title: 'Детская стрижка', note: 'Мальчикам от 5 до 12 лет', minutes: 45, price: 2400, excludes: ['family'] },
      { id: 'trim', title: 'Окантовка', note: 'Освежить контур между стрижками', minutes: 20, price: 900, excludes: [] },
      { id: 'gray', title: 'Камуфляж седины', note: 'Тон в тон, без эффекта краски', minutes: 30, price: 1900, excludes: [] },
    ],
  },
  {
    title: 'Борода',
    items: [
      { id: 'beard', title: 'Стрижка бороды', note: 'Форма, контур бритвой, масло', minutes: 40, price: 2200, excludes: ['combo', 'shave'] },
      { id: 'shave', title: 'Бритьё опасной бритвой', note: 'Горячее полотенце, два прохода', minutes: 45, price: 2700, excludes: ['beard', 'combo'] },
    ],
  },
  {
    title: 'Вместе дешевле',
    items: [
      { id: 'combo', title: 'Стрижка и борода', note: 'Вместо 5 400 ₽ по отдельности', minutes: 90, price: 4800, excludes: ['cut', 'clipper', 'long', 'beard', 'shave'], includes: ['cut', 'beard'] },
      { id: 'family', title: 'Отец и сын', note: 'Две стрижки подряд у одного мастера', minutes: 105, price: 5000, excludes: ['cut', 'kid'], includes: ['cut', 'kid'] },
    ],
  },
];

export const services = serviceGroups.flatMap((g) => g.items);
