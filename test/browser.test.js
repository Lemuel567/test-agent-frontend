// Goes through the whole app in a real browser, together with the real backend.
// Skipped where the backend is not installed next to this folder, or where no browser can be started.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { strToU8, zipSync } from 'fflate';
import { build } from 'vite';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const BACKEND = path.resolve(ROOT, process.env.BACKEND_DIR ?? '../test-agents-backend');
const PASSWORD = 'three quiet rivers';
const APP = {
  'package.json': '{"name":"corner-shop","scripts":{"start":"node server.js"}}',
  'server.js': "const express = require('express');\nconst app = express();\napp.get('/sum', (req, res) => {\n  res.json(eval(req.query.sum));\n});\napp.listen(3000);\n",
  'public/index.html': '<!doctype html><html lang="en"><head><title>Corner shop</title></head><body><h1>Corner shop</h1><img src="logo.png"></body></html>',
  Dockerfile: 'FROM node:24-slim\nWORKDIR /app\nCOPY . .\nRUN npm install\nCMD ["node", "server.js"]\n',
  '.env': 'DATABASE_PASSWORD=never-send-this',
  'node_modules/left/index.js': 'module.exports = 1;',
};
const packed = () => ({ name: 'corner-shop.zip', mimeType: 'application/zip', buffer: Buffer.from(zipSync(Object.fromEntries(Object.entries(APP).map(([name, text]) => [name, strToU8(text)])))) });
const LAYOUTS = {
  'a phone': { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true },
  'a computer in dark mode': { viewport: { width: 1280, height: 860 }, colorScheme: 'dark' },
};

// Stands in for the service of an AI model. It finds one flaw, and agrees with everything when it is asked again.
const AI_FLAW = {
  file: 'server.js', line: "app.get('/sum', (req, res) => {", inside: 'GET /sum', kind: 'breaks', title: 'Without a sum, the visitor gets no useful answer',
  why: 'When the address is opened without a sum, the visitor only sees an error.', fix: 'Answer with a short explanation when no sum was sent.', severity: 'medium', certain: true,
};
const aiService = http.createServer(async (req, res) => {
  let body = '';
  for await (const piece of req) body += piece;
  const text = JSON.parse(body).messages[1].content;
  const claims = [...text.matchAll(/^Claim (\d+):/gm)].map(([, n]) => ({ number: Number(n), reason: 'Nothing looks at the sum before it is used.', verdict: 'true', severity: 'high', same_as: 0 }));
  const answer = /colour/.test(text) ? { colour: 'blue' } : claims.length ? { answers: claims } : { flaws: [AI_FLAW] };
  res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(answer) }, finish_reason: 'stop' }] }));
});

let skip = existsSync(path.join(BACKEND, 'node_modules')) ? null : 'the backend is not installed next to this folder';
let folder;
let server;
let browser;
let base;
let axe;
let people = 0;

before(async () => {
  if (skip) return;
  const need = createRequire(path.join(BACKEND, 'package.json'));
  try {
    browser = await need('playwright-core').chromium.launch({ executablePath: process.env.SENTINEL_BROWSER || undefined, args: process.env.SENTINEL_BROWSER_NO_SANDBOX === '1' ? ['--no-sandbox'] : [] });
  } catch (err) {
    skip = `no browser: ${err.message.split('\n')[0]}`;
    return;
  }
  axe = await readFile(need.resolve('axe-core/axe.min.js'), 'utf8');
  folder = await mkdtemp(path.join(tmpdir(), 'sentinel-pages-'));
  for (const [name, content] of Object.entries(APP)) {
    const file = path.join(folder, 'corner-shop', name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content);
  }
  await new Promise((resolve) => aiService.listen(0, '127.0.0.1', resolve));
  await build({ root: ROOT, logLevel: 'error', build: { outDir: path.join(folder, 'dist') } });
  server = spawn(process.execPath, ['src/index.js'], {
    cwd: BACKEND, stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, NODE_NO_WARNINGS: '1', NODE_TEST_CONTEXT: undefined, PORT: '0', HOST: '127.0.0.1', PUBLIC_URL: '', DATA_DIR: path.join(folder, 'data'), FRONTEND_DIR: path.join(folder, 'dist'), ALLOW_LOCAL_SITES: '1', AI_URL: `http://127.0.0.1:${aiService.address().port}/v1`, AI_MODEL: 'made-up-model' },
  });
  base = await new Promise((resolve, reject) => {
    server.stdout.on('data', (d) => /running at (\S+)/.test(d) && resolve(/running at (\S+)/.exec(d)[1]));
    server.on('exit', () => reject(new Error('The backend stopped.')));
  });
});
after(async () => {
  await browser?.close();
  aiService.closeAllConnections();
  aiService.close();
  if (server && server.exitCode === null) {
    server.kill();
    await new Promise((r) => server.on('exit', r));
  }
  if (folder) await rm(folder, { recursive: true, force: true });
});

