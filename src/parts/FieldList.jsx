// The 11 fields with their scores: a name, a bar and a number per row.
import { levelOf } from '../lib/report.js';
import { LevelIcon } from './Marks.jsx';

const MOST_SHORT = 4;

// isShort: on a small screen, only show the weakest fields
export function FieldList({ fields, selected = null, onSelect = null, isShort = false }) {
  const weakest = fields.filter((f) => f.score !== null).sort((a, b) => a.score - b.score).slice(0, MOST_SHORT);
  const isExtra = (f) => isShort && f.id !== selected && !weakest.includes(f);
  return (
    <ul className="fields">
      {fields.map((f) => {
        const level = levelOf(f.score);
        const inside = (
          <>
            <span className="mark"><LevelIcon score={f.score} /><span className="name">{f.name}</span></span>
            <span className="value">{f.score === null ? <span className="soft small">{f.status === 'partial' ? 'No score' : 'Not checked'}</span> : <>{f.score}<span className="only-read"> out of 100, {level.name}</span></>}</span>
            <span className={`meter level-${level.id}`}><i style={{ width: `${f.score ?? 0}%` }} /></span>
          </>
        );
        return <li key={f.id} className={isExtra(f) ? 'extra' : undefined}>{onSelect ? <button type="button" className="line" aria-pressed={selected === f.id} onClick={() => onSelect(selected === f.id ? null : f.id)}>{inside}</button> : <div className="line">{inside}</div>}</li>;
      })}
    </ul>
  );
}
