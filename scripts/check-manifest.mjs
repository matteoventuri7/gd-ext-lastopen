// Verifica che manifest.json sia valido e che tutti i file citati esistano.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const m = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const files = [
  ...Object.values(m.icons || {}),
  ...Object.values(m.action?.default_icon || {}),
  m.action?.default_popup,
  ...(m.content_scripts || []).flatMap((c) => [...(c.js || []), ...(c.css || [])]),
].filter(Boolean);

const missing = files.filter((f) => !existsSync(join(root, f)));
if (m.manifest_version !== 3) missing.push('manifest_version deve essere 3');
if (missing.length) {
  console.error('Problemi:', missing);
  process.exit(1);
}
console.log(`manifest OK: ${files.length} file referenziati, tutti presenti`);
