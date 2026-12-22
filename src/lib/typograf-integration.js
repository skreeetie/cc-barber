import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Не даёт предлогам и союзам повисать в конце строки: ставит после них неразрывный пробел. */
export const bindShortWords = (html) =>
  html.replace(/(<(script|style|textarea)\b[\s\S]*?<\/\2>)|>([^<]+)</g, (all, raw, _tag, text) => {
    if (raw) return raw;
    const fixed = text.replace(/(^|[\s(«])([А-ЯЁа-яё]{1,2}|для|под|над|без|при|или|что|как)[ \n]+(?=\S)/g, '$1$2\u00a0')
      .replace(/(^|[\s(«])([а-яё]{1,2})[ \n]+(?=\S)/g, '$1$2\u00a0')
      .replace(/(\d) (?=(мм|см|мин|ч|м)(?![а-яё]))/g, '$1\u00a0');
    return `>${fixed}<`;
  });

const pages = async (dir) =>
  (await readdir(dir, { recursive: true })).filter((f) => f.endsWith('.html')).map((f) => join(dir, f));

export const typograf = () => ({
  name: 'typograf',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      for (const file of await pages(fileURLToPath(dir))) {
        await writeFile(file, bindShortWords(await readFile(file, 'utf8')));
      }
    },
  },
});
