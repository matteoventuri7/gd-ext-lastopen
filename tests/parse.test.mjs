import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const p = require('../src/shared/parse.js');

const ID = '1AbCdEfGhIjKlMnOpQrStUvWxYz012345';

test('fileIdFromUrl', () => {
  assert.equal(p.fileIdFromUrl(`https://drive.google.com/file/d/${ID}/view?usp=sharing`), ID);
  assert.equal(p.fileIdFromUrl(`https://drive.google.com/file/d/${ID}`), ID);
  assert.equal(p.fileIdFromUrl(`https://drive.google.com/open?id=${ID}`), ID);
  assert.equal(p.fileIdFromUrl(`https://docs.google.com/document/d/${ID}/edit`), ID);
  assert.equal(p.fileIdFromUrl('https://drive.google.com/drive/my-drive'), null);
  assert.equal(p.fileIdFromUrl(''), null);
  assert.equal(p.fileIdFromUrl(null), null);
});

test('parsePageCounter: formati validi', () => {
  assert.deepEqual(p.parsePageCounter('3 / 120'), { page: 3, total: 120 });
  assert.deepEqual(p.parsePageCounter('3/120'), { page: 3, total: 120 });
  assert.deepEqual(p.parsePageCounter('Pagina 3 di 120'), { page: 3, total: 120 });
  assert.deepEqual(p.parsePageCounter('Pagina 3 / 120'), { page: 3, total: 120 });
  assert.deepEqual(p.parsePageCounter('Page 7 of 9'), { page: 7, total: 9 });
  assert.deepEqual(p.parsePageCounter('  12 di 40 '), { page: 12, total: 40 });
  assert.deepEqual(p.parsePageCounter('1 / 5'), { page: 1, total: 5 });
});

test('parsePageCounter: altre lingue', () => {
  const cases = {
    'Seite 3 von 120': [3, 120],
    'Page 3 sur 120': [3, 120],
    'Página 3 de 120': [3, 120],
    'Pág. 3 de 120': [3, 120],
    'Pagina 3 van 120': [3, 120],
    'Strona 3 z 120': [3, 120],
    'Sida 3 av 120': [3, 120],
    'PAGE 3 OF 120': [3, 120],
  };
  for (const [text, [page, total]] of Object.entries(cases)) {
    assert.deepEqual(p.parsePageCounter(text), { page, total }, text);
  }
});

test('parsePageCounter: rifiuta testo non valido', () => {
  assert.equal(p.parsePageCounter('5 / 3'), null);
  assert.equal(p.parsePageCounter('0 / 3'), null);
  assert.equal(p.parsePageCounter('12/12/2026'), null);
  assert.equal(p.parsePageCounter('Documento 3 / 4 del progetto finale lunghissimo'), null);
  assert.equal(p.parsePageCounter('100%'), null);
  assert.equal(p.parsePageCounter('Controllo dello zoom della pagina'), null);
  assert.equal(p.parsePageCounter(''), null);
});

test('formatRelative in italiano', () => {
  const now = new Date(2026, 11, 19, 15, 0).getTime();
  assert.equal(p.formatRelative(new Date(2026, 11, 19, 9, 5).getTime(), now, 'it'), 'oggi 09:05');
  assert.equal(p.formatRelative(new Date(2026, 11, 18, 22, 0).getTime(), now, 'it'), 'ieri 22:00');
  assert.equal(p.formatRelative(new Date(2026, 11, 16, 10, 0).getTime(), now, 'it'), '3 giorni fa');
  assert.match(p.formatRelative(new Date(2026, 10, 2).getTime(), now, 'it'), /^2 nov/);
  assert.match(p.formatRelative(new Date(2024, 0, 5).getTime(), now, 'it'), /2024/);
});

test('formatRelative in altre lingue', () => {
  const now = new Date(2026, 11, 19, 15, 0).getTime();
  const today = new Date(2026, 11, 19, 9, 5).getTime();
  const three = new Date(2026, 11, 16, 10, 0).getTime();
  assert.match(p.formatRelative(today, now, 'en'), /^today /);
  assert.match(p.formatRelative(today, now, 'de'), /^heute /);
  assert.match(p.formatRelative(today, now, 'fr'), /^aujourd/);
  assert.match(p.formatRelative(today, now, 'es'), /^hoy /);
  assert.equal(p.formatRelative(three, now, 'en'), '3 days ago');
  assert.equal(p.formatRelative(three, now, 'de'), 'vor 3 Tagen');
});

test('formatPage', () => {
  assert.equal(p.formatPage({ p: 34, n: 120 }), 'p. 34/120');
  assert.equal(p.formatPage({ p: 2 }), 'p. 2');
  assert.equal(p.formatPage({ p: 2, n: 9 }, 'S.'), 'S. 2/9');
  assert.equal(p.formatPage({ t: 1 }), '');
  assert.equal(p.formatPage(null), '');
});