const journeys = [];
const journey = (name, run, layout = {}) => journeys.push([name, { timeout: 90_000 }, async (t) => {
  if (skip) return t.skip(skip);
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'], ...layout });
  context.setDefaultTimeout(20_000);
  const page = await context.newPage();
  const complaints = [];
  page.on('pageerror', (err) => complaints.push(err.message));
  page.on('console', (m) => /error|warning/.test(m.type()) && !/status of (400|401|403|404|500)/.test(m.text()) && complaints.push(m.text()));
  try {
    await run(page, context);
    return assert.deepEqual(complaints, []);
  } finally {
    await context.close();
  }
}]);

async function signUp(page) {
  const email = `person${++people}@example.com`;
  await page.goto(`${base}/sign-up`);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByRole('heading', { name: 'Your reports' }).waitFor();
  return email;
}

async function start(page) {
  await page.getByLabel('This app is mine').check();
  await page.getByRole('button', { name: 'Start the check' }).click();
  await page.waitForURL(/\/reports\//);
}
const finished = (page) => page.locator('.verdict').waitFor({ timeout: 60_000 });
const score = async (page) => Number.parseInt(await page.locator('.report-top .score').innerText(), 10);
// On a phone, the links at the top are behind a button.
async function goTo(page, name) {
  const menu = page.getByRole('button', { name: 'Menu' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('navigation').getByRole('link', { name }).click();
}

async function looksRight(page, name) {
  await page.evaluate(axe);
  const { violations } = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
  assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes[0].target} ${v.nodes[0].failureSummary}`), [], name);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `${name} is wider than the screen`);
  assert.deepEqual(await page.evaluate(unreadable), [], `${name}: text that cannot be read`);
}

// axe says nothing about the colors in a dialog, because it cannot tell what is behind it. This runs in the page.
function unreadable() {
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const paint = (color, under) => {
    for (const c of [`rgb(${under})`, color]) {
      canvas.fillStyle = c;
      canvas.fillRect(0, 0, 1, 1);
    }
    return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const light = (rgb) => rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  return [...document.querySelectorAll('dialog[open] *')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).flatMap((el) => {
    const layers = [];
    for (let e = el; e; e = e.matches('dialog') ? null : e.parentElement) layers.unshift(getComputedStyle(e).backgroundColor);
    const back = layers.reduce((under, color) => paint(color, under), [255, 255, 255]);
    const [bright, dark] = [light(paint(getComputedStyle(el).color, back)), light(back)].sort((a, b) => b - a);
    const contrast = (bright + 0.05) / (dark + 0.05);
    return contrast < 4.5 ? [`${el.innerText}: ${contrast.toFixed(1)}`] : [];
  });
}

journey('from a folder to a report, and back to an empty list', async (page) => {
  await signUp(page);
  await page.setInputFiles('[data-pick=folder]', path.join(folder, 'corner-shop'));
  await page.getByText('4 files. Installed packages stay on your computer.').waitFor();
  await page.getByText('Left out, because they often hold passwords: corner-shop/.env').waitFor();
  await start(page);
  await finished(page);
  assert.match(await page.title(), /^corner-shop: Not safe to use yet/);
  assert.ok((await score(page)) < 40);
  assert.ok(!(await page.content()).includes('never-send-this'));

  // One finding, from the list to the code.
  const finding = page.locator('.finding:not(.chain)', { hasText: 'User input is run as program code' });
  await finding.locator('summary').click();
  await finding.getByText('server.js, line 4').waitFor();
  assert.match(await finding.locator('.here').innerText(), /eval\(req\.query\.sum\)/);
  await finding.getByRole('button', { name: 'Copy as a task' }).click();
  await finding.getByText('Copied.').waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^Please fix this flaw in corner-shop: User input is run as program code/);

  // Small flaws are folded away until someone wants to see them.
  const small = page.locator('.group', { has: page.getByRole('heading', { name: /^Low/ }) });
  assert.equal(await small.locator('.finding').first().isVisible(), false);
  await small.locator('summary').first().click();
  await small.locator('.finding').first().waitFor();

  // A filter opens a group that was folded, and what is open inside stays open.
  await page.locator('.group', { has: page.getByRole('heading', { name: /^Critical/ }) }).locator('summary').first().click();
  assert.equal(await finding.isVisible(), false);
  await page.getByRole('button', { name: /^Critical/ }).click();
  await page.getByText('1 finding shown').waitFor();
  assert.ok(await finding.getByText('server.js, line 4').isVisible());
  await page.getByRole('button', { name: 'Show all findings' }).click();

  // Other filters.
  const all = await page.locator('.finding:not(.chain)').count();
  await page.getByRole('button', { name: /^Accessibility/ }).click();
  await page.getByRole('heading', { name: 'Accessibility' }).waitFor();
  assert.ok((await page.locator('.finding').count()) < all);
  await page.getByRole('button', { name: 'Show all findings' }).click();
  await page.getByLabel('Search in the findings').fill('server.js program code');
  assert.equal(await page.locator('.finding').count(), 1);
  await page.getByRole('button', { name: 'Show all findings' }).click();

  // What someone says about it changes the score, and can be taken back.
  const before = await score(page);
  await finding.locator('summary').click();
  await finding.getByRole('button', { name: 'Right', exact: true }).click();
  await finding.getByText('You said: right').waitFor();
  await finding.getByRole('button', { name: 'Wrong', exact: true }).click();
  await page.getByText('Marked as wrong: User input').waitFor();
  assert.ok((await score(page)) > before);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'findings-heading');
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.waitForFunction((n) => Number.parseInt(document.querySelector('.report-top .score').innerText, 10) === n, before);
  await finding.getByText('You said: right').waitFor();
  await finding.locator('summary').click();
  await finding.getByRole('button', { name: 'Fine in my app' }).click();
  await page.getByRole('button', { name: 'Show 1 finding that does not count' }).click();
  await finding.locator('summary').click();
  await finding.getByText('You said: fine in my app').waitFor();
  await finding.getByRole('button', { name: 'Count it again' }).click();
  await page.waitForFunction((n) => Number.parseInt(document.querySelector('.report-top .score').innerText, 10) === n, before);

  // The other parts of the report.
  await page.getByRole('link', { name: 'Server addresses' }).click();
  await page.getByRole('cell', { name: '/sum' }).waitFor();
  await page.getByRole('link', { name: 'What was checked' }).click();
  await page.getByRole('rowheader', { name: 'JavaScript and TypeScript code' }).waitFor();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download as text' }).click()]);
  assert.match(await readFile(await download.path(), 'utf8'), /^# Report: corner-shop\n/);

  // Deleting asks first.
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete the report' }).click();
  await page.getByText('Your reports will appear here.').waitFor();
});

journey('chains lead to their flaws, and things to try can be ticked off', async (page) => {
  await signUp(page);
  await page.setInputFiles('[data-pick=folder]', path.join(folder, 'corner-shop'));
  await start(page);
  await finished(page);
  const chain = page.locator('.chain', { hasText: 'One request can take over the whole server' });
  await chain.locator('summary').click();
  const second = chain.getByRole('button').nth(1);
  const title = await second.innerText();
  await second.click();
  const flaw = page.locator('.finding[open]:not(.chain)', { hasText: title });
  await flaw.getByText('Dockerfile, line').first().waitFor();
  assert.ok((await page.evaluate(() => document.activeElement.innerText)).includes(title), 'the keyboard is at the flaw');

  // A chain ends when one of its flaws is fine.
  await flaw.getByRole('button', { name: 'Fine in my app' }).click();
  await page.getByText(`Marked as fine in your app: ${title}`).waitFor();
  assert.equal(await chain.count(), 0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await chain.waitFor();

  await page.getByRole('link', { name: 'Try it yourself' }).click();
  await page.getByText(/^0 of \d+ done\./).waitFor();
  await page.getByLabel('Use the largest letters').check();
  await page.reload();
  await page.getByText(/^1 of \d+ done\./).waitFor();
  assert.ok(await page.getByLabel('Use the largest letters').isChecked());
  await page.getByLabel('Use the largest letters').uncheck();
  await page.getByText(/^0 of \d+ done\./).waitFor();
  assert.equal(await page.evaluate(() => localStorage.length), 0);

  // Nothing stays behind in the browser when the account is gone.
  await page.getByLabel('Use the largest letters').check();
  assert.equal(await page.evaluate(() => localStorage.length), 1);
  await page.getByRole('link', { name: 'Account' }).click();
  await page.getByLabel('Your password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: /^Delete my account/ }).click();
  await page.getByRole('heading', { name: 'Have your app inspected' }).waitFor();
  assert.equal(await page.evaluate(() => localStorage.length), 0);
});

journey('answers teach SENTINEL, and a person decides what it uses', async (page) => {
  await signUp(page);
  const title = 'The page does not say what language it is in';
  // No other journey hands in a page like this one, because a lesson holds for everybody.
  const files = { 'index.html': strToU8('<!doctype html><html><head><title>Notes</title><meta name="viewport" content="width=device-width"></head><body><h1>Notes</h1></body></html>') };
  const flaw = page.locator('.finding', { hasText: title });
  const handIn = async (name, mayLearn) => {
    await page.goto(base);
    await page.setInputFiles('[data-pick=zip]', { name: `${name}.zip`, mimeType: 'application/zip', buffer: Buffer.from(zipSync(files)) });
    await page.getByLabel('SENTINEL may learn').setChecked(mayLearn);
    await start(page);
    await finished(page);
    await flaw.locator('summary').click();
  };
  for (const name of ['one', 'two', 'three', 'four']) {
    await handIn(name, name !== 'one');
    await flaw.getByRole('button', { name: 'Wrong', exact: true }).click();
    // Without the box, the answer only counts here. It can still be allowed.
    if (name === 'one') await page.getByRole('button', { name: 'Let SENTINEL learn from this app' }).click();
    await page.getByText('SENTINEL can learn from this.').waitFor();
    assert.ok(await page.getByLabel('SENTINEL may learn').isChecked());
  }
  await page.getByRole('button', { name: 'It missed a flaw' }).click();
  await page.getByLabel('What did it miss?').fill('The notes can be read by everybody.');
  await looksRight(page, 'the form for a missed flaw');
  await page.getByRole('button', { name: 'Send the note' }).click();
  await page.getByText('Your note is on the list for new rules.').waitFor();

  await page.goto(base);
  await page.getByRole('link', { name: 'Decide if it is used' }).click();
  await page.getByText('In the exam: 4 mistakes without this lesson, 0 with it.').waitFor();
  await page.getByRole('button', { name: 'Copy as a task' }).click();
  await page.getByText('Copied').waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /It missed this flaw: The notes can be read by everybody\./);
  await looksRight(page, 'the lessons');
  await page.getByRole('button', { name: `Use it: ${title}` }).click();
  await page.getByText('SENTINEL uses this from the next check on.').waitFor();
  assert.ok(await page.evaluate(() => document.activeElement !== document.body), 'the keyboard is still on the page');

  await handIn('five', false);
  await flaw.locator('.tag', { hasText: 'Check by hand' }).waitFor();
  await flaw.getByText('this kind of finding was wrong in 4 of 4 apps').waitFor();
  await page.getByRole('link', { name: 'What it learned' }).click();
  await page.getByRole('button', { name: `Stop using it: ${title}` }).click();
  await page.getByText('SENTINEL no longer uses this.').waitFor();
  await page.getByRole('button', { name: 'Remove' }).click();
  await page.getByText('The list is empty.').waitFor();
});

for (const [name, layout] of Object.entries(LAYOUTS)) journey(`an AI model reads along when someone allows it, on ${name}`, async (page) => {
  await signUp(page);
  // With a service on the internet, the form says what happens with the code.
  await page.route('**/api/auth/me', async (route) => {
    const response = await route.fetch();
    const answer = await response.json();
    answer.settings.ai = { name: 'Google', place: 'internet', isGoogle: true, mayUse: true };
    await route.fulfill({ response, json: answer });
  });
  await page.reload();
  const google = page.getByRole('checkbox', { name: /^Let an AI model from Google read this app too/ });
  assert.equal(await google.isChecked(), false);
  await page.getByText('Google may use it to improve its products, and people there may read it.').waitFor();
  await google.check();
  await page.getByText('deleted from this server after the check').waitFor();
  await looksRight(page, 'the form with Google');
  await page.goto(`${base}/privacy`);
  await page.getByRole('heading', { name: 'If you let an AI model read your app' }).waitFor();
  await page.getByText('unless you allow an AI model to read it').waitFor();
  await looksRight(page, 'the privacy page with Google');
  await page.unroute('**/api/auth/me');

  await page.goto(base);
  await page.setInputFiles('[data-pick=zip]', packed());
  await page.getByRole('checkbox', { name: /^Let the AI model on this computer read this app too/ }).check();
  await page.getByText('Your code stays on this computer.').waitFor();
  await start(page);
  await finished(page);
  const flaw = page.locator('.finding:not(.chain)', { hasText: AI_FLAW.title });
  await flaw.getByText('Found by AI').waitFor();
  await flaw.locator('summary').click();
  await flaw.getByText('An AI model found this. It can easily be wrong, so look at the code yourself first.').waitFor();
  await flaw.getByText('server.js, line 3').waitFor();
  const own = page.locator('.finding:not(.chain)', { hasText: 'User input is run as program code' });
  assert.equal(await own.getByText('Found by AI').count(), 0);
  await own.locator('summary').click();
  await own.getByText('An AI model looked at this too and agrees: Nothing looks at the sum before it is used.').waitFor();
  await looksRight(page, 'findings of an AI model');
  await page.getByRole('link', { name: 'What was checked' }).click();
  await page.getByText(/^The AI model made-up-model read all \d files\.$/).waitFor();

  // The next time, the box shows the earlier choice, because the code stays here.
  await page.getByRole('link', { name: 'Check again' }).click();
  assert.equal(await page.getByRole('checkbox', { name: /^Let the AI model on this computer/ }).isChecked(), true);

  await page.goto(`${base}/account`);
  await page.getByRole('button', { name: 'See if it works' }).click();
  await page.getByText('It works. made-up-model answered.').waitFor();
  await looksRight(page, 'the account page with an AI model');
}, layout);

journey('checking again after a fix shows what changed', async (page) => {
  await signUp(page);
  await page.setInputFiles('[data-pick=folder]', path.join(folder, 'corner-shop'));
  await start(page);
  await finished(page);
  const old = await score(page);
  const fixed = path.join(folder, 'fixed', 'corner-shop');
  await cp(path.join(folder, 'corner-shop'), fixed, { recursive: true });
  await writeFile(path.join(fixed, 'server.js'), APP['server.js'].replace('eval(req.query.sum)', 'Number(req.query.sum)'));
  await page.getByRole('link', { name: 'Check again' }).click();
  await page.getByRole('heading', { name: 'Check corner-shop again' }).waitFor();
  await page.setInputFiles('[data-pick=folder]', fixed);
  await start(page);
  await finished(page);
  await page.getByRole('link', { name: 'Since last time' }).click();
  await page.getByText(`The score went up from ${old} to ${await score(page)}.`).waitFor();
  assert.match(await page.locator('section', { has: page.getByRole('heading', { name: /^Fixed/ }) }).innerText(), /User input is run as program code/);
});

journey('a live address is visited and shown with pictures', async (page) => {
  const { startSites } = await import(pathToFileURL(path.join(BACKEND, 'test/sites.js')));
  const sites = await startSites();
  try {
    await signUp(page);
    await page.getByText('Live address', { exact: true }).click();
    await page.getByLabel('Address of the site').fill(sites.flawed);
    await start(page);
    await finished(page);
    // The outside alone gets no total score.
    assert.equal(await page.locator('.report-top .score').count(), 0);
    await page.getByText('Only the outside was checked', { exact: false }).first().waitFor();
    await page.getByRole('link', { name: 'What was checked' }).click();
    await page.getByRole('heading', { name: 'The live site' }).waitFor();
    const did = await page.locator('section', { has: page.getByRole('heading', { name: 'The live site' }) }).locator('.numbers').innerText();
    assert.match(did, /\b[2-9] pages opened[\s\S]*1 script read[\s\S]*lines looked at[\s\S]*requests to the site[\s\S]*(?:second|min).* for the whole check/);
    for (const name of ['The first page on a computer', 'The first page on a phone']) {
      assert.ok(await page.getByAltText(name).evaluate((img) => img.decode().then(() => img.naturalWidth > 100)));
    }
    assert.ok(sites.seen.every((line) => /^(GET|HEAD) /.test(line) && !/logout|delete/.test(line)));

    // The next step is the code, together with the same address.
    await page.getByRole('link', { name: 'Hand in the code too' }).click();
    await page.getByRole('heading', { name: /^Hand in the code of / }).waitFor();
    assert.equal(await page.getByLabel(/^Is it online too/).inputValue(), sites.flawed);
    assert.ok(await page.getByText('Folder or ZIP', { exact: true }).locator('input').isChecked());
  } finally {
    sites.stop();
  }
});

journey('problems are explained where they happen', async (page) => {
  await page.goto(`${base}/sign-up`);
  await page.getByLabel('Email address').fill('new@example.com');
  await page.getByLabel('Password', { exact: true }).fill('password123');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByRole('alert').getByText('too easy to guess').waitFor();

  await signUp(page);
  await page.getByLabel('This app is mine').check();
  await page.getByRole('button', { name: 'Start the check' }).click();
  await page.getByRole('alert').getByText('Choose your project folder or a ZIP file first.').waitFor();
  await page.setInputFiles('[data-pick=zip]', { name: 'shop.zip', mimeType: 'application/zip', buffer: Buffer.from('this is not a zip') });
  await page.getByRole('button', { name: 'Start the check' }).click();
  await page.getByRole('alert').getByText('This is not a ZIP file.').waitFor();
  await page.getByText('GitHub link', { exact: true }).click();
  await page.getByLabel('Address of the project on GitHub').fill('https://example.com/shop');
  await page.getByRole('button', { name: 'Start the check' }).click();
  await page.getByRole('alert').getByText('That does not look like a GitHub link').waitFor();

  // A site that nobody answers at.
  const closed = http.createServer().listen(0, '127.0.0.1');
  await new Promise((r) => closed.on('listening', r));
  const { port } = closed.address();
  await new Promise((r) => closed.close(r));
  await page.getByText('Live address', { exact: true }).click();
  await page.getByLabel('Address of the site').fill(`http://127.0.0.1:${port}/`);
  await page.getByRole('button', { name: 'Start the check' }).click();
  await page.getByRole('heading', { name: /could not be checked/ }).waitFor();
  await page.getByRole('button', { name: 'Remove from the list' }).click();
  await page.getByRole('button', { name: 'Remove it' }).click();
  await page.getByText('Your reports will appear here.').waitFor();
});

journey('the page says so when the server has to wake up first', async (page) => {
  await signUp(page);
  let wakeUp;
  const isAwake = new Promise((resolve) => { wakeUp = resolve; });
  await page.route('**/api/learning', async (route) => {
    await isAwake;
    await route.continue();
  });
  await page.getByRole('link', { name: 'What it learned' }).click();
  const hint = page.getByText('Waiting for the server.');
  assert.equal(await hint.count(), 0);
  await hint.waitFor({ timeout: 8000 });
  await looksRight(page, 'waiting for the server');
  wakeUp();
  await hint.waitFor({ state: 'detached' });
  await page.getByRole('heading', { name: 'How it learns' }).waitFor();
  await page.getByRole('row', { name: /Real security holes/ }).waitFor();
});

journey('a check that failed can be tried again without typing everything once more', async (page) => {
  await signUp(page);
  await page.getByText('Live address', { exact: true }).click();
  const address = 'http://127.0.0.1:1/shop';
  await page.getByLabel('Address of the site').fill(address);
  await start(page);
  await page.getByRole('heading', { name: /could not be checked/ }).waitFor();
  await page.getByRole('link', { name: 'Try again' }).click();
  await page.getByRole('heading', { name: 'Check an app' }).waitFor();
  assert.equal(await page.getByLabel('Address of the site').inputValue(), address);

  // The comparison with an earlier report is not lost either.
  await page.getByText('Folder or ZIP', { exact: true }).click();
  await page.setInputFiles('[data-pick=folder]', path.join(folder, 'corner-shop'));
  await page.getByLabel(/^Is it online too/).fill('');
  await start(page);
  await finished(page);
  await page.getByRole('link', { name: 'Check again' }).click();
  await page.getByText('Live address', { exact: true }).click();
  await page.getByLabel('Address of the site').fill(address);
  await start(page);
  await page.getByRole('heading', { name: /could not be checked/ }).waitFor();
  await page.getByRole('link', { name: 'Try again' }).click();
  await page.getByRole('heading', { name: 'Check corner-shop again' }).waitFor();
  assert.equal(await page.getByLabel('Address of the site').inputValue(), address);
});

journey('the menu of a phone opens, closes and leads on', async (page) => {
  await signUp(page);
  const menu = page.getByRole('button', { name: 'Menu' });
  const link = page.getByRole('navigation').getByRole('link', { name: 'Account' });
  assert.equal(await link.isVisible(), false);
  await menu.click();
  await link.waitFor();
  await looksRight(page, 'the open menu');
  await page.keyboard.press('Escape');
  await link.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.activeElement.innerText.trim()), 'Menu', 'the keyboard is back at the button');
  await menu.click();
  await link.click();
  await page.getByRole('heading', { name: 'Your account', exact: true }).waitFor();
  assert.equal(await link.isVisible(), false, 'the menu is closed on the next page');
  await menu.click();
  await page.goBack();
  await page.getByRole('heading', { name: 'Check an app' }).waitFor();
  assert.equal(await link.isVisible(), false, 'going back closes the menu');
  await menu.click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  const asked = page.getByRole('dialog', { name: 'Sign out?' });
  await looksRight(page, 'the question before signing out');
  await asked.getByRole('button', { name: 'Stay signed in' }).click();
  assert.equal(await asked.count(), 0, 'staying signed in closes the question');
  await page.getByRole('heading', { name: 'Check an app' }).waitFor();
  await menu.click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await asked.getByRole('button', { name: 'Sign out' }).click();
  await page.getByText('You are signed out. See you next time.').waitFor();
  await looksRight(page, 'the page after signing out');
}, LAYOUTS['a phone']);

