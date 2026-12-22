// The whole report on one page, for printing or saving as a PDF.
import { FieldList } from './FieldList.jsx';
import { aboutFinding, FindingBody } from './Finding.jsx';
import { SeverityMark } from './Marks.jsx';
import { CheckedTab } from './CheckedTab.jsx';

export function Printed({ report }) {
  const names = Object.fromEntries(report.fields.map((f) => [f.id, f.name]));
  const findings = report.findings.filter((f) => !report.hidden.includes(f.key));
  return (
    <>
      <div className="wrap section stack"><h2>Scores</h2><FieldList fields={report.fields} /></div>
      <div className="wrap section stack">
        <h2>What was found</h2>
        {!findings.length && <p>Nothing was found in what could be checked. That does not prove there are no flaws.</p>}
        {findings.map((f) => (
          <article key={f.key} className="printed">
            <h3>{f.title}</h3>
            <div className="row soft small"><SeverityMark severity={f.severity} />{aboutFinding(f, names[f.field])}</div>
            <FindingBody finding={f} showsAll={false} heading="h4" />
          </article>
        ))}
      </div>
      <CheckedTab report={report} />
    </>
  );
}
