/** Функция Vercel: принимает заявку с сайта и отправляет её на почту барбершопа. */
import nodemailer from 'nodemailer';
import { validateBooking } from '../src/lib/booking.js';
import { bookingMail } from '../src/lib/booking-mail.js';

const MAX_BODY = 8_000;
const MIN_FILL_TIME = 2_500;

const reply = (status, body) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

const sameOrigin = (request) => {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
};

export async function POST(request) {
  if (!sameOrigin(request)) return reply(403, { error: 'origin' });

  const body = await request.text();
  if (body.length > MAX_BODY) return reply(413, { error: 'size' });

  let input;
  try {
    input = JSON.parse(body);
  } catch {
    return reply(400, { error: 'json' });
  }

  // Скрытое поле заполняют только боты, и делают это мгновенно. Отвечаем «принято», письмо не шлём.
  if (input?.website || !(Number(input?.elapsed) >= MIN_FILL_TIME)) return reply(200, { ok: true });

  const { ok, errors, value } = validateBooking(input);
  if (!ok) return reply(422, { error: 'validation', errors });

  const { SMTP_HOST, SMTP_PORT = '465', SMTP_USER, SMTP_PASS, BOOKING_TO } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.error('Почта не настроена: нужны SMTP_HOST, SMTP_USER и SMTP_PASS');
    return reply(503, { error: 'mail-not-configured' });
  }

  try {
    const transport = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 12_000,
    });
    await transport.sendMail({
      from: { name: 'Сайт «Вихор»', address: SMTP_USER },
      to: BOOKING_TO || SMTP_USER,
      replyTo: { name: value.name, address: value.email },
      ...bookingMail(value),
    });
  } catch (error) {
    // Текст ошибки SMTP может содержать адреса, поэтому в лог пишем только код.
    console.error('Письмо не отправлено:', error.code ?? error.name);
    return reply(502, { error: 'mail-failed' });
  }

  return reply(200, { ok: true });
}
