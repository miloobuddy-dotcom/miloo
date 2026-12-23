import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'i18n');
const en = JSON.parse(readFileSync(join(DIR, 'en.json'), 'utf8'));
const files = ['hi', 'hi-en', 'hinglish', 'ta', 'ta-en', 'te', 'te-en', 'bn', 'bn-en', 'mr', 'mr-en', 'kn', 'kn-en', 'ml', 'ml-en', 'gu', 'gu-en'];
for (const f of files) test(`${f}.json has exactly the English keys`, () => {
  assert.ok(existsSync(join(DIR, f + '.json')), 'file exists');
  const d = JSON.parse(readFileSync(join(DIR, f + '.json'), 'utf8'));
  assert.deepEqual(Object.keys(d).sort(), Object.keys(en).sort());
  for (const [k, v] of Object.entries(d)) assert.ok(typeof v === 'string' && v.trim(), `${k} is empty`);
});
