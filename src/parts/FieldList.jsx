// The 11 fields with their scores: a name, a bar and a number per row.
import { levelOf } from '../lib/report.js';
import { LevelIcon } from './Marks.jsx';

export function FieldList({ fields, selected = null, onSelect = null }) {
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
        return <li key={f.id}>{onSelect ? <button type="button" className="line" aria-pressed={selected === f.id} onClick={() => onSelect(selected === f.id ? null : f.id)}>{inside}</button> : <div className="line">{inside}</div>}</li>;
      })}
    </ul>
  );
}
