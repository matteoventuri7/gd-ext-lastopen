import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { T } from '../scripts/build-locales.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const placeholders = (s) => (s.match(/\$\d/g) || []).sort().join(',');

test('ogni lingua ha tutte le chiavi e gli stessi segnaposto dell\'inglese', () => {
  for (const [lang, table] of Object.entries(T)) {
    for (const [key, en] of Object.entries(T.en)) {
      assert.ok(table[key], `${lang}.${key} mancante`);
      assert.equal(placeholders(table[key]), placeholders(en), `${lang}.${key}: segnaposto diversi`);
    }
  }
});

test('_locales è allineato alla tabella (rigenera con node scripts/build-locales.mjs)', () => {
  const dirs = readdirSync(join(root, '_locales')).sort();
  assert.deepEqual(dirs, Object.keys(T).sort());
  for (const lang of dirs) {
    const msgs = JSON.parse(readFileSync(join(root, '_locales', lang, 'messages.json'), 'utf8'));
    for (const [key, text] of Object.entries(T[lang])) {
      assert.equal(msgs[key].message, text.replace(/\$(\d)/g, '$ARG$1$'), `${lang}.${key}`);
    }
  }
});

test('le chiavi usate nel codice esistono', () => {
  const files = ['src/content/decorator.js', 'src/content/resume.js', 'src/shared/i18n.js', 'popup/popup.js', 'popup/popup.html', 'manifest.json'];
  const used = new Set();
  for (const f of files) {
    const src = readFileSync(join(root, f), 'utf8');
    for (const m of src.matchAll(/\bt\('([A-Za-z]+)'/g)) used.add(m[1]);
    for (const m of src.matchAll(/data-i18n(?:-[a-z-]+)?="([A-Za-z]+)"/g)) used.add(m[1]);
    for (const m of src.matchAll(/__MSG_([A-Za-z]+)__/g)) used.add(m[1]);
  }
  for (const k of used) assert.ok(T.en[k], `chiave usata ma non tradotta: ${k}`);
});
