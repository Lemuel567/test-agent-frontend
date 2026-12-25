// Flaws that are worse together than each of them alone.
import { Arrow } from './Marks.jsx';

// Two links of a chain
const ChainMark = () => <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M7.6 10.4a3 3 0 0 0 4.4.2l2.5-2.5a3 3 0 0 0-4.3-4.3L9.4 4.6M10.4 7.6a3 3 0 0 0-4.4-.2L3.5 9.9a3 3 0 0 0 4.3 4.3l.8-.8" /></svg>;

export function Together({ report, onOpen = null, heading: Heading = 'h3' }) {
  const chains = report.together ?? [];
  if (!chains.length) return null;
  const named = (key) => report.findings.find((f) => f.key === key);
  const inside = (chain) => (
    <>
      <p>{chain.why}</p>
      <ul className="plain-list">{chain.findings.map(named).map((f) => <li key={f.key}>{onOpen ? <button type="button" className="as-link" onClick={() => onOpen(f)}>{f.title}</button> : f.title}</li>)}</ul>
    </>
  );
  return (
    <section className="stack tight together" aria-labelledby="together-heading">
      <h2 id="together-heading">Flaws that make each other worse</h2>
      <p className="soft">Each one is bad on its own. Together they are worse. Fixing one of them already breaks the chain.</p>
      <div className="findings">
        {chains.map((c) => (onOpen
          ? <details key={c.id} className="finding chain"><summary><ChainMark /><span className="title">{c.title}</span><Arrow /></summary><div className="inside">{inside(c)}</div></details>
          : <article key={c.id} className="printed"><Heading>{c.title}</Heading>{inside(c)}</article>))}
      </div>
    </section>
  );
}
