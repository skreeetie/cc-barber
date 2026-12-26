import test from 'node:test';
import assert from 'node:assert/strict';
import { betterBundle, bookingDays, isCovered, partAvailable, partHours, parts, toggleService, totals, validateBooking } from '../src/lib/booking.js';
import { bookingMail } from '../src/lib/booking-mail.js';
import { openStatus, specialDays } from '../src/lib/moscow.js';
import { suggestEmail } from '../src/lib/email-hint.js';
import { duration, phone, plural, rub } from '../src/lib/format.js';
import { bindShortWords } from '../src/lib/typograf-integration.js';
import { services } from '../src/data/services.js';
import { works } from '../src/data/works.js';
import { site } from '../src/data/site.js';
import { faq } from '../src/data/faq.js';

// Вторник, 22 декабря 2026, 15:00 в Москве
const now = new Date('2026-12-22T12:00:00Z');
const good = { services: ['cut'], master: 'gleb', date: '2026-12-23', part: 'morning', name: 'Иван', email: 'ivan@mail.ru', phone: '', comment: '', consent: true };
const [morning, , evening] = parts;

test('правильная заявка проходит', () => {
  assert.deepEqual(validateBooking(good, now).errors, {});
});

test('пустая заявка перечисляет все обязательные поля', () => {
  assert.deepEqual(Object.keys(validateBooking({}, now).errors).sort(), ['consent', 'date', 'email', 'name', 'part', 'services']);
  assert.equal(validateBooking(null, now).ok, false);
});

test('согласие должно быть именно отмечено', () => {
  for (const consent of [false, undefined, 'true', 1]) assert.ok(validateBooking({ ...good, consent }, now).errors.consent);
});

test('почта проверяется', () => {
  for (const email of ['ivan', 'ivan@mail', 'a b@mail.ru', 'ivan@mail.ru, x@y.ru', '<a@b.ru>', 'a@b.ru\nBcc: x@y.ru']) assert.ok(validateBooking({ ...good, email }, now).errors.email, email);
  for (const email of ['ivan@mail.ru', 'i.van+1@sub.mail.ru', 'иван@почта.рф']) assert.equal(validateBooking({ ...good, email }, now).errors.email, undefined, email);
});

test('чужие идентификаторы и вчерашний день не принимаются', () => {
  assert.ok(validateBooking({ ...good, services: ['hack'] }, now).errors.services);
  assert.equal(validateBooking({ ...good, master: 'hack' }, now).value.master, 'any');
  assert.ok(validateBooking({ ...good, date: '2026-12-21' }, now).errors.date);
  assert.ok(validateBooking({ ...good, date: '2027-02-01' }, now).errors.date);
});

test('прошедшее время сегодня недоступно, следующее доступно', () => {
  assert.equal(partAvailable(morning, '2026-12-22', now), false);
  assert.equal(partAvailable(evening, '2026-12-22', now), true);
  assert.ok(validateBooking({ ...good, date: '2026-12-22' }, now).errors.part);
});

test('после закрытия сегодняшний день пропадает, полночь считается по Москве', () => {
  assert.equal(bookingDays(now)[0], '2026-12-22');
  assert.equal(bookingDays(new Date('2026-12-22T18:30:00Z'))[0], '2026-12-23');
  assert.equal(bookingDays(new Date('2026-12-22T21:30:00Z'))[0], '2026-12-23');
});

test('в выходные время записи не выходит за режим работы', () => {
  assert.deepEqual(partHours(morning, '2026-12-26'), [11, 13]);
  assert.deepEqual(partHours(evening, '2026-12-27'), [17, 21]);
});

test('комплекс вытесняет отдельные услуги и наоборот', () => {
  let ids = toggleService(toggleService(toggleService([], 'cut'), 'beard'), 'gray');
  ids = toggleService(ids, 'combo');
  assert.deepEqual(ids.sort(), ['combo', 'gray']);
  assert.deepEqual(toggleService(ids, 'cut').sort(), ['cut', 'gray']);
  assert.deepEqual(totals(['combo', 'gray']), { minutes: 120, price: 6700, count: 2 });
});

test('взаимоисключения симметричны, комплексы выгоднее суммы', () => {
  const by = Object.fromEntries(services.map((s) => [s.id, s]));
  for (const s of services) for (const x of s.excludes) assert.ok(by[x].excludes.includes(s.id), `${s.id} и ${x}`);
  assert.equal(by.cut.price + by.beard.price, 5400);
  assert.ok(by.combo.price < by.cut.price + by.beard.price);
  assert.ok(by.family.price < by.cut.price + by.kid.price);
  for (const w of works) assert.ok(by[w.service], w.id);
});

test('письмо экранирует разметку и не пускает переносы в тему', () => {
  const { value } = validateBooking({ ...good, name: 'Иван\r\nBcc: spam@x.ru', comment: '<img src=x onerror=1>\nвторая строка' }, now);
  const mail = bookingMail(value);
  assert.ok(!/[\r\n]/.test(mail.subject));
  assert.ok(!mail.html.includes('<img'));
  assert.ok(mail.html.includes('<br>вторая строка'));
  assert.match(mail.text, /3.200.₽, 1.ч/);
});

test('статус «открыто» считается по Москве', () => {
  const at = (iso) => openStatus({ hours: site.hours }, new Date(iso)).text;
  assert.equal(at('2026-12-22T12:00:00Z'), 'Открыто до 22:00');
  assert.equal(at('2026-12-22T05:00:00Z'), 'Закрыто, откроемся в 10:00');
  assert.equal(at('2026-12-25T19:30:00Z'), 'Закрыто, откроемся завтра в 11:00');
});

