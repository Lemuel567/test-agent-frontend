// Flaws that are worse together than each of them alone.
import { Arrow } from './Marks.jsx';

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
          ? <details key={c.id} className="finding chain"><summary><span className="title">{c.title}</span><Arrow /></summary><div className="inside">{inside(c)}</div></details>
          : <article key={c.id} className="printed"><Heading>{c.title}</Heading>{inside(c)}</article>))}
      </div>
    </section>
  );
}
