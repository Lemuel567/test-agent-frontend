import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aiName, whereCodeGoes } from '../src/lib/ai.js';
import { duration, size, timeAgo } from '../src/lib/format.js';
import { asRule, asTask, filterFindings, isOut, levelOf, peopleSaid, verdictLevel, whereIs } from '../src/lib/report.js';

const finding = (key, more = {}) => ({
  id: `SENTINEL-${key}`, key, field: 'security', severity: 'high', certainty: 'confirmed', title: `Flaw ${key}`, why: 'It is risky.', fix: 'Change it.', example: null, cwe: null, total: 1,
  places: [{ file: `src/${key}.js`, line: 3, note: 'Look here' }], ...more,
});
const LIST = [finding('a'), finding('b', { severity: 'low' }), finding('c', { field: 'web', places: [{ url: 'https://example.com/shop' }] })];
const keys = (filter, hidden = []) => filterFindings(LIST, hidden, filter).map((f) => f.key).join('');

test('findings can be filtered by field, severity and words', () => {
  assert.equal(keys({}), 'abc');
  assert.equal(keys({ field: 'security' }), 'ab');
  assert.equal(keys({ field: 'security', severity: 'low' }), 'b');
  assert.equal(keys({ text: 'SRC/a.js' }), 'a');
  assert.equal(keys({ text: 'risky example.com' }), 'c');
  assert.equal(keys({ text: 'nothing like this' }), '');
});

test('findings that do not count are kept apart', () => {
  assert.deepEqual(['right', 'wrong', 'fine', undefined].map(isOut), [false, true, true, false]);
  assert.equal(keys({}, ['b']), 'ac');
  assert.equal(keys({ hidden: true }, ['b']), 'b');
});

test('scores have a level', () => {
  assert.deepEqual([100, 90, 89, 70, 69, 40, 39, 0, null].map((s) => levelOf(s).id), ['good', 'good', 'fair', 'fair', 'weak', 'weak', 'poor', 'poor', 'none']);
});

test('a verdict has a level, also without a score', () => {
  const level = (verdict) => verdictLevel({ score: null, ...verdict });
  assert.deepEqual([{ score: 95 }, { score: 12 }, { level: 'stop' }, { level: 'fix' }, { level: 'unfinished' }, { level: 'outside' }, { level: 'unknown' }].map(level), ['good', 'poor', 'poor', 'weak', 'weak', 'none', 'none']);
});

test('a finding can be handed over as a task', () => {
  const places = Array.from({ length: 20 }, (_, i) => ({ file: `src/${i}.js`, line: i + 1 }));
  const task = asTask(finding('a', { places, total: 41, example: 'use(this);', certainty: 'likely' }), 'My shop');
  assert.match(task, /^Please fix this flaw in My shop: Flaw a\n/);
  assert.match(task, /- src\/14\.js, line 15\n- and 26 more\n/);
  assert.match(task, /Example:\nuse\(this\);/);
  assert.match(task, /may be wrong/);
  assert.doesNotMatch(asTask(finding('a', { certainty: 'likely' }), 'My shop', 'right'), /may be wrong/);
  assert.equal(whereIs({}), 'The whole project');
  assert.equal(whereIs({ url: 'https://shop.example/', line: 1 }), 'https://shop.example/');
  assert.equal(whereIs({ url: 'https://shop.example/js/cart.js', line: 40 }), 'https://shop.example/js/cart.js, line 40');
});

test('a finding of an AI model says so, also as a task', () => {
  const task = (check) => asTask(finding('a', { check, certainty: 'likely' }), 'My shop');
  assert.match(task('ai-reader'), /This was found by an AI model and may be wrong, so check each place first\./);
  assert.match(task('js'), /This was found by an automatic check and may be wrong/);
});

test('people hear where their code goes', () => {
  const ai = { name: 'the AI model on this computer', place: 'computer', isGoogle: false };
  assert.deepEqual([aiName(ai), whereCodeGoes(ai)], ['the AI model on this computer', 'Your code stays on this computer.']);
  const google = { name: 'Google', place: 'internet', isGoogle: true };
  assert.equal(aiName(google), 'an AI model from Google');
  assert.match(whereCodeGoes(google), /sent to Google.*may use it.*people there may read it/);
  assert.match(whereCodeGoes({ name: 'ai.example.com', place: 'internet', isGoogle: false }), /sent to ai\.example\.com/);
});

test('what people said is a short sentence', () => {
  assert.equal(peopleSaid({ from: 'likely', right: 1, all: 6 }), 'wrong in 5 of 6 apps');
  assert.equal(peopleSaid({ from: 'potential', right: 5, all: 5 }), 'right in 5 of 5 apps');
});

test('a missed flaw can be handed over as a task', () => {
  const task = asRule({ text: 'The first account has an easy password.', place: 'schema.sql, line 12' });
  assert.match(task, /^Please teach SENTINEL a new rule\. It missed this flaw: The first account has an easy password\.\n\nWhere it was: schema\.sql, line 12\n/);
  assert.doesNotMatch(asRule({ text: 'Something', place: null }), /Where it was|null/);
});

test('times and sizes are easy to read', () => {
  const now = Date.UTC(2026, 5, 20, 12);
  const ago = (seconds) => timeAgo(now - seconds * 1000, now);
  assert.deepEqual([5, 60, 3599, 7200, 86_400 * 3].map(ago), ['just now', '1 minute ago', '59 minutes ago', '2 hours ago', '3 days ago']);
  assert.equal(ago(86_400 * 30), '21 May 2026');
  assert.deepEqual([10, 2048, 5 * 1024 * 1024].map(size), ['1 KB', '2 KB', '5.0 MB']);
  assert.deepEqual([400, 1000, 41_200, 60_000, 125_000].map((ms) => duration(new Date(now - ms).toISOString(), new Date(now).toISOString())), [null, '1 second', '41 seconds', '1 min', '2 min 5 s']);
  assert.equal(duration(null, new Date(now).toISOString()), null);
});

test('the pages and the description of the app name the right number of fields', async () => {
  const { fields } = JSON.parse(await readFile(new URL('../src/lib/example.json', import.meta.url), 'utf8'));
  for (const file of ['public/manifest.webmanifest', 'src/pages/Welcome.jsx', 'src/pages/About.jsx']) {
    const told = [...(await readFile(new URL(`../${file}`, import.meta.url), 'utf8')).matchAll(/\b(\d+) fields\b/g)].map((m) => Number(m[1]));
    assert.ok(told.length > 0 && told.every((n) => n === fields.length), `${file} says ${told.join(' and ') || 'nothing'}, and a report has ${fields.length} fields`);
  }
});
