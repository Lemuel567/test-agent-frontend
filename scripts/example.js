// Makes the example that everybody can open without an account, from a real report about OWASP NodeGoat.
// How to renew it, in the folder of the backend:
//   npm run check -- https://github.com/OWASP/NodeGoat --json nodegoat.json
// and then in this folder:
//   node scripts/example.js ../test-agents-backend/nodegoat.json
import { readFile, writeFile } from 'node:fs/promises';

const NAME = 'OWASP NodeGoat';
const SHOWN = 'plain-text-password'; // The flaw on the start page. Everybody understands this one.

const report = JSON.parse(await readFile(process.argv[2], 'utf8'));
const finding = report.findings.find((f) => f.rule === SHOWN);
if (!finding) throw new Error(`The report has no finding "${SHOWN}". Choose another one for the start page.`);

const save = (name, data) => writeFile(new URL(`../src/lib/${name}`, import.meta.url), `${JSON.stringify(data)}\n`);
await save('example-report.json', { ...report, app: { ...report.app, name: NAME }, comparison: null });
// The start page only needs a little of it, so it does not load the rest.
await save('example.json', { name: NAME, verdict: report.verdict, fields: report.fields.map(({ id, name, status, score }) => ({ id, name, status, score })), finding });
