// All findings, the most serious ones first, with filters for the field, the severity and words.
import { useLayoutEffect, useRef, useState } from 'react';
import { plural } from '../lib/format.js';
import { filterFindings, isOut, SEVERITIES } from '../lib/report.js';
import { FieldList } from './FieldList.jsx';
import { Finding } from './Finding.jsx';
import { Arrow, SeverityMark } from './Marks.jsx';
import { LearnNote, Teach } from './Teach.jsx';
import { Together } from './Together.jsx';

const ADVICE = {
  critical: 'Fix these before anyone uses the app.',
  high: 'Fix these soon.',
  medium: 'Real problems, but with limited harm.',
  low: 'Small. Fix them when you are in the area.',
  info: 'Good to know. Nothing is wrong yet.',
};
const isSmall = (severity) => severity === 'low' || severity === 'info';

// Opens a finding further down in the list and goes there.
function openFinding({ id }) {
  const place = document.getElementById(id);
  if (!place) return;
  place.closest('.group').open = true;
  place.open = true;
  place.querySelector('summary').focus({ preventScroll: true });
  place.scrollIntoView({ block: 'start' });
}

function Group({ severity, count, isWhole, children }) {
  const group = useRef(null);
  // When a filter starts or ends, the groups open and fold again. The findings inside stay as they are.
  useLayoutEffect(() => { group.current.open = isWhole || !isSmall(severity); }, [isWhole, severity]);
  return (
    <details ref={group} className="group">
      <summary>
        <h3><SeverityMark severity={severity} /> <span className="count">{count}</span></h3>
        <span className="soft small">{ADVICE[severity]}</span>
        <Arrow />
      </summary>
      <div className="findings">{children}</div>
    </details>
  );
}

// A button for each severity, and the search.
function Filters({ findings, filter, onChange }) {
  return (
    <div className="filters" role="group" aria-label="Severity">
      {SEVERITIES.map((s) => {
        const count = findings.filter((f) => f.severity === s).length;
        const isChosen = filter.severity === s;
        return <button key={s} type="button" aria-pressed={isChosen} disabled={!count && !isChosen} onClick={() => onChange({ ...filter, severity: isChosen ? null : s })}><SeverityMark severity={s} /> {count}</button>;
      })}
      <input type="search" aria-label="Search in the findings" placeholder="Search" value={filter.text} onChange={(e) => onChange({ ...filter, text: e.target.value })} />
    </div>
  );
}

// Says that a finding was just taken out of the list, with a way back. The note about learning only fits "Wrong".
function Marked({ answer, title, onUndo, children }) {
  const isWrong = answer === 'wrong';
  return (
    <>
      <span>{isWrong ? 'Marked as wrong' : 'Marked as fine in your app'}: {title}</span>
      <button type="button" className="as-link" onClick={onUndo}>Undo</button>
      {isWrong && children}
    </>
  );
}

function AboutField({ field }) {
  return (
    <div className="stack tight">
      <p>{field.question}</p>
      {field.why && <p>{field.why}</p>}
      <p className="soft small">Not covered: {field.limits.join(' ')}</p>
    </div>
  );
}

const NONE = { field: null, severity: null, text: '' };