journey('someone without an account can look at a whole report', async (page) => {
  await page.goto(base);
  await page.getByRole('link', { name: 'See an example report' }).click();
  await page.getByText('This is an example').waitFor();
  await page.getByRole('heading', { name: 'OWASP NodeGoat' }).waitFor();
  assert.equal(await page.evaluate(() => scrollY), 0);
  const flaw = page.locator('.finding:not(.chain)', { hasText: 'Passwords are stored or compared as plain text' });
  await flaw.locator('summary').click();
  await flaw.getByRole('heading', { name: 'How to fix it' }).waitFor();
  // Nobody can answer in an example, and nothing is kept about it.
  for (const name of ['Right', 'Delete', 'Check again', 'It missed a flaw']) assert.equal(await page.getByRole('button', { name, exact: true }).or(page.getByRole('link', { name, exact: true })).count(), 0, name);
  for (const [name, heading] of [['Try it yourself', 'Things only you can try'], ['Server addresses', 'Addresses your server answers'], ['What was checked', 'What was checked']]) {
    await page.getByRole('link', { name }).click();
    await page.getByRole('heading', { name: heading }).first().waitFor();
  }
  await page.getByRole('link', { name: 'Check your own app' }).click();
  await page.waitForURL(/\/sign-up$/);
});

