import { $, $$, bump, calm } from './dom.js';
import { services } from '../data/services.js';
import { masters } from '../data/masters.js';
import { bookingDays, partAvailable, partHours, parts, toggleService, totals, validateBooking } from '../lib/booking.js';
import { describeDate, moscowNow, addDays } from '../lib/moscow.js';
import { duration, plural, rub } from '../lib/format.js';

const scrollTo = (el) => el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });

export const initBooking = () => {
  const root = $('[data-booking]');
  const form = $('[data-form]', root);
  const days = $('[data-days]', form);
  const picker = $('[data-picker]', form);
  const drop = $('#picker-list', form);
  const submit = $('[data-submit]', form);
  const fail = $('[data-fail]', form);
  const done = $('[data-done]', root);
  const bill = $('[data-bill]');
  const born = Date.now();
  let chosen = [];
  let tried = false;

  /* ---------- Услуги: прайс и форма показывают один и тот же выбор ---------- */
  const names = () => services.filter((s) => chosen.includes(s.id)).map((s) => s.title);
  const renderServices = () => {
    $$('[data-service]').forEach((i) => { i.checked = chosen.includes(i.value); });
    const sum = totals(chosen);
    bill.hidden = !sum.count;
    if (sum.count) {
      bump($('[data-bill-price]', bill), rub(sum.price));
      $('[data-bill-info]', bill).textContent = `${sum.count} ${plural(sum.count, ['услуга', 'услуги', 'услуг'])}, ${duration(sum.minutes)}`;
    }
    $('[data-picker-value]', picker).textContent = sum.count ? `${names().join(', ')}. ${rub(sum.price)}` : 'Выберите из списка';
    if (tried) check('services');
  };
  const setServices = (next) => { chosen = next; renderServices(); };
  $$('[data-service]').forEach((i) => i.addEventListener('change', () => setServices(toggleService(chosen, i.value))));

  const openPicker = (on) => {
    picker.setAttribute('aria-expanded', String(on));
    drop.inert = !on;
  };
  picker.addEventListener('click', () => openPicker(picker.getAttribute('aria-expanded') !== 'true'));

  /* ---------- День и время ---------- */
  const renderDays = () => {
    const today = moscowNow().date;
    days.replaceChildren(...bookingDays().map((date) => {
      const d = describeDate(date);
      const name = date === today ? 'Сегодня' : date === addDays(today, 1) ? 'Завтра' : d.weekday;
      const label = document.createElement('label');
      label.className = 'day';
      label.innerHTML = `<input type="radio" class="sr-only" name="date" value="${date}" aria-label="${name}, ${d.day} ${d.month}"><span aria-hidden="true"><small>${name}</small><b>${d.day}</b><small>${d.month.slice(0, 3)}</small></span>`;
      return label;
    }));
  };
  const renderParts = () => {
    const date = form.elements.date?.value;
    $$('[data-part]', form).forEach((input) => {
      const part = parts.find((p) => p.id === input.value);
      input.disabled = !!date && !partAvailable(part, date);
      if (input.disabled) input.checked = false;
      const [from, to] = date ? partHours(part, date) : [part.from, part.to];
      $('[data-part-hours]', input.parentElement).textContent = `${from}–${to}`;
    });
  };
  renderDays();
  days.addEventListener('change', renderParts);

  /* ---------- Проверка ---------- */
  const read = () => {
    const f = new FormData(form);
    return {
      services: chosen, master: f.get('master'), date: f.get('date'), part: f.get('part'),
      name: f.get('name'), email: f.get('email'), phone: f.get('phone'), comment: f.get('comment'),
      consent: form.elements.consent.checked, website: f.get('website'), elapsed: Date.now() - born,
    };
  };
  const clearing = new Map();
  const show = (name, message = '') => {
    const field = $(`[data-field="${name}"]`, form);
    const error = $('[data-error]', field);
    if (!error) return;
    field.classList.toggle('is-bad', !!message);
    clearTimeout(clearing.get(name));
    if (message) error.textContent = message;
    // Текст убираем, когда строка уже свернулась, иначе она схлопнется рывком
    else clearing.set(name, setTimeout(() => { error.textContent = ''; }, 400));
    $$('input:not([type=radio]), textarea', field).forEach((i) => { if (i.name !== 'services') i.setAttribute('aria-invalid', String(!!message)); });
  };
  const check = (name) => show(name, validateBooking(read()).errors[name]);

  form.addEventListener('input', (e) => { if (tried && e.target.name) check(e.target.name); });
  form.addEventListener('change', (e) => { if (tried && e.target.name) { check(e.target.name); if (e.target.name === 'date') check('part'); } });
  form.addEventListener('focusout', (e) => { if (['email', 'phone'].includes(e.target.name) && e.target.value) check(e.target.name); });

  const showErrors = (errors) => {
    const order = ['services', 'date', 'part', 'name', 'email', 'phone', 'consent'];
    order.forEach((name) => show(name, errors[name]));
    const name = order.find((n) => errors[n]);
    if (!name) return;
    const first = $(`[data-field="${name}"]`, form);
    $('button, input:not(:disabled), textarea', first)?.focus({ preventScroll: true });
    first.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' });
  };

  /* ---------- Отправка ---------- */
  const summary = (b) => {
    const d = describeDate(b.date);
    const part = parts.find((p) => p.id === b.part);
    const [from, to] = partHours(part, b.date);
    const sum = totals(b.services);
    return [
      ['Услуги', `${names().join(', ')}. ${rub(sum.price)}`],
      ['Мастер', masters.find((m) => m.id === b.master)?.name ?? 'Любой свободный'],
      ['Когда', `${d.day} ${d.month}, с ${from} до ${to}`],
    ];
  };
  const showFail = (b) => {
    const mail = form.dataset.email;
    const body = [...summary(b), ['Имя', b.name], b.phone && ['Телефон', b.phone], b.comment && ['Комментарий', b.comment]].filter(Boolean).map(([k, v]) => `${k}: ${v}`).join('\n');
    const link = document.createElement('a');
    link.href = `mailto:${mail}?subject=${encodeURIComponent('Запись в «Вихор»')}&body=${encodeURIComponent(body)}`;
    link.textContent = `отправьте её письмом на ${mail}`;
    fail.replaceChildren('Заявка не ушла. Попробуйте ещё раз или ', link, ': текст уже подставлен.');
  };
  const busy = (on) => {
    submit.setAttribute('aria-busy', String(on));
    $('[data-submit-text]', submit).textContent = on ? 'Отправляем' : 'Отправить заявку';
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submit.getAttribute('aria-busy') === 'true') return;
    tried = true;
    fail.replaceChildren();
    const data = read();
    const { ok, errors, value } = validateBooking(data);
    showErrors(errors);
    if (!ok) return;

    busy(true);
    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(20_000),
      });
      if (res.status === 422) { showErrors((await res.json()).errors ?? {}); return; }
      if (!res.ok) throw new Error(String(res.status));

      $('[data-done-text]', done).textContent = `${value.name}, ответим на ${value.email}. Если письма долго нет, проверьте папку «Спам».`;
      $('[data-done-list]', done).replaceChildren(...summary(value).map(([k, v]) => {
        const row = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = v;
        row.append(dt, dd);
        return row;
      }));
      form.hidden = true;
      done.hidden = false;
      done.focus({ preventScroll: true });
      scrollTo(root);
    } catch {
      showFail(value);
    } finally {
      busy(false);
    }
  });

  $('[data-again]', done).addEventListener('click', () => {
    const { name, email, phone, consent } = read();
    form.reset();
    Object.assign(form.elements.name, { value: name });
    Object.assign(form.elements.email, { value: email });
    Object.assign(form.elements.phone, { value: phone });
    form.elements.consent.checked = consent;
    tried = false;
    setServices([]);
    renderParts();
    done.hidden = true;
    form.hidden = false;
    scrollTo($('#booking'));
  });

  /* ---------- Переходы из других блоков ---------- */
  $$('[data-pick-master]').forEach((b) => b.addEventListener('click', () => {
    form.elements.master.value = b.dataset.pickMaster;
    scrollTo($('#booking'));
  }));
  $$('[data-want]').forEach((b) => b.addEventListener('click', () => {
    if (!chosen.includes(b.dataset.want)) setServices(toggleService(chosen, b.dataset.want));
    form.elements.comment.value = `Хочу как на фото «${b.dataset.wantTitle}».`;
    scrollTo($('#booking'));
  }));

  // Браузер мог восстановить форму после «Назад»
  addEventListener('pageshow', (e) => { if (e.persisted) { renderDays(); renderParts(); } });
  setServices([]);
  renderParts();
};
