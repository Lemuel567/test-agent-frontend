// All findings, with filters for the field, the severity and words.
import { useRef, useState } from 'react';
import { plural } from '../lib/format.js';
import { filterFindings, isOut, SEVERITIES } from '../lib/report.js';
import { FieldList } from './FieldList.jsx';
import { Finding } from './Finding.jsx';
import { SeverityMark } from './Marks.jsx';
import { LearnNote, Teach } from './Teach.jsx';
import { Together } from './Together.jsx';

// Opens a finding further down in the list and goes there.
function openFinding({ id }) {
  const place = document.getElementById(id);
  if (!place) return;
  place.open = true;
  place.querySelector('summary').focus({ preventScroll: true });
  place.scrollIntoView({ block: 'start' });
}

const NONE = { field: null, severity: null, text: '' };

export function FindingsTab({ report, scan, onSay, onAllow }) {
  const [filter, setFilter] = useState(NONE);
  const [isHiddenList, setHiddenList] = useState(false);
  const [undo, setUndo] = useState(null);
  const heading = useRef(null);

  const showsHidden = isHiddenList && report.hidden.length > 0;
  const field = report.fields.find((f) => f.id === filter.field);
  const names = Object.fromEntries(report.fields.map((f) => [f.id, f.name]));
  const all = filterFindings(report.findings, report.hidden, { ...filter, severity: null, hidden: showsHidden });
  const shown = filter.severity ? all.filter((f) => f.severity === filter.severity) : all;
  const isFiltered = filter.field || filter.severity || filter.text;

  const say = async (key, answer) => {
    const before = report.answers[key] ?? null;
    if (!(await onSay(key, answer))) return;
    setUndo(isOut(answer) ? { key, answer, before, title: report.findings.find((f) => f.key === key).title } : null);
    // When the finding is gone from the list, the keyboard needs a new place to be.
    if (isOut(answer) !== isOut(before)) heading.current?.focus();
  };

  return (
    <div className="wrap section sheet">
      <section className="stack" aria-labelledby="fields-heading">
        <h2 id="fields-heading">Scores</h2>
        <FieldList fields={report.fields} selected={filter.field} onSelect={(id) => setFilter({ ...filter, field: id, severity: null })} />
        <p className="soft small">Choose a field to see only its findings.</p>
      </section>
      <div className="stack" style={{ gap: 36 }}>
        {!isFiltered && !showsHidden && <Together report={report} onOpen={openFinding} />}
        <section className="stack" aria-labelledby="findings-heading">
          <h2 id="findings-heading" ref={heading} tabIndex={-1}>{showsHidden ? 'Findings that do not count' : field ? field.name : 'What was found'}</h2>
          {field && (
            <div className="stack tight">
              <p>{field.question}</p>
              {field.why && <p>{field.why}</p>}
              <p className="soft small">Not covered: {field.limits.join(' ')}</p>
            </div>
          )}
          <div className="filters" role="group" aria-label="Severity">
            {SEVERITIES.map((s) => {
              const count = all.filter((f) => f.severity === s).length;
              return <button key={s} type="button" aria-pressed={filter.severity === s} disabled={!count && filter.severity !== s} onClick={() => setFilter({ ...filter, severity: filter.severity === s ? null : s })}><SeverityMark severity={s} /> {count}</button>;
            })}
            <input type="search" aria-label="Search in the findings" placeholder="Search, such as a file name" value={filter.text} onChange={(e) => setFilter({ ...filter, text: e.target.value })} />
          </div>
          <div role="status" className="small soft row">
            <span>{undo ? `${undo.answer === 'wrong' ? 'Marked as wrong' : 'Marked as fine in your app'}: ${undo.title}` : isFiltered ? `${plural(shown.length, 'finding')} shown` : ''}</span>
            {undo && <button type="button" className="as-link" onClick={() => say(undo.key, undo.before)}>Undo</button>}
            {undo?.answer === 'wrong' && <LearnNote mayLearn={scan.mayLearn} onAllow={onAllow} />}
            {!undo && isFiltered && <button type="button" className="as-link" onClick={() => setFilter(NONE)}>Show all</button>}
          </div>
          {shown.length > 0 && <div className="findings">{shown.map((f) => <Finding key={f.key} finding={f} fieldName={field ? null : names[f.field]} appName={report.app.name} answer={report.answers[f.key]} isHidden={showsHidden} onSay={say} mayLearn={scan.mayLearn} onAllow={onAllow} />)}</div>}
          {!shown.length && <p>{isFiltered ? emptyText(field) : 'Nothing was found in what could be checked. That does not prove there are no flaws.'}</p>}
          {report.hidden.length > 0 && <button type="button" className="as-link start-self" onClick={() => { setHiddenList(!showsHidden); setFilter(NONE); setUndo(null); }}>{showsHidden ? 'Back to the findings' : `Show ${plural(report.hidden.length, 'finding')} that ${report.hidden.length === 1 ? 'does' : 'do'} not count`}</button>}
        </section>
        <Teach scan={scan} onAllow={onAllow} />
      </div>
    </div>
  );
}

function emptyText(field) {
  if (field?.status === 'not-checked') return 'This field was not checked.';
  return field ? 'Nothing was found here in what could be checked.' : 'No finding matches.';
}