journey('a password can be changed, and is only shown when someone asks for it', async (page, context) => {
  const email = await signUp(page);
  await page.getByRole('link', { name: 'Account' }).click();
  const [now, next] = [page.getByLabel('Password you have now', { exact: true }), page.getByLabel('New password', { exact: true })];
  const change = page.getByRole('button', { name: 'Change the password' });
  await now.fill('wrong password');
  await next.fill('four green lanterns');
  assert.equal(await next.getAttribute('type'), 'password');
  await page.getByRole('button', { name: 'Show: New password' }).click();
  assert.equal(await next.getAttribute('type'), 'text');
  await change.click();
  await page.getByRole('alert').getByText('The password is not right.').waitFor();
  await now.fill(PASSWORD);
  await next.fill('password123');
  await change.click();
  await page.getByRole('alert').getByText('too easy to guess').waitFor();
  await next.fill('four green lanterns');
  await change.click();
  await page.getByRole('status').getByText('Your password is changed.').waitFor();
  assert.deepEqual([await now.inputValue(), await next.inputValue()], ['', '']);
  await looksRight(page, 'after changing the password');
  await page.reload();
  await page.getByText(`You are signed in as ${email}.`).waitFor();

  await context.clearCookies();
  await page.goto(`${base}/sign-in`);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('alert').getByText('The email address or password is not right.').waitFor();
  await page.getByLabel('Password', { exact: true }).fill('four green lanterns');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('heading', { name: 'Your reports' }).waitFor();
});

