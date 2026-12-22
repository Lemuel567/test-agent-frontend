import assert from 'node:assert/strict';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { filesFromDrop, isPrivate, isWanted, MOST_TEXT, PackError, packFiles } from '../src/lib/pack.js';

const item = (path, content) => ({ path, file: new File([content], path.split('/').at(-1), { lastModified: Date.UTC(2026, 0, 2) }) });
const opened = async ({ blob }) => unzipSync(new Uint8Array(await blob.arrayBuffer()));
const text = (bytes) => new TextDecoder().decode(bytes);

test('installed packages and tool folders stay behind', () => {
  for (const path of ['shop/node_modules/a/index.js', 'shop/.git/config', 'shop/venv/lib/x.py', 'shop/.next/a.js', 'shop/.DS_Store']) assert.equal(isWanted(path), false, path);
  for (const path of ['shop/src/a.js', 'shop/node_modules_list.md', 'shop/.github/workflows/test.yml', 'shop/dist/app.js', 'shop/.gitignore']) assert.equal(isWanted(path), true, path);
});

test('private settings files are recognised', () => {
  for (const path of ['a/.env', 'a/.env.local', 'a/.env.production.local', '.ENV']) assert.equal(isPrivate(path), true, path);
  for (const path of ['a/.env.example', 'a/.env.sample', 'a/env.js', 'a/.envrc.md']) assert.equal(isPrivate(path), false, path);
});

test('a folder is packed without private files and without the content of pictures', async () => {
  const packed = await packFiles([
    item('shop/index.js', 'hello();\n'), item('shop/.env', 'PASSWORD=very-secret'), item('shop/logo.png', 'real picture'), item('shop/node_modules/x/a.js', 'x'), item('shop/ü/ö.js', 'ok'),
  ]);
  assert.equal(packed.name, 'shop');
  assert.deepEqual(packed.left, ['shop/.env']);
  const files = await opened(packed);
  assert.deepEqual(Object.keys(files).sort(), ['shop/index.js', 'shop/logo.png', 'shop/ü/ö.js']);
  assert.equal(text(files['shop/index.js']), 'hello();\n');
  assert.equal(files['shop/logo.png'].length, 'real picture'.length);
  assert.ok(files['shop/logo.png'].every((b) => b === 0));
});

test('a very large file keeps its size but not its content', async () => {
  const large = MOST_TEXT + 1_500_000;
  const files = await opened(await packFiles([item('a/data.json', new Uint8Array(large).fill(97))]));
  assert.equal(files['a/data.json'].length, large);
  assert.equal(files['a/data.json'][0], 0);
});

test('a folder with nothing to check gets a clear answer', async () => {
  await assert.rejects(packFiles([item('a/node_modules/x.js', 'x'), item('a/.env', 'x')]), PackError);
});

test('a dropped folder is walked completely, but skipped folders are never opened', async () => {
  const file = (name) => ({ name, isFile: true, isDirectory: false, file: (ok) => ok(new File(['x'], name)) });
  // Browsers hand out the content of a folder in portions.
  const folder = (name, children) => ({ name, isFile: false, isDirectory: true, createReader: () => {
    const portions = [children.slice(0, 1), children.slice(1), []];
    return { readEntries: (ok) => ok(portions.shift()) };
  } });
  const packages = { name: 'node_modules', isFile: false, isDirectory: true, createReader: () => assert.fail('node_modules was opened') };
  const shop = folder('shop', [file('a.js'), folder('src', [file('b.js'), file('c.js')]), packages]);
  const { files, isFolder } = await filesFromDrop({ items: [{ webkitGetAsEntry: () => shop }], files: [] });
  assert.equal(isFolder, true);
  assert.deepEqual(files.map((f) => f.path), ['shop/a.js', 'shop/src/b.js', 'shop/src/c.js']);
});