// scan, onSay and onAllow are missing in the example, where nobody can answer.
export function FindingsTab({ report, scan = null, onSay = null, onAllow = null }) {
  const [filter, setFilter] = useState(NONE);
  const [isHiddenList, setHiddenList] = useState(false);
  const [showsFields, setShowsFields] = useState(false); // All of them, on a small screen
  const [undo, setUndo] = useState(null);
  const heading = useRef(null);

  const showsHidden = isHiddenList && report.hidden.length > 0;
  const field = report.fields.find((f) => f.id === filter.field);
  const names = Object.fromEntries(report.fields.map((f) => [f.id, f.name]));
  const all = filterFindings(report.findings, report.hidden, { ...filter, severity: null, hidden: showsHidden });
  const shown = filter.severity ? all.filter((f) => f.severity === filter.severity) : all;
  const isFiltered = Boolean(filter.field || filter.severity || filter.text);
  const groups = SEVERITIES.map((severity) => ({ severity, findings: shown.filter((f) => f.severity === severity) })).filter((g) => g.findings.length);
  // What is small starts folded, as long as there is something more serious to do.
  const isWhole = isFiltered || showsHidden || groups.every((g) => isSmall(g.severity));

  const say = async (key, answer) => {
    const before = report.answers[key] ?? null;
    if (!(await onSay(key, answer))) return;
    setUndo(isOut(answer) ? { key, answer, before, title: report.findings.find((f) => f.key === key).title } : null);
    // When the finding is gone from the list, the keyboard needs a new place to be.
    if (isOut(answer) !== isOut(before)) heading.current?.focus();
  };
  const chooseField = (id) => {
    setFilter({ ...filter, field: id, severity: null });
    // On a phone the findings are further down, and a short list can end above what is on the screen.
    requestAnimationFrame(() => {
      const { top } = heading.current.getBoundingClientRect();
      if (top < 0 || top > window.innerHeight * 0.6) heading.current.scrollIntoView({ block: 'start' });
    });
  };

  return (
    <div className="wrap section sheet">
      <section className="stack scores" aria-labelledby="fields-heading">
        <h2 id="fields-heading">Scores</h2>
        <FieldList fields={report.fields} selected={filter.field} onSelect={chooseField} isShort={!showsFields} isOutside={Boolean(report.app.site) && !report.app.files} />
        <p className="soft small">Choose a field to see only its findings.</p>
        <button type="button" className="as-link start-self only-small" onClick={() => setShowsFields(!showsFields)}>{showsFields ? 'Show only the weakest fields' : 'Show all fields'}</button>
      </section>
      <div className="stack" style={{ gap: 40 }}>
        {!isFiltered && !showsHidden && <Together report={report} onOpen={openFinding} />}
        <section className="stack" aria-labelledby="findings-heading">
          <h2 id="findings-heading" ref={heading} tabIndex={-1}>{showsHidden ? 'Findings that do not count' : field ? field.name : 'What was found'}</h2>
          {field && <AboutField field={field} />}
          <Filters findings={all} filter={filter} onChange={setFilter} />
          <div role="status" className="small soft row">
            {undo
              ? <Marked {...undo} onUndo={() => say(undo.key, undo.before)}><LearnNote mayLearn={scan.mayLearn} onAllow={onAllow} /></Marked>
              : isFiltered && <><span>{plural(shown.length, 'finding')} shown</span><button type="button" className="as-link" onClick={() => setFilter(NONE)}>Show all findings</button></>}
          </div>
          {groups.map((g) => (
            <Group key={g.severity} severity={g.severity} count={g.findings.length} isWhole={isWhole}>
              {g.findings.map((f) => <Finding key={f.key} finding={f} fieldName={field ? null : names[f.field]} appName={report.app.name} answer={report.answers[f.key]} isHidden={showsHidden} onSay={onSay && say} mayLearn={scan?.mayLearn} onAllow={onAllow} />)}
            </Group>
          ))}
          {!groups.length && <p>{isFiltered ? emptyText(field) : 'Nothing was found in what could be checked. That does not prove there are no flaws.'}</p>}
          {report.hidden.length > 0 && <button type="button" className="as-link start-self" onClick={() => { setHiddenList(!showsHidden); setFilter(NONE); setUndo(null); }}>{showsHidden ? 'Back to the findings' : `Show ${plural(report.hidden.length, 'finding')} that ${report.hidden.length === 1 ? 'does' : 'do'} not count`}</button>}
        </section>
        {onAllow && <Teach scan={scan} onAllow={onAllow} />}
      </div>
    </div>
  );
}

function emptyText(field) {
  if (field?.status === 'not-checked') return 'This field was not checked.';
  return field ? 'Nothing was found here in what could be checked.' : 'No finding matches.';
}