test('форматирование', () => {
  assert.equal(rub(3200), '3\u00a0200\u00a0₽');
  assert.equal(duration(105), '1\u00a0ч 45\u00a0мин');
  const f = ['услуга', 'услуги', 'услуг'];
  assert.deepEqual([1, 2, 5, 11, 21, 112].map((n) => plural(n, f)), ['услуга', 'услуги', 'услуг', 'услуг', 'услуга', 'услуг']);
  assert.equal(bindShortWords('<p>Мы на углу</p><script>a < b и c</script>'), '<p>Мы\u00a0на\u00a0углу</p><script>a < b и c</script>');
});

test('праздники и короткие дни меняют запись и статус', () => {
  const schedule = { hours: site.hours, special: { '2026-12-31': [10, 16], '2027-01-01': null, '2027-01-02': null } };
  const at = (iso) => openStatus(schedule, new Date(iso)).text;
  const eve = new Date('2026-12-30T09:00:00Z');
  const days = bookingDays(eve, schedule);
  assert.deepEqual(days.slice(0, 3), ['2026-12-30', '2026-12-31', '2027-01-03']);
  assert.deepEqual(partHours(parts[1], '2026-12-31', schedule), [13, 16]);
  assert.equal(partHours(evening, '2026-12-31', schedule), null);
  assert.equal(partAvailable(evening, '2026-12-31', eve, schedule), false);
  assert.equal(partHours(morning, '2027-01-01', schedule), null);
  assert.equal(at('2026-12-31T09:00:00Z'), 'Открыто до 16:00');
  assert.equal(at('2026-12-31T14:00:00Z'), 'Закрыто, откроемся 3 января в 11:00');
  assert.equal(at('2027-01-02T09:00:00Z'), 'Закрыто, откроемся завтра в 11:00');
  assert.deepEqual(specialDays(schedule, eve).map((d) => `${d.title}: ${d.text}`), ['31 декабря: 10:00–16:00', '1 января: закрыто', '2 января: закрыто']);
  assert.deepEqual(specialDays(schedule, new Date('2027-01-05T09:00:00Z')), []);
  assert.deepEqual(specialDays({ hours: site.hours }, eve), []);
});

test('даты в site.special записаны правильно', () => {
  for (const [date, h] of Object.entries(site.special)) {
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(h === null || (h.length === 2 && h[0] < h[1]), date);
  }
});

test('подсказка про комплекс появляется, когда он выгоднее', () => {
  assert.equal(betterBundle(['cut']), null);
  assert.equal(betterBundle(['combo']), null);
  assert.deepEqual(betterBundle(['cut', 'beard', 'gray']), { id: 'combo', title: 'Стрижка и борода', saving: 600 });
  assert.equal(betterBundle(['kid', 'cut']).id, 'family');
  const ids = toggleService(['cut', 'beard', 'gray'], 'combo').sort();
  assert.deepEqual(ids, ['combo', 'gray']);
  assert.equal(betterBundle(ids), null);
  // Замена не должна терять то, что входит в комплекс, и оставлять его части
  for (const s of services.filter((x) => x.includes)) assert.deepEqual(toggleService(s.includes, s.id), [s.id]);
});

test('услуга внутри комплекса считается выбранной', () => {
  assert.ok(isCovered(['combo'], 'cut'));
  assert.ok(isCovered(['cut'], 'cut'));
  assert.ok(!isCovered(['combo'], 'kid'));
  assert.ok(!isCovered(['cut'], 'combo'));
});

test('опечатки в почте замечаем, настоящие адреса не трогаем', () => {
  const pairs = { 'ivan@gmial.com': 'ivan@gmail.com', 'ivan@gmail.con': 'ivan@gmail.com', 'ivan@gmail': 'ivan@gmail.com', 'ivan@yandex.ry': 'ivan@yandex.ru', 'ivan@mail,ru': 'ivan@mail.ru', 'Ivan@mial.ru': 'Ivan@mail.ru', 'ivan@gmail.ru': 'ivan@gmail.com', 'ivan@mail.ru.': 'ivan@mail.ru' };
  for (const [typed, fixed] of Object.entries(pairs)) assert.equal(suggestEmail(typed), fixed, typed);
  for (const email of ['', 'ivan', 'ivan@', '@mail.ru', 'ivan@mail.ru', 'IVAN@Mail.RU', 'ivan@ya.ru', 'ivan@ok.ru', 'ivan@email.com', 'ivan@company.ru', 'ivan@constructor', 'иван@почта.рф', null]) assert.equal(suggestEmail(email), null, String(email));
});

test('телефон приводится к одному виду', () => {
  for (const raw of ['89991234567', '+79991234567', '7 999 123 45 67', '9991234567', ' 8 (999) 123-45-67 ']) assert.equal(phone(raw), '+7 999 123-45-67', raw);
  for (const raw of ['', '+7', '12345', '+375 29 123-45-67', '+1 415 555 0100', '+8613812345678']) assert.equal(phone(raw), raw, raw);
});

test('ответы на вопросы берут числа из прайса', () => {
  const text = faq.map((f) => f.a).join(' ');
  assert.ok(text.includes(duration(60)) && text.includes(duration(90)) && text.includes(rub(600)));
});
