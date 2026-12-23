import { useState } from 'react';
import { copyText } from '../lib/copy.js';
import { plural } from '../lib/format.js';
import { asTask, CERTAINTY, whereIs } from '../lib/report.js';
import { Arrow, SeverityMark } from './Marks.jsx';

const FIRST = 4;

export function Code({ from = 1, lines, here = null }) {
  // A long line scrolls inside its box. The box can be focused, so that this also works with a keyboard.
  return (
    <pre className={here === null ? 'code example' : 'code'} tabIndex={0} role="group" aria-label="Code">
      {lines.map((l, i) => <span key={from + i} data-line={from + i} className={from + i === here ? 'here' : undefined}>{l || ' '}</span>)}
    </pre>
  );
}

function Place({ place }) {
  return (
    <li>
      <span className="at">{whereIs(place)}</span>
      {place.note && <div className="soft">{place.note}</div>}
      {place.code ? <Code from={place.code.from} lines={place.code.lines} here={place.line} /> : place.element && <Code lines={[place.element]} />}
    </li>
  );
}

const standards = (f) => [f.cvss && `CVSS ${f.cvss.score.toFixed(1)}`, f.cwe, f.owasp && `OWASP ${f.owasp}`, f.wcag && `WCAG ${f.wcag}`].filter(Boolean).join(' · ');
export const aboutFinding = (f, fieldName) => [CERTAINTY[f.certainty][0], plural(f.total, 'place'), fieldName, f.id].filter(Boolean).join(' · ');

export function FindingBody({ finding: f, showsAll, onShowAll = null, heading: Heading = 'h3' }) {
  const [certainty, meaning] = CERTAINTY[f.certainty];
  const places = showsAll ? f.places : f.places.slice(0, FIRST);
  const isCut = f.places.length > places.length;
  return (
    <>
      <div><Heading>Why it matters</Heading><p>{f.why}</p></div>
      <div>
        <Heading>How to fix it</Heading>
        <p>{f.fix}</p>
        {f.example && <Code lines={f.example.split('\n')} />}
      </div>
      <div>
        <Heading>Where it is</Heading>
        <p className="soft small">{certainty}: {meaning}</p>
        <ul className="places">{places.map((p, i) => <Place key={i} place={p} />)}</ul>
        {isCut && onShowAll && <button type="button" className="as-link" onClick={onShowAll}>Show all {f.total > f.places.length ? `${f.places.length} of ${f.total}` : f.total} places</button>}
        {!isCut && f.total > f.places.length && <p className="soft small">And {plural(f.total - f.places.length, 'more place')} like these.</p>}
      </div>
      {(standards(f) || f.links.length > 0) && (
        <div className="soft small">
          {standards(f)}
          {f.links.length > 0 && <div className="row links">{f.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.title}</a>)}</div>}
        </div>
      )}
    </>
  );
}

export function Finding({ finding: f, fieldName, appName, isHidden, onHide }) {
  const [isOpen, setOpen] = useState(false);
  const [showsAll, setShowsAll] = useState(false);
  const [copied, setCopied] = useState('');
  const copy = async () => setCopied((await copyText(asTask(f, appName))) ? 'Copied. Now paste it where you need it.' : 'Your browser did not allow copying.');
  return (
    <details className="finding" id={f.id} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <SeverityMark severity={f.severity} />
        <span>
          <span className="title">{f.title}</span>
          <span className="meta">{aboutFinding(f, fieldName)}</span>
        </span>
        <Arrow />
      </summary>
      {isOpen && (
        <div className="inside">
          <FindingBody finding={f} showsAll={showsAll} onShowAll={() => setShowsAll(true)} />
          <div className="row">
            <button type="button" className="button slim" onClick={copy}>Copy as a task</button>
            <button type="button" className="button plain slim" onClick={() => onHide(f.key, !isHidden)}>{isHidden ? 'Count it again' : 'Not a problem'}</button>
            <span role="status" className="small soft">{copied || 'The task is for your developer or AI coding helper.'}</span>
          </div>
        </div>
      )}
    </details>
  );
}
