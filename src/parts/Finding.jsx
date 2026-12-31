import { useState } from 'react';
import { AI_CERTAINTY, isFoundByAi } from '../lib/ai.js';
import { copyText } from '../lib/copy.js';
import { plural } from '../lib/format.js';
import { ANSWERS, asTask, CERTAINTY, peopleSaid, SEVERITY, whereIs, withoutIndent } from '../lib/report.js';
import { Arrow, SeverityMark } from './Marks.jsx';
import { LearnNote } from './Teach.jsx';

const FIRST = 4;

export function Code({ from = 1, lines, here = null }) {
  // A long line scrolls inside its box. The box can be focused, so that this also works with a keyboard.
  return (
    <pre className={here === null ? 'code example' : 'code'} tabIndex={0} role="group" aria-label="Code">
      {withoutIndent(lines).map((l, i) => <span key={from + i} data-line={from + i} className={from + i === here ? 'here' : undefined}>{l || ' '}</span>)}
    </pre>
  );
}

function Place({ place }) {
  return (
    <li>
      <span className="at">{whereIs(place)}</span>
      {place.note && <div className="soft">{place.note}</div>}
      {place.second && <div className="soft">An AI model looked at this too and {place.second.agrees ? 'agrees' : 'has doubts'}: {place.second.reason}</div>}
      {place.code ? <Code from={place.code.from} lines={place.code.lines} here={place.line} /> : place.element && <Code lines={[place.element]} />}
    </li>
  );
}

const standards = (f) => [f.id, f.cvss && `CVSS ${f.cvss.score.toFixed(1)}`, f.cwe, f.owasp && `OWASP ${f.owasp}`, f.wcag && `WCAG ${f.wcag}`].filter(Boolean).join(' · ');

export function AboutFinding({ finding: f, fieldName, answer = null }) {
  const certainty = CERTAINTY[f.certainty][0];
  return (
    <>
      {answer ? `You said: ${ANSWERS[answer].toLowerCase()}` : f.certainty === 'potential' ? <span className="tag">{certainty}</span> : certainty}
      {[plural(f.total, 'place'), fieldName].filter(Boolean).map((part) => ` · ${part}`).join('')}
      {isFoundByAi(f) && <> · <span className="tag">Found by AI</span></>}
    </>
  );
}

export function FindingBody({ finding: f, answer = null, showsAll = false, onShowAll = null, heading: Heading = 'h4' }) {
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
        <p className="soft small">{answer === 'right' ? `You confirmed this. SENTINEL said “${certainty}”.` : `${certainty}: ${isFoundByAi(f) ? AI_CERTAINTY[f.certainty] : meaning}`}</p>
        {f.learned && <p className="soft small">SENTINEL learned this from people's answers. It used to say “{CERTAINTY[f.learned.from][0]}” here, but this kind of finding was {peopleSaid(f.learned)}.</p>}
        <ul className="places">{places.map((p, i) => <Place key={i} place={p} />)}</ul>
        {isCut && onShowAll && <button type="button" className="as-link" onClick={onShowAll}>Show all {f.total > f.places.length ? `${f.places.length} of ${f.total}` : f.total} places</button>}
        {!isCut && f.total > f.places.length && <p className="soft small">And {plural(f.total - f.places.length, 'more place')} like these.</p>}
      </div>
    </>
  );
}

export function Standards({ finding: f }) {
  return (
    <div className="soft small">
      {standards(f)}
      {f.links.length > 0 && <div className="row links">{f.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.title}</a>)}</div>}
    </div>
  );
}

// What the person thinks of it. Pressing an answer again takes it back.
function Question({ answer, onSay, mayLearn, onAllow }) {
  return (
    <fieldset className="answers">
      <legend>Is this right?</legend>
      <div className="row">
        {Object.entries(ANSWERS).map(([id, name]) => <button key={id} type="button" className="button plain slim" aria-pressed={answer === id} onClick={() => onSay(answer === id ? null : id)}>{name}</button>)}
      </div>
      <p role="status" className="soft small">{answer === 'right' ? <>Thank you. It counts fully in the score. <LearnNote mayLearn={mayLearn} onAllow={onAllow} /></> : '“Wrong” means that the flaw is not there. “Fine in my app” means that it is there, but does no harm. Neither then counts in the score.'}</p>
    </fieldset>
  );
}

// onSay is missing where nobody can answer, such as in the example.
export function Finding({ finding: f, fieldName, appName, answer, isHidden, onSay, mayLearn, onAllow }) {
  const [isOpen, setOpen] = useState(false);
  const [showsAll, setShowsAll] = useState(false);
  const [copied, setCopied] = useState('');
  const copy = async () => setCopied((await copyText(asTask(f, appName, answer))) ? 'Copied. Now paste it where you need it.' : 'Your browser did not allow copying.');
  return (
    <details className="finding" id={f.id} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <SeverityMark severity={f.severity}><span className="only-read">{SEVERITY[f.severity]}</span></SeverityMark>
        <span>
          <span className="title">{f.title}</span>
          <span className="meta"><AboutFinding finding={f} fieldName={fieldName} answer={answer} /></span>
        </span>
        <Arrow />
      </summary>
      {isOpen && (
        <div className="inside">
          <FindingBody finding={f} answer={answer} showsAll={showsAll} onShowAll={() => setShowsAll(true)} />
          <div className="row">
            <button type="button" className="button slim" onClick={copy}>Copy as a task</button>
            {isHidden && <button type="button" className="button plain slim" onClick={() => onSay(f.key, null)}>Count it again</button>}
            <span role="status" className="small soft">{copied || 'The task is for your developer or AI coding helper.'}</span>
          </div>
          {!isHidden && onSay && <Question answer={answer} onSay={(a) => onSay(f.key, a)} mayLearn={mayLearn} onAllow={onAllow} />}
          <Standards finding={f} />
        </div>
      )}
    </details>
  );
}
