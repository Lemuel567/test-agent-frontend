// The start page for someone who is signed in: hand in an app, and the list of reports.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { timeAgo } from '../lib/format.js';
import { usePoll } from '../lib/poll.js';
import { levelOf } from '../lib/report.js';
import { Link, useAddress, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { Opening } from '../parts/Frame.jsx';
import { KeptUntil } from '../parts/KeptUntil.jsx';
import { LevelIcon, Message } from '../parts/Marks.jsx';
import { StartForm } from '../parts/StartForm.jsx';

const isOpen = (scan) => scan.status === 'waiting' || scan.status === 'running';

function Row({ scan }) {
  return (
    <li>
      <Link className="name" to={`/reports/${scan.id}`}>{scan.name}</Link>
      {scan.status === 'done' && scan.verdict.score !== null && <span className="number">{scan.verdict.score}<span className="only-read"> out of 100, {levelOf(scan.verdict.score).name}</span></span>}
      <span className="soft small">
        {scan.status === 'done' && <span className="mark"><LevelIcon score={scan.verdict.score} size={15} />{scan.verdict.title}</span>}
        {scan.status === 'failed' && 'The check did not finish'}
        {isOpen(scan) && `${scan.progress?.step ?? 'Starting'}…`}
        {' · '}{timeAgo(scan.createdAt)}
      </span>
      {isOpen(scan) && <div className="progress whole"><i style={{ width: `${scan.progress?.percent ?? 0}%` }} /></div>}
    </li>
  );
}

export function Reports() {
  const againId = new URLSearchParams(useAddress().split('?')[1]).get('again');
  const { explain } = useSession();
  const [scans, setScans] = useState(null);
  const [lessons, setLessons] = useState(0); // New ones that wait for a decision
  const [problem, setProblem] = useState(null);
  const again = againId ? scans?.find((s) => s.id === againId && s.status === 'done') : null;
  useTitle(again ? `Check ${again.name} again` : 'Your reports');

  const load = useCallback(async (signal) => {
    try {
      setScans(await api.scans(signal));
      setProblem(null);
    } catch (err) {
      if (err.name !== 'AbortError') setProblem(explain(err));
    }
  }, [explain]);
  useEffect(() => {
    const stop = new AbortController();
    load(stop.signal);
    return () => stop.abort();
  }, [load]);
  usePoll(scans?.some(isOpen) ?? false, 2, load);
  useEffect(() => {
    const stop = new AbortController();
    // This is only a hint, so nothing is said when it cannot be loaded.
    api.learning(stop.signal).then((l) => setLessons(l.lessons.filter((x) => !x.isUsed).length), () => {});
    return () => stop.abort();
  }, []);

  return (
    <>
      <Opening title={again ? `Check ${again.name} again` : 'Check an app'}>
        <p>{again ? 'The new report shows what was fixed since the last one and what is new.' : 'Hand in the code, a GitHub link or a live address. A check usually takes less than a minute, and longer for a large app.'}</p>
      </Opening>
      <div className="wrap section home">
        {/* An earlier check changes how the form starts, so wait until it is known. */}
        {(!againId || scans) && <StartForm key={again?.id ?? 'new'} again={again} />}
        <section className="stack">
          <h2>Your reports</h2>
          <KeptUntil>Open the reports that you want to keep longer, and choose “Download as text”.</KeptUntil>
          {problem && <Message>{problem}</Message>}
          {lessons > 0 && <p>SENTINEL learned something new from people's answers. <Link to="/learning">Decide if it is used</Link></p>}
          {scans?.length === 0 && <p className="soft">Your reports will appear here.</p>}
          {scans?.length > 0 && <ul className="reports">{scans.map((s) => <Row key={s.id} scan={s} />)}</ul>}
        </section>
      </div>
    </>
  );
}
