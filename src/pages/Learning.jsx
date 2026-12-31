// What SENTINEL learned from people's answers, and what it may learn next.
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { copyText } from '../lib/copy.js';
import { plural, timeAgo } from '../lib/format.js';
import { asRule, CERTAINTY, peopleSaid } from '../lib/report.js';
import { useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { Opening } from '../parts/Frame.jsx';
import { Message } from '../parts/Marks.jsx';
import { Training } from '../parts/Training.jsx';

function leadOf({ answers, apps, people }) {
  if (!answers) return 'It was trained with known examples. From people it has learned nothing yet: open a report, open a finding and say “Right” or “Wrong”. From many such answers, SENTINEL learns how sure it should be.';
  return `So far there are ${plural(answers, 'answer')} about ${plural(apps, 'app')}${people > 1 ? ` from ${people} people` : ''}. From them, SENTINEL learns how sure it should be about a kind of flaw.`;
}

function Lesson({ lesson: l, children }) {
  const word = (certainty) => `“${CERTAINTY[certainty][0]}”`;
  return (
    <li>
      <div className="stack tight">
        <h3>{l.title}</h3>
        <p>{l.language}: {peopleSaid(l)}.{l.people > 1 && ` ${l.people} people answered.`} {l.isUsed ? 'It now says' : 'It would say'} {word(l.to)} instead of {word(l.from)}.</p>
        <p className="soft small">In the exam: {plural(l.before, 'mistake')} without this lesson, {l.after} with it.</p>
      </div>
      {children}
    </li>
  );
}

function Missed({ note, mayDecide, onRemove, isBusy }) {
  const [copied, setCopied] = useState('');
  const copy = async () => setCopied((await copyText(asRule(note))) ? '· Copied' : '· Your browser did not allow copying');
  return (
    <li>
      <div className="stack tight">
        <p className="said">{note.text}</p>
        <p className="soft small">{[note.place, note.app && `in ${note.app}`, timeAgo(note.createdAt)].filter(Boolean).join(' · ')} <span role="status">{copied}</span></p>
      </div>
      <div className="row">
        {mayDecide && <button type="button" className="button plain slim" onClick={copy}>Copy as a task</button>}
        <button type="button" className="button plain slim" disabled={isBusy} onClick={onRemove}>Remove</button>
      </div>
    </li>
  );
}

// The state of the learning at a glance
function Tiles({ learning }) {
  const used = learning.lessons.filter((l) => l.isUsed).length;
  const tiles = [
    [learning.answers ?? 0, 'answers from people'],
    [learning.lessons.length - used, 'new lessons to decide'],
    [used, 'lessons in use'],
    [learning.missed.length, 'flaws it missed'],
  ];
  return <ul className="tiles" aria-label="In numbers">{tiles.map(([n, text]) => <li key={text}><strong>{n.toLocaleString('en')}</strong><span>{text}</span></li>)}</ul>;
}

function Content({ learning, onAsk, isBusy }) {
  const { mayDecide, hasOwner, lessons, next, missed, unused } = learning;
  const fresh = lessons.filter((l) => !l.isUsed);
  const used = lessons.filter((l) => l.isUsed);
  const choose = (list, isUsed) => onAsk(() => api.useLessons(list.map((l) => l.id), isUsed), isUsed ? 'SENTINEL uses this from the next check on.' : 'SENTINEL no longer uses this.');
  return (
    <>
      {unused > 0 && <p>{plural(unused, 'answer')} of yours {unused === 1 ? 'is' : 'are'} not used, because SENTINEL may not learn from {unused === 1 ? 'that app' : 'those apps'}. You can allow it at the end of each report.</p>}
      {fresh.length > 0 && (
        <section className="stack">
          <h2>New lessons that passed the exam</h2>
          <p>You decide whether SENTINEL uses them.</p>
          <ul className="lessons">{fresh.map((l) => <Lesson key={l.id} lesson={l}><button type="button" className="button slim" aria-label={`Use it: ${l.title}`} disabled={isBusy} onClick={() => choose([l], true)}>Use it</button></Lesson>)}</ul>
          {fresh.length > 1 && <button type="button" className="button start-self" disabled={isBusy} onClick={() => choose(fresh, true)}>Use all {fresh.length} lessons</button>}
        </section>
      )}
      <section className="stack">
        <h2>Lessons in use</h2>
        {!used.length && <p className="soft">{mayDecide ? 'None yet.' : hasOwner ? 'None yet. The owner of this SENTINEL decides what it uses.' : 'None. This server has no owner yet who could decide about it. Whoever runs it can choose one with the setting OWNER_EMAIL.'}</p>}
        {used.length > 0 && <ul className="lessons">{used.map((l) => <Lesson key={l.id} lesson={l}>{mayDecide && <button type="button" className="button plain slim" aria-label={`Stop using it: ${l.title}`} disabled={isBusy} onClick={() => choose([l], false)}>Stop using it</button>}</Lesson>)}</ul>}
      </section>
      {next.length > 0 && (
        <section className="stack">
          <h2>What it may learn next</h2>
          <p>Here people do not agree with how sure SENTINEL is. One or two apps could be a coincidence, so it waits for more.</p>
          <ul className="lessons">{next.map((n) => <li key={n.id}><div className="stack tight"><h3>{n.title}</h3><p>{n.language}: {peopleSaid(n)} so far. It takes at least {plural(n.needed, 'more app')}.</p></div></li>)}</ul>
        </section>
      )}
      {(mayDecide || missed.length > 0) && (
        <section className="stack">
          <h2>Flaws it missed</h2>
          <p>SENTINEL cannot make new rules by itself. Copy a note as a task for a developer or an AI coding helper, and remove it when the rule is there.</p>
          {!missed.length && <p className="soft">The list is empty. You can add a flaw at the end of each report.</p>}
          {missed.length > 0 && <ul className="lessons">{missed.map((m) => <Missed key={m.id} note={m} mayDecide={mayDecide} isBusy={isBusy} onRemove={() => onAsk(() => api.removeMissed(m.id), 'The note is removed.')} />)}</ul>}
        </section>
      )}
    </>
  );
}

export function Learning() {
  useTitle('What SENTINEL has learned');
  const { explain } = useSession();
  const [learning, setLearning] = useState(null);
  const [problem, setProblem] = useState(null);
  const [isBusy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const content = useRef(null);

  useEffect(() => {
    const stop = new AbortController();
    api.learning(stop.signal).then(setLearning, (err) => err.name !== 'AbortError' && setProblem(explain(err)));
    return () => stop.abort();
  }, [explain]);

  const ask = async (request, text) => {
    setBusy(true);
    try {
      setLearning(await request());
      setProblem(null);
      setDone(text);
      // The button is gone from its list, so the keyboard needs a new place to be.
      content.current.focus();
    } catch (err) {
      setProblem(explain(err));
    }
    setBusy(false);
  };

  return (
    <>
      <Opening title="What SENTINEL has learned" isCompact><p>{learning ? leadOf(learning) : 'One moment…'}</p></Opening>
      <div className="wrap section stack" style={{ gap: 40 }} ref={content} tabIndex={-1}>
        {problem && <Message>{problem}</Message>}
        <p role="status" className={done ? 'message calm' : 'only-read'}>{done}</p>
        {learning && <Tiles learning={learning} />}
        {/* Before people have taught it anything, the explanation comes first. */}
        {learning && !learning.answers && <><Training /><HowItLearns /></>}
        {learning && <Content learning={learning} onAsk={ask} isBusy={isBusy} />}
        {(learning ? learning.answers > 0 : problem) && <><HowItLearns /><Training /></>}
      </div>
    </>
  );
}

function HowItLearns() {
  return (
    <div className="text">
      <h2>How it learns from people</h2>
      <ul>
        <li>It only learns from apps whose owner ticked “SENTINEL may learn from my answers about this app”.</li>
        <li>When people call one kind of flaw wrong in app after app, SENTINEL only asks for a check by hand there. When they keep confirming something that it was not sure about, it becomes surer.</li>
        <li>Each lesson has to pass an exam. Every app takes a turn: SENTINEL learns from the other apps only, and is then asked about this one. The lesson passes when it makes fewer mistakes than before.</li>
        <li>A lesson never hides a flaw. A critical or high-risk one is only played down when nobody ever said that it was right.</li>
        <li>It uses the answers, the kind of flaw, how sure SENTINEL was, and the programming language. When a report is deleted, its answers are gone too, and a lesson without enough answers ends by itself.</li>
      </ul>
    </div>
  );
}
