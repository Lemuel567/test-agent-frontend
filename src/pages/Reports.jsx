// The start page for someone who is signed in: hand in an app, and the list of reports.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { timeAgo } from '../lib/format.js';
import { usePoll } from '../lib/poll.js';
import { verdictLevel } from '../lib/report.js';
import { Link, useAddress, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { Opening } from '../parts/Frame.jsx';
import { KeptUntil } from '../parts/KeptUntil.jsx';
import { LevelIcon, Message, SeverityMark, Total } from '../parts/Marks.jsx';
import { StartForm } from '../parts/StartForm.jsx';

const isOpen = (scan) => scan.status === 'waiting' || scan.status === 'running';

function Row({ scan }) {
  const { status, verdict, progress } = scan;
  return (
    <li>
      <div>
        <Link className="name" to={`/reports/${scan.id}`}>{scan.name}</Link>
        <div className="soft small state">
          {status === 'done' && <span className="mark"><LevelIcon level={verdictLevel(verdict)} size={15} />{verdict.title}</span>}
          {status === 'failed' && <span className="mark"><SeverityMark severity="high">Could not be checked</SeverityMark></span>}
          {isOpen(scan) && <span>{progress?.step ?? 'Starting'}…</span>}
          <span>{timeAgo(scan.createdAt)}</span>
        </div>
      </div>
      {status === 'done' && verdict.score !== null && <Total score={verdict.score} isSmall />}
      {status === 'running' && <span className="soft">{progress?.percent ?? 0}%</span>}
      {isOpen(scan) && <div className="progress slim-progress"><i style={{ width: `${progress?.percent ?? 0}%` }} /></div>}
    </li>
  );
}

// The checks of this account. The list is loaded again while one is running.
function useScans() {
  const { explain } = useSession();
  const [scans, setScans] = useState(null);
  const [problem, setProblem] = useState(null);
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
  return { scans, problem };
}

// How many new lessons wait for a decision. This is only a hint, so nothing is said when it cannot be loaded.
function useNewLessons() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const stop = new AbortController();
    api.learning(stop.signal).then((l) => setCount(l.lessons.filter((x) => !x.isUsed).length), () => {});
    return () => stop.abort();
  }, []);
  return count;
}

// ?again=… starts the form with an earlier check, to compare with. ?retry=… starts it with one that failed.
// ?code=… asks for the code of a live address that was checked alone.
function earlierOnes(scans, wanted) {
  const find = (id, status) => (id && scans?.find((s) => s.id === id && s.status === status)) || null;
  const failed = find(wanted.get('retry'), 'failed');
  const outside = find(wanted.get('code'), 'done');
  return { failed, again: find(wanted.get('again') ?? failed?.previousId, 'done'), outside: outside && { ...outside, kind: 'zip', site: outside.target } };
}

export function Reports() {
  const wanted = new URLSearchParams(useAddress().split('?')[1]);
  const { scans, problem } = useScans();
  const lessons = useNewLessons();
  const { again, failed, outside } = earlierOnes(scans, wanted);
  // An earlier check changes how the form starts, so it waits until the list is known.
  const isReady = Boolean(scans || problem || !['again', 'retry', 'code'].some((w) => wanted.has(w)));
  const title = outside ? `Hand in the code of ${outside.name}` : again && `Check ${again.name} again`;
  useTitle(title ?? 'Your reports');

  return (
    <>
      <Opening title={title ?? 'Check an app'} isCompact>
        <p>{outside ? 'With the code, SENTINEL also checks what visitors cannot see: logins, data, payments and mistakes.' : again ? 'The new report shows what was fixed since the last one and what is new.' : 'Hand in the code, a GitHub link or a live address. A check usually takes less than a minute, and longer for a large app.'}</p>
      </Opening>
      <div className="wrap section home">
        {isReady && <StartForm key={outside?.id ?? failed?.id ?? again?.id ?? 'new'} again={again} from={outside ?? failed ?? again} />}
        <section className="panel stack reports-panel" aria-labelledby="reports-heading">
          <div className="panel-head">
            <h2 id="reports-heading">Your reports</h2>
            {scans?.length > 0 && <span className="pill">{scans.length}</span>}
          </div>
          <KeptUntil>Open the reports that you want to keep longer, and choose “Download as text”.</KeptUntil>
          {problem && <Message>{problem}</Message>}
          {lessons > 0 && <p>SENTINEL learned something new from people's answers. <Link to="/learning">Decide if it is used</Link></p>}
          {scans?.length === 0 && (
            <div className="empty stack tight">
              <strong>Your reports will appear here.</strong>
              <p className="soft">Do you want to see one first? Open the <Link to="/example">example report</Link>.</p>
            </div>
          )}
          {scans?.length > 0 && <ul className="reports">{scans.map((s) => <Row key={s.id} scan={s} />)}</ul>}
        </section>
      </div>
    </>
  );
}
