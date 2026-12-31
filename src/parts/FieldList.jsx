// The 12 fields with their scores: a name, a bar and a number per row.
import { levelOf } from '../lib/report.js';
import { LevelIcon } from './Marks.jsx';

const MOST_SHORT = 4;

// isShort: on a small screen, only show the weakest fields. isOutside: only a live address was checked, so some fields need the code.
// Fields that were not checked at all are named in one line at the end, so the list shows what was found.
export function FieldList({ fields, selected = null, onSelect = null, isShort = false, isOutside = false }) {
  const weakest = fields.filter((f) => f.score !== null).sort((a, b) => a.score - b.score).slice(0, MOST_SHORT);
  const isExtra = (f) => isShort && f.id !== selected && !weakest.includes(f);
  const shown = fields.filter((f) => f.status !== 'not-checked' || f.id === selected);
  const skipped = fields.filter((f) => !shown.includes(f));
  const noScore = isOutside ? 'Needs the code' : 'No score';
  return (
    <>
    <ul className="fields">
      {shown.map((f) => {
        const level = levelOf(f.score);
        const inside = (
          <>
            <span className="mark"><LevelIcon score={f.score} /><span className="name">{f.name}</span></span>
            <span className="value">{f.score === null ? <span className="soft small">{f.status === 'partial' ? noScore : 'Not checked'}</span> : <>{f.score}<span className="only-read"> out of 100, {level.name}</span></>}</span>
            <span className={`meter level-${level.id}`}><i style={{ width: `${f.score ?? 0}%` }} /></span>
          </>
        );
        return <li key={f.id} className={isExtra(f) ? 'extra' : undefined}>{onSelect ? <button type="button" className="line" aria-pressed={selected === f.id} onClick={() => onSelect(selected === f.id ? null : f.id)}>{inside}</button> : <div className="line">{inside}</div>}</li>;
      })}
    </ul>
    {skipped.length > 0 && <p className="soft small not-checked">Not checked: {skipped.map((f) => f.name).join(', ')}.</p>}
    </>
  );
}
