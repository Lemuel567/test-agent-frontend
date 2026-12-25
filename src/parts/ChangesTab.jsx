// What is different from the last report about the same app.
import { plural } from '../lib/format.js';
import { SEVERITY } from '../lib/report.js';
import { Arrow, SeverityMark } from './Marks.jsx';

// isFolded: it can be long, and is not news
function List({ title, items, none = null, note = null, isFolded = false }) {
  const list = <ul className="changes">{items.map((f) => <li key={`${f.id} ${f.title}`}><SeverityMark severity={f.severity}><span className="only-read">{SEVERITY[f.severity]}</span></SeverityMark><span>{f.title}{note?.(f)}</span></li>)}</ul>;
  const heading = <h2>{title} ({items.length})</h2>;
  if (isFolded && items.length) return <details className="group"><summary>{heading}<Arrow /></summary>{list}</details>;
  return <section className="stack tight">{heading}{items.length ? list : <p className="soft">{none}</p>}</section>;
}

function nowAndBefore(f) {
  if (f.before === f.total) return null;
  return <span className="soft small"> · {plural(f.total, 'place')} now, {f.before} before</span>;
}

export function ChangesTab({ report }) {
  const { fixed, added, remaining, unknown, scoreBefore } = report.comparison;
  const { score } = report.verdict;
  return (
    <div className="wrap section stack" style={{ gap: 36 }}>
      {scoreBefore !== null && score !== null && (
        <p className="big">{score === scoreBefore ? `The score is still ${score}.` : `The score went ${score > scoreBefore ? 'up' : 'down'} from ${scoreBefore} to ${score}.`}</p>
      )}
      <List title="Fixed" items={fixed} none="Nothing from the last report is gone yet." />
      <List title="New" items={added} none="Nothing new was found." />
      <List title="Still there" items={remaining} none="Nothing is left from the last report." note={nowAndBefore} isFolded />
      {unknown.length > 0 && <List title="Could not be checked again" items={unknown} />}
    </div>
  );
}
