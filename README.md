# SENTINEL, the web pages

Hand in an app, watch the check and read the report. This is the part people see. The checks are done by [test-agents-backend](https://github.com/Lemuel567/test-agents-backend).

![A report in SENTINEL](docs/report.png)

**Want to use SENTINEL?** Follow [Run it on your computer](https://github.com/Lemuel567/test-agents-backend#run-it-on-your-computer). It explains how to start both parts together.

## Change the pages

You need [Node.js](https://nodejs.org) 22.13 or newer. First start the backend in its own window:

```bash
npm run dev
```

Then, in this folder:

```bash
npm install
```

```bash
npm run dev
```

Open <http://localhost:5173>. The pages change as you save. Requests to `/api` go to the backend on port 4000. If it runs somewhere else, set `BACKEND_URL` to its address, such as `http://localhost:4100`, before you start.

When you are done, build the pages. The backend serves them from the `dist` folder:

```bash
npm run build
```

## Test

```bash
npm test
```

The browser tests go through the whole app like a person would, with the real backend. They need two things, and are skipped without them:

- the backend in `../test-agents-backend` (or in `BACKEND_DIR`), with its packages installed
- a browser: run `npx playwright-core install chromium` in the backend's folder, or put the path of Chrome in `SENTINEL_BROWSER`

## What is where

| Folder | What is in it |
|---|---|
| `src/pages` | One file for each page |
| `src/parts` | The pieces that pages share, such as a finding, a table or a dialog |
| `src/lib` | Talking to the backend, packing a folder, and reading a report |
| `src/styles.css` | The whole look, for light and dark, for phones and for paper |
| `public` | The icons, and the picture that other sites show next to a link |
| `scripts` | Makes the example report |
| `test` | The tests |

The example on the start page and the page `/example` show a real report about [OWASP NodeGoat](https://github.com/OWASP/NodeGoat), a practice app with flaws built in on purpose. `scripts/example.js` explains how to renew it.
