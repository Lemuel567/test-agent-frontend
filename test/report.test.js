import assert from 'node:assert/strict';
import { test } from 'node:test';
import { size, timeAgo } from '../src/lib/format.js';
import { asTask, filterFindings, levelOf, whereIs } from '../src/lib/report.js';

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

test('findings marked as not a problem are kept apart', () => {
  assert.equal(keys({}, ['b']), 'ac');
  assert.equal(keys({ hidden: true }, ['b']), 'b');
});

test('scores have a level', () => {
  assert.deepEqual([100, 90, 89, 70, 69, 40, 39, 0, null].map((s) => levelOf(s).id), ['good', 'good', 'fair', 'fair', 'weak', 'weak', 'poor', 'poor', 'none']);
});

test('a finding can be handed over as a task', () => {
  const places = Array.from({ length: 20 }, (_, i) => ({ file: `src/${i}.js`, line: i + 1 }));
  const task = asTask(finding('a', { places, total: 41, example: 'use(this);', certainty: 'likely' }), 'My shop');
  assert.match(task, /^Please fix this flaw in My shop: Flaw a\n/);
  assert.match(task, /- src\/14\.js, line 15\n- and 26 more\n/);
  assert.match(task, /Example:\nuse\(this\);/);
  assert.match(task, /may be wrong/);
  assert.equal(whereIs({}), 'The whole project');
});

test('times and sizes are easy to read', () => {
  const now = Date.UTC(2026, 5, 20, 12);
  const ago = (seconds) => timeAgo(now - seconds * 1000, now);
  assert.deepEqual([5, 60, 3599, 7200, 86_400 * 3].map(ago), ['just now', '1 minute ago', '59 minutes ago', '2 hours ago', '3 days ago']);
  assert.equal(ago(86_400 * 30), '21 May 2026');
  assert.deepEqual([10, 2048, 5 * 1024 * 1024].map(size), ['1 KB', '2 KB', '5.0 MB']);
});
