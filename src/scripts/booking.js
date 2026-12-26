import { $, $$, bump, calm } from './dom.js';
import { services } from '../data/services.js';
import { masters } from '../data/masters.js';
import { betterBundle, bookingDays, isCovered, partAvailable, partHours, parts, toggleService, totals, validateBooking } from '../lib/booking.js';
import { suggestEmail } from '../lib/email-hint.js';
import { describeDate, moscowNow, addDays } from '../lib/moscow.js';
import { duration, phone, plural, rub } from '../lib/format.js';

/** Выбор услуг, мастера и времени переживает перезагрузку вкладки. Имя, почту и телефон не запоминаем. */
const STORE = 'vihor-choice';
const recall = () => { try { return JSON.parse(sessionStorage.getItem(STORE)) ?? {}; } catch { return {}; } };
const remember = (choice) => { try { sessionStorage.setItem(STORE, JSON.stringify(choice)); } catch { /* хранилище выключено */ } };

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
  const recap = $('[data-recap]', form);
  const hint = $('[data-hint]', form);
  const saved = recall();
  const born = Date.now();
  let chosen = [];
  let tried = false;

  /* ---------- Услуги: прайс и форма показывают один и тот же выбор ---------- */
  const names = (ids) => services.filter((s) => ids.includes(s.id)).map((s) => s.title).join(', ');
  const renderServices = () => {
    $$('[data-service]').forEach((i) => { i.checked = chosen.includes(i.value); });
    const sum = totals(chosen);
    bill.hidden = !sum.count;
    if (sum.count) {
      bump($('[data-bill-price]', bill), rub(sum.price));
      $('[data-bill-info]', bill).textContent = `${sum.count} ${plural(sum.count, ['услуга', 'услуги', 'услуг'])}, ${duration(sum.minutes)}`;
    }
    $('[data-picker-value]', picker).textContent = sum.count ? `${names(chosen)}. ${rub(sum.price)}` : 'Выберите из списка';
    const bundle = betterBundle(chosen);
    $$('[data-tip]').forEach((tip) => {
      tip.hidden = !bundle;
      if (!bundle) return;
      $('[data-tip-text]', tip).textContent = `Вместе дешевле на ${rub(bundle.saving)}`;
      $('[data-tip-name]', tip).textContent = ` на «${bundle.title}»`;
    });
    if (tried) check('services');
    sync();
  };
  const setServices = (next) => { chosen = next; renderServices(); };
  $$('[data-service]').forEach((i) => i.addEventListener('change', () => setServices(toggleService(chosen, i.value))));

  // Подсказка после нажатия исчезает, поэтому фокус передаём соседней кнопке
  $$('[data-tip]').forEach((tip) => tip.addEventListener('click', () => {
    const bundle = betterBundle(chosen);
    if (!bundle) return;
    setServices(toggleService(chosen, bundle.id));
    (form.contains(tip) ? picker : $('.btn', bill)).focus({ preventScroll: true });
  }));

  const openPicker = (on) => {
    picker.setAttribute('aria-expanded', String(on));
    drop.inert = !on;
  };
  picker.addEventListener('click', () => openPicker(picker.getAttribute('aria-expanded') !== 'true'));

  /* ---------- День и время ---------- */
  let shown = '';
  const renderDays = () => {
    const today = moscowNow().date;
    const list = bookingDays();
    // Вкладка могла провисеть открытой до завтра. Если дни те же, не трогаем их, чтобы не сбить фокус и прокрутку
    if (shown === `${today} ${list}`) return;
    shown = `${today} ${list}`;
    const picked = form.elements.date?.value;
    days.replaceChildren(...list.map((date) => {
      const d = describeDate(date);
      const name = date === today ? 'Сегодня' : date === addDays(today, 1) ? 'Завтра' : d.weekday;
      const label = document.createElement('label');
      label.className = 'day';
      label.innerHTML = `<input type="radio" class="sr-only" name="date" value="${date}" aria-label="${name}, ${d.day} ${d.month}"><span aria-hidden="true"><small>${name}</small><b>${d.day}</b><small>${d.month.slice(0, 3)}</small></span>`;
      if (date === picked) label.firstChild.checked = true;
      return label;
    }));
  };
  const renderParts = () => {
    const date = form.elements.date?.value;
    $$('[data-part]', form).forEach((input) => {
      const part = parts.find((p) => p.id === input.value);
      input.disabled = !!date && !partAvailable(part, date);
      if (input.disabled) input.checked = false;
      const hours = date ? partHours(part, date) : [part.from, part.to];
      $('[data-part-hours]', input.parentElement).textContent = hours ? hours.join('–') : 'закрыто';
    });
  };
  renderDays();
  days.addEventListener('change', renderParts);

  /* ---------- Сводка: что именно уйдёт в заявке ---------- */
  const describe = ({ services: ids, master, date, part }) => {
    const sum = totals(ids);
    const p = parts.find((x) => x.id === part);
    const d = date && describeDate(date);
    const hours = p && (date ? partHours(p, date) : [p.from, p.to]);
    const when = [d && `${d.day} ${d.month}`, hours && `с ${hours[0]} до ${hours[1]}`].filter(Boolean).join(', ');
    return [
      ['Услуги', names(ids)],
      ['Мастер', masters.find((m) => m.id === master)?.name ?? 'Любой свободный'],
      ['Когда', when || 'День и время не выбраны'],
      ['Итого', `${rub(sum.price)}, ${duration(sum.minutes)}`],
    ];
  };
  const fillList = (dl, rows) => dl.replaceChildren(...rows.map(([k, v]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = k;
    dd.textContent = v;
    row.append(dt, dd);
    return row;
  }));
  const sync = () => {
    if (form.hidden) return; // заявка уже ушла, вспоминать нечего
    const { master, date, part } = read();
    recap.hidden = !chosen.length;
    if (chosen.length) fillList(recap, describe({ services: chosen, master, date, part }));
    remember({ services: chosen, master, date, part });
  };
  form.addEventListener('change', (e) => { if (['master', 'date', 'part'].includes(e.target.name)) sync(); });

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
  form.addEventListener('focusout', ({ target }) => {
    if (target.name === 'phone') target.value = phone(target.value);
    if (['email', 'phone'].includes(target.name) && target.value) check(target.name);
    if (target.name === 'email') offerEmail();
  });

  /* ---------- Опечатка в почте ---------- */
  const offerEmail = () => {
    const better = suggestEmail(form.elements.email.value);
    hint.classList.toggle('is-on', !!better);
    hint.inert = !better;
    if (better) $('[data-hint-use]', hint).textContent = better;
  };
  form.elements.email.addEventListener('input', () => { hint.classList.remove('is-on'); hint.inert = true; });
  $('[data-hint-use]', hint).addEventListener('click', (e) => {
    form.elements.email.value = e.currentTarget.textContent;
    form.elements.email.focus({ preventScroll: true });
    check('email');
    offerEmail();
  });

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
  const showFail = (b) => {
    const mail = form.dataset.email;
    const body = [...describe(b), ['Имя', b.name], b.phone && ['Телефон', b.phone], b.comment && ['Комментарий', b.comment]].filter(Boolean).map(([k, v]) => `${k}: ${v}`).join('\n');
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
    renderDays();
    renderParts();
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
      fillList($('[data-done-list]', done), describe(value));
      form.hidden = true;
      remember({});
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
    done.hidden = true;
    form.hidden = false;
    renderParts();
    setServices([]);
    offerEmail();
    toForm();
  });

  /* ---------- Переходы из других блоков ---------- */
  const toForm = () => {
    if (form.hidden) $('[data-again]', done).click();
    root.focus({ preventScroll: true });
    scrollTo(root);
  };
  $$('[data-pick-master]').forEach((b) => b.addEventListener('click', () => {
    toForm();
    form.elements.master.value = b.dataset.pickMaster;
    sync();
  }));
  $$('[data-want]').forEach((b) => b.addEventListener('click', () => {
    toForm();
    // Стрижка внутри выбранного комплекса уже есть: не меняем комплекс на неё одну
    if (!isCovered(chosen, b.dataset.want)) setServices(toggleService(chosen, b.dataset.want));
    const { comment } = form.elements;
    const own = comment.value.replace(/^Хочу как на фото «[^»]*»\.\n?/, '');
    comment.value = [`Хочу как на фото «${b.dataset.wantTitle}».`, own].filter(Boolean).join('\n').slice(0, comment.maxLength);
  }));

  const refresh = () => { renderDays(); renderParts(); sync(); };
  addEventListener('pageshow', (e) => { if (e.persisted) refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  // Возвращаем прошлый выбор. Прошедшие дни и снятые с прайса услуги отсеются сами
  const restore = (name, value) => {
    const input = $$(`input[name="${name}"]`, form).find((i) => i.value === value && !i.disabled);
    if (input) input.checked = true;
  };
  restore('master', saved.master);
  restore('date', saved.date);
  renderParts();
  restore('part', saved.part);
  setServices(services.map((s) => s.id).filter((id) => Array.isArray(saved.services) && saved.services.includes(id)));
};
