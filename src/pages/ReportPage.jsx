// One check: how far it is, or the finished report.
import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { api } from '../lib/api.js';
import { plural, timeAgo } from '../lib/format.js';
import { usePoll } from '../lib/poll.js';
import { levelOf } from '../lib/report.js';
import { go, Link, useAddress, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { forgetTicks } from '../lib/ticks.js';
import { AddressesTab } from '../parts/AddressesTab.jsx';
import { AskFirst } from '../parts/AskFirst.jsx';
import { ChangesTab } from '../parts/ChangesTab.jsx';
import { CheckedTab } from '../parts/CheckedTab.jsx';
import { FindingsTab } from '../parts/FindingsTab.jsx';
import { Opening } from '../parts/Frame.jsx';
import { LevelIcon, Message } from '../parts/Marks.jsx';
import { Printed } from '../parts/Printed.jsx';
import { TryTab } from '../parts/TryTab.jsx';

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
  useTitle(`${percent}% Checking ${scan.name}`);
  return (
    <Opening title={`Checking ${scan.name}`}>
      <div className="stack narrow" style={{ gap: 10 }}>
        <div className="progress" role="progressbar" aria-label="Progress of the check" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><i style={{ width: `${percent}%` }} /></div>
        <p>{scan.progress?.step ?? 'Starting'}…</p>
        <p className="small">You can close this page. The report will be in your list when it is done.</p>
      </div>
      {problem && <Message>{problem}</Message>}
      <div className="row"><RemoveButton scan={scan} label="Stop the check" title="Stop this check?" text="Nothing is kept from it." yes="Stop it" /></div>
    </Opening>
  );
}

function Failed({ scan }) {
  useTitle(`${scan.name} could not be checked`);
  return (
    <Opening title={`${scan.name} could not be checked`}>
      <p>{scan.error}</p>
      <div className="row">
        <Link className="button" to="/">Try again</Link>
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
  const [isPrinting, setPrinting] = useState(false);
  const wanted = new URLSearchParams(useAddress().split('?')[1]).get('tab');
  const { app, verdict } = report;
  const count = report.findings.length - report.hidden.length;

  // The page changes into one long version just before it is printed, and back afterwards.
  useEffect(() => {
    const change = (e) => flushSync(() => setPrinting(e.type === 'beforeprint'));
    window.addEventListener('beforeprint', change);
    window.addEventListener('afterprint', change);
    return () => {
      window.removeEventListener('beforeprint', change);
      window.removeEventListener('afterprint', change);
    };
  }, []);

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

  const tabs = [
    { id: 'findings', name: `Findings (${count})`, show: () => <FindingsTab report={report} scan={scan} onSay={say} onAllow={allow} /> },
    report.comparison && { id: 'changes', name: 'Since last time', show: () => <ChangesTab report={report} /> },
    report.tryouts?.length > 0 && { id: 'try', name: 'Try it yourself', show: () => <TryTab report={report} id={scan.id} /> },
    report.endpoints.length > 0 && { id: 'addresses', name: 'Server addresses', show: () => <AddressesTab report={report} /> },
    { id: 'checked', name: 'What was checked', show: () => <CheckedTab report={report} /> },
  ].filter(Boolean);
  const tab = tabs.find((t) => t.id === wanted) ?? tabs[0];
  const facts = [app.files > 0 && plural(app.files, 'file'), app.lines > 0 && `${plural(app.lines, 'line')} of code`, app.site && plural(app.site.pages.length, 'live page'), app.frameworks.slice(0, 4).join(', '), `Checked ${timeAgo(report.finishedAt)}`].filter(Boolean);

  return (
    <>
      <div className="band">
        <div className="wrap opening report-top">
          <div className="stack">
            <h1>{app.name}</h1>
            <p className="verdict"><LevelIcon score={verdict.score} size={22} /> {verdict.title}</p>
            <p>{verdict.text}</p>
            <div className="facts">{facts.map((f) => <span key={f}>{f}</span>)}</div>
            <div className="row actions">
              <Link className="button slim" to={`/?again=${scan.id}`}>Check again</Link>
              <button type="button" className="button plain slim" onClick={() => window.print()}>Print or save as PDF</button>
              <a className="button plain slim" href={`/api/scans/${scan.id}/report.md`} download>Download as text</a>
              <RemoveButton scan={scan} label="Delete" title={`Delete the report about ${app.name}?`} text="This cannot be undone." yes="Delete the report" />
            </div>
          </div>
          {verdict.score !== null && <div className="score">{verdict.score}<small>of 100<span className="only-read">, {levelOf(verdict.score).name}</span></small></div>}
        </div>
        <nav className="wrap tabs" aria-label="Parts of the report">
          {tabs.map((t) => <Link key={t.id} to={`/reports/${scan.id}${t === tabs[0] ? '' : `?tab=${t.id}`}`} aria-current={t === tab ? 'page' : undefined}>{t.name}</Link>)}
        </nav>
      </div>
      {problem && <div className="wrap section"><Message>{problem}</Message></div>}
      {isPrinting ? <Printed report={report} id={scan.id} /> : tab.show()}
    </>
  );
}