journey('a running check can be stopped', async (page) => {
  const silent = http.createServer(() => {}).listen(0, '127.0.0.1');
  await new Promise((r) => silent.on('listening', r));
  try {
    await signUp(page);
    await page.getByText('Live address', { exact: true }).click();
    await page.getByLabel('Address of the site').fill(`http://127.0.0.1:${silent.address().port}/`);
    await start(page);
    await page.getByRole('progressbar').waitFor();
    await page.getByRole('button', { name: 'Stop the check' }).click();
    await page.getByRole('button', { name: 'Stop it' }).click();
    await page.getByText('Your reports will appear here.').waitFor();
  } finally {
    silent.closeAllConnections();
    silent.close();
  }
});

journey('an ended session leads to the sign-in page and back, and reports stay private', async (page, context) => {
  const email = await signUp(page);
  await page.setInputFiles('[data-pick=folder]', path.join(folder, 'corner-shop'));
  await start(page);
  await finished(page);
  const address = page.url();
  await context.clearCookies();
  await page.reload();
  await page.getByText('Please sign in to see this page.').waitFor();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await finished(page);
  assert.equal(page.url(), address);

  // Signing out without a connection does not pretend to have worked.
  await page.route('**/api/auth/logout', (route) => route.fulfill({ status: 500, json: { error: 'Down' } }));
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('alert').getByText('You are still signed in').waitFor();
  await page.unroute('**/api/auth/logout');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await page.getByText('You are signed out. See you next time.').waitFor();
  assert.equal(await page.getByText('You are still signed in').count(), 0);
  await signUp(page);
  await page.goto(address);
  await page.getByText('This report does not exist, or it belongs to another account.').waitFor();

  await page.getByRole('link', { name: 'Account' }).click();
  await page.getByLabel('Your password', { exact: true }).fill('wrong password');
  await page.getByRole('button', { name: /^Delete my account/ }).click();
  await page.getByRole('alert').getByText('The password is not right.').waitFor();
  await page.getByLabel('Your password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: /^Delete my account/ }).click();
  await page.getByRole('heading', { name: 'Have your app inspected' }).waitFor();
});

journey('a trial server says until when it keeps everything', async (page) => {
  await page.route('**/api/auth/me', async (route) => {
    const response = await route.fetch();
    const answer = await response.json();
    answer.settings.keptUntil = Date.UTC(2031, 0, 24, 12);
    await route.fulfill({ response, json: answer });
  });
  await page.goto(`${base}/sign-up`);
  await page.getByText('accounts and reports are kept until 24 January 2031.').waitFor();
  await looksRight(page, 'making an account on a trial server');
  await signUp(page);
  await page.getByText('accounts and reports are kept until 24 January 2031.').waitFor();
  await looksRight(page, 'the reports on a trial server');
  await page.getByRole('link', { name: 'Your data' }).click();
  await page.getByText('It keeps all of this until 24 January 2031.').waitFor();
  await page.unroute('**/api/auth/me');
  await page.reload();
  await page.getByText('One cookie keeps you signed in').waitFor();
  assert.equal(await page.getByText('trial server').count(), 0);
}, LAYOUTS['a phone']);

journey('the whole report can be printed', async (page) => {
  await signUp(page);
  await page.setInputFiles('[data-pick=folder]', path.join(folder, 'corner-shop'));
  await start(page);
  await finished(page);
  // Also when someone uses the menu of the browser, on another part of the report.
  await page.getByRole('link', { name: 'What was checked' }).click();
  await page.getByRole('heading', { name: 'What needs a person' }).waitFor();
  await page.evaluate(() => window.addEventListener('beforeprint', () => { window.printed = document.body.innerText; }));
  await page.pdf();
  const printed = await page.evaluate(() => window.printed);
  for (const part of ['One request can take over the whole server', 'User input is run as program code', 'How to fix it', 'Things only you can try', 'What needs a person']) assert.ok(printed.includes(part), part);
  await page.waitForFunction(() => !document.querySelector('.printed'));
  await page.getByRole('link', { name: /^Findings/ }).click();
  await page.evaluate(() => { window.print = () => { window.asked = true; }; });
  await page.getByRole('button', { name: 'Print or save as PDF' }).click();
  assert.ok(await page.evaluate(() => window.asked));
  await page.getByLabel('Search in the findings').waitFor();
});

for (const [layoutName, layout] of Object.entries(LAYOUTS)) {
  journey(`every page is accessible and fits on ${layoutName}`, async (page) => {
    for (const address of ['/', '/sign-in', '/sign-up', '/about', '/privacy', '/example', '/not-a-page']) {
      await page.goto(base + address);
      await page.getByRole('heading', { level: 1 }).waitFor();
      await looksRight(page, address);
    }
    await signUp(page);
    // Phones hand in a ZIP, because many of them cannot choose a folder.
    await page.setInputFiles('[data-pick=zip]', packed());
    await looksRight(page, 'the form');
    await start(page);
    await finished(page);
    for (const summary of (await page.locator('.finding summary').all()).slice(0, 3)) await summary.click();
    await looksRight(page, 'the findings');
    await page.getByRole('link', { name: 'Try it yourself' }).click();
    await page.getByLabel('Type unusual text').check();
    await looksRight(page, 'things to try');
    await page.getByRole('link', { name: 'What was checked' }).click();
    await looksRight(page, 'what was checked');
    await page.getByRole('link', { name: 'Server addresses' }).click();
    await looksRight(page, 'the addresses of the server');
    await goTo(page, 'Account');
    await page.getByRole('heading', { name: 'Change your password' }).waitFor();
    await looksRight(page, 'the account');
    await page.goBack();
    await goTo(page, 'What it learned');
    await page.getByRole('heading', { name: 'How it learns' }).waitFor();
    await looksRight(page, 'what it learned');
    await page.goBack();
    await page.getByRole('button', { name: 'Delete' }).click();
    await looksRight(page, 'the question before deleting');
  }, layout);
}

// Each journey has its own person and its own browser window, so a few can run at the same time.
describe('the whole app in a browser', { concurrency: 3 }, () => {
  for (const args of journeys) test(...args);
});
