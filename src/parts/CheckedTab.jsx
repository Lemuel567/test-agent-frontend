// What was looked at, what was not, and what no automatic check can see.
import { duration, plural } from '../lib/format.js';
import { Cell, Row, RowName, Table } from './Table.jsx';

const DID = { checked: ['✓', 'Checked'], partial: ['Partly', 'Partly checked'], failed: ['No', 'Could not run'] };

function Matrix({ rows, fields }) {
  return (
    <Table label="What was looked at, per field" className="matrix" head={['What was looked at', ...fields.map((f) => f.name)]}>
      {rows.map((c) => (
        <Row key={c.id}>
          <RowName>{c.surface}{c.why && <div className="soft small">{c.why}</div>}</RowName>
          {fields.map((f) => <Cell key={f.id} name={f.name}>{c.fields.includes(f.id) && <><span aria-hidden="true">{DID[c.status][0]}</span><span className="only-read">{DID[c.status][1]}</span></>}</Cell>)}
        </Row>
      ))}
    </Table>
  );
}

// What SENTINEL did there: '4 pages', '12 scripts', '2 style sheets', …
function WhatWasRead({ site, seconds }) {
  const { pages, read } = site;
  const facts = [
    [pages.length, pages.length === 1 ? 'page opened' : 'pages opened'],
    ...(read ? [
      [read.scripts, read.scripts === 1 ? 'script read' : 'scripts read'], [read.styles, read.styles === 1 ? 'style sheet read' : 'style sheets read'],
      [read.lines, 'lines looked at'], [read.requests, 'requests to the site'],
    ] : []),
    [seconds, 'for the whole check'],
  ].filter(([n]) => n);
  return <ul className="numbers">{facts.map(([n, what]) => <li key={what}><strong>{typeof n === 'number' ? n.toLocaleString('en') : n}</strong> <span className="soft">{what}</span></li>)}</ul>;
}

function LiveSite({ site, seconds }) {
  return (
    <section className="stack">
      <h2>The live site</h2>
      <WhatWasRead site={site} seconds={seconds} />
      <p>SENTINEL started at <code>{site.url}</code> and only followed links. It does not look for hidden addresses or forgotten files.{site.read?.sources > 0 && ` The site hands out ${plural(site.read.sources, 'original file')} of its code, so SENTINEL read those too.`}</p>
      {(site.pictures?.computer || site.pictures?.phone) && (
        <div className="pictures">
          {site.pictures.computer && <figure><img src={`data:image/jpeg;base64,${site.pictures.computer}`} alt="The first page on a computer" /><figcaption className="soft small">On a computer</figcaption></figure>}
          {site.pictures.phone && <figure><img src={`data:image/jpeg;base64,${site.pictures.phone}`} alt="The first page on a phone" /><figcaption className="soft small">On a phone</figcaption></figure>}
        </div>
      )}
      <ul className="plain-list">{site.pages.map((p) => <li key={p}><code>{p}</code></li>)}</ul>
    </section>
  );
}

function LeftOut({ leftOut }) {
  return (
    <section className="stack">
      <h2>Left out</h2>
      <p>These were not read, because they are not code written for this app.</p>
      <ul className="plain-list">
        {leftOut.folders.map((f) => <li key={f.path}><code>{f.path}/</code> <span className="soft">{plural(f.files, 'file')}</span></li>)}
        {leftOut.files.map((f) => <li key={f.path}><code>{f.path}</code> <span className="soft">{f.reason}</span></li>)}
        {leftOut.moreFiles > 0 && <li>and {plural(leftOut.moreFiles, 'more file')}</li>}
      </ul>
    </section>
  );
}

export function CheckedTab({ report }) {
  const { app, coverage, fields, notes } = report;
  const others = coverage.filter((c) => c.status === 'not-applicable');
  return (
    <div className="wrap section stack" style={{ gap: 40 }}>
      <section className="stack">
        <h2>What was checked</h2>
        {app.languages.length > 0 && <p>{app.languages.map((l) => `${l.name} (${plural(l.lines, 'line')}${l.isRead === false ? ', not read' : ''})`).join(', ')}{app.frameworks.length > 0 && `. Built with ${app.frameworks.join(', ')}.`}</p>}
        <Matrix rows={coverage.filter((c) => c.status !== 'not-applicable')} fields={fields} />
        {others.length > 0 && <p className="soft small">Does not apply here: {others.map((c) => c.surface).join('; ')}.</p>}
        {notes.length > 0 && <ul className="plain-list">{notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      </section>
      {app.site && <LiveSite site={app.site} seconds={duration(report.startedAt, report.finishedAt)} />}
      <section className="stack">
        <h2>What needs a person</h2>
        <p>No tool finds every flaw. These things were not checked:</p>
        <ul className="questions">{fields.map((f) => <li key={f.id}><h3>{f.name}</h3>{f.limits.map((l) => <p key={l} className="soft">{l}</p>)}</li>)}</ul>
      </section>
      {(app.leftOut?.folders.length > 0 || app.leftOut?.files.length > 0) && <LeftOut leftOut={app.leftOut} />}
    </div>
  );
}
