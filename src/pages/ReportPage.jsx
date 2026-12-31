// One check: how far it is, or the finished report.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useFields } from '../lib/fields.js';
import { timeAgo } from '../lib/format.js';
import { usePoll } from '../lib/poll.js';
import { go, Link, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { forgetTicks } from '../lib/ticks.js';
import { AskFirst } from '../parts/AskFirst.jsx';
import { Opening } from '../parts/Frame.jsx';
import { Message } from '../parts/Marks.jsx';
import { Report } from '../parts/Report.jsx';

const isOpen = (scan) => scan?.status === 'waiting' || scan?.status === 'running';

export function ReportPage({ id }) {
  const { explain } = useSession();
  const [scan, setScan] = useState(null);
  const [report, setReport] = useState(null);
  const [problem, setProblem] = useState(null);

  const load = useCallback(async (signal) => {
    try {
      const next = await api.scan(id, signal);
      if (next.status === 'done') setReport(await api.report(id, signal));
      setScan(next);
      setProblem(null);
    } catch (err) {
      if (err.name !== 'AbortError') setProblem(explain(err));
    }
  }, [id, explain]);
  useEffect(() => {
    const stop = new AbortController();
    load(stop.signal);
    return () => stop.abort();
  }, [load]);
  usePoll(isOpen(scan), 1.2, load);

  if (scan?.status === 'done' && report) return <Finished scan={scan} report={report} onScan={setScan} onChange={(change) => setReport((r) => ({ ...r, ...change }))} />;
  if (scan?.status === 'failed') return <Failed scan={scan} />;
  if (scan) return <Running scan={scan} problem={problem} />;
  return problem ? <Missing text={problem} /> : <Opening title="Opening the report…" />;
}

function Missing({ text }) {
  useTitle('Report not found');
  return (
    <Opening title="This report cannot be shown">
      <p>{text}</p>
      <div className="row"><Link className="button" to="/">Go to your reports</Link></div>
    </Opening>
  );
}

function Running({ scan, problem }) {
  const percent = scan.progress?.percent ?? 0;
  const isWaiting = scan.status === 'waiting';
  const fields = useFields();
  useTitle(`${percent}% Checking ${scan.name}`);
  return (
    <>
      <div className="band">
        <div className="wrap opening report-top">
          <div className="stack tight">
            <h1>Checking {scan.name}</h1>
            <p>{scan.progress?.step ?? 'Starting'}…</p>
          </div>
          {!isWaiting && <div className="total"><span className="score" aria-hidden="true">{percent}<small className="percent">%</small></span></div>}
          <div className="stack rest">
            <div className="progress" role="progressbar" aria-label="Progress of the check" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><i style={{ width: `${percent}%` }} /></div>
            <p>You can close this page. The report will be in your list when it is done.</p>
            {problem && <Message>{problem}</Message>}
            <div className="row"><RemoveButton scan={scan} label="Stop the check" title="Stop this check?" text="Nothing is kept from it." yes="Stop it" /></div>
          </div>
        </div>
      </div>
      {fields.length > 0 && (
        <div className="wrap section stack">
          <h2>What SENTINEL looks for</h2>
          <ul className="questions">{fields.map((f) => <li key={f.id}><h3>{f.name}</h3><p className="soft">{f.question}</p></li>)}</ul>
        </div>
      )}
    </>
  );
}

function Failed({ scan }) {
  useTitle(`${scan.name} could not be checked`);
  return (
    <Opening title={`${scan.name} could not be checked`}>
      <p>{scan.error}</p>
      <div className="row">
        <Link className="button" to={`/?retry=${scan.id}`}>Try again</Link>
        <RemoveButton scan={scan} label="Remove from the list" title="Remove this check?" text="It has no report." yes="Remove it" />
      </div>
    </Opening>
  );
}

function RemoveButton({ scan, label, title, text, yes }) {
  const { explain } = useSession();
  const [isAsking, setAsking] = useState(false);
  const [isBusy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const remove = async () => {
    setBusy(true);
    try {
      await api.remove(scan.id);
      forgetTicks(scan.id);
      go('/');
    } catch (err) {
      setProblem(explain(err));
      setBusy(false);
      setAsking(false);
    }
  };
  return (
    <>
      <button type="button" className="button plain" onClick={() => setAsking(true)}>{label}</button>
      {problem && <Message>{problem}</Message>}
      {isAsking && <AskFirst title={title} text={text} yes={yes} isBusy={isBusy} onYes={remove} onNo={() => setAsking(false)} />}
    </>
  );
}

function Finished({ scan, report, onScan, onChange }) {
  useTitle(`${report.app.name}: ${report.verdict.title}`);
  const { explain } = useSession();
  const [problem, setProblem] = useState(null);

  // Says whether it worked.
  const attempt = async (step) => {
    try {
      await step();
      setProblem(null);
      return true;
    } catch (err) {
      setProblem(explain(err));
      return false;
    }
  };
  const say = (key, answer) => attempt(async () => onChange(await api.say(scan.id, key, answer)));
  const allow = (mayLearn) => attempt(async () => onScan(await api.allowLearning(scan.id, mayLearn)));
  const isOutside = scan.kind === 'site';
  const actions = (
    <>
      {isOutside && <Link className="button" to={`/?code=${scan.id}`}>Hand in the code too</Link>}
      <Link className={isOutside ? 'button plain' : 'button'} to={`/?again=${scan.id}`}>Check again</Link>
      <button type="button" className="button plain" onClick={() => window.print()}>Print or save as PDF</button>
      <a className="button plain" href={`/api/scans/${scan.id}/report.md`} download>Download as text</a>
      <span className="push"><RemoveButton scan={scan} label="Delete" title={`Delete the report about ${report.app.name}?`} text="This cannot be undone." yes="Delete the report" /></span>
    </>
  );
  return <Report report={report} id={scan.id} address={`/reports/${scan.id}`} when={`Checked ${timeAgo(report.finishedAt)}`} actions={actions} problem={problem} scan={scan} onSay={say} onAllow={allow} />;
}
