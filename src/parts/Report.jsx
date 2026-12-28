// A finished report: the score on top, and its parts as tabs.
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { plural } from '../lib/format.js';
import { verdictLevel } from '../lib/report.js';
import { Link, useAddress } from '../lib/router.jsx';
import { AddressesTab } from './AddressesTab.jsx';
import { ChangesTab } from './ChangesTab.jsx';
import { CheckedTab } from './CheckedTab.jsx';
import { FindingsTab } from './FindingsTab.jsx';
import { LevelIcon, Message, Total } from './Marks.jsx';
import { Printed } from './Printed.jsx';
import { TryTab } from './TryTab.jsx';

const LONG_NAME = 24;

// address: where the report is shown. when: a text about its age. actions: the buttons on top.
// scan, onSay and onAllow are only there for someone's own report.
export function Report({ report, id, address, when, actions, problem = null, scan = null, onSay = null, onAllow = null }) {
  const [isPrinting, setPrinting] = useState(false);
  const wanted = new URLSearchParams(useAddress().split('?')[1]).get('tab');
  const bar = useRef(null);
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

  const tabs = [
    { id: 'findings', name: `Findings (${count})`, show: () => <FindingsTab report={report} scan={scan} onSay={onSay} onAllow={onAllow} /> },
    report.comparison && { id: 'changes', name: 'Since last time', show: () => <ChangesTab report={report} /> },
    report.tryouts?.length > 0 && { id: 'try', name: 'Try it yourself', show: () => <TryTab report={report} id={id} /> },
    report.endpoints.length > 0 && { id: 'addresses', name: 'Server addresses', show: () => <AddressesTab report={report} /> },
    { id: 'checked', name: 'What was checked', show: () => <CheckedTab report={report} /> },
  ].filter(Boolean);
  const tab = tabs.find((t) => t.id === wanted) ?? tabs[0];
  const facts = [app.files > 0 && plural(app.files, 'file'), app.lines > 0 && `${plural(app.lines, 'line')} of code`, app.site && plural(app.site.pages.length, 'live page'), app.site?.read?.scripts > 0 && `${plural(app.site.read.scripts, 'script')} of the site`, app.frameworks.slice(0, 4).join(', '), when].filter(Boolean);

  // On a phone the bar with the tabs is wider than the screen. The chosen one must not stay outside of it.
  useEffect(() => {
    const chosen = bar.current.querySelector('[aria-current]');
    bar.current.scrollLeft = chosen.offsetLeft - (bar.current.clientWidth - chosen.offsetWidth) / 2;
  }, [tab.id]);

  return (
    <>
      <div className="band">
        <div className="wrap opening report-top">
          <div className="stack tight">
            <h1 className={app.name.length > LONG_NAME ? 'long' : undefined}>{app.name}</h1>
            <p className="verdict"><LevelIcon level={verdictLevel(verdict)} size={22} /> {verdict.title}</p>
          </div>
          {verdict.score !== null && <Total score={verdict.score} />}
          <div className="stack rest">
            <p>{verdict.text}</p>
            <div className="facts">{facts.map((f) => <span key={f}>{f}</span>)}</div>
            <div className="actions">{actions}</div>
          </div>
        </div>
        <nav className="wrap tabs" aria-label="Parts of the report" ref={bar}>
          {tabs.map((t) => <Link key={t.id} to={`${address}${t === tabs[0] ? '' : `?tab=${t.id}`}`} aria-current={t === tab ? 'page' : undefined}>{t.name}</Link>)}
        </nav>
      </div>
      {problem && <div className="wrap section"><Message>{problem}</Message></div>}
      {isPrinting ? <Printed report={report} id={id} /> : tab.show()}
    </>
  );
}
