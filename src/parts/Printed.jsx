// The whole report on one page, for printing or saving as a PDF.
import { FieldList } from './FieldList.jsx';
import { AboutFinding, FindingBody, Standards } from './Finding.jsx';
import { SeverityMark } from './Marks.jsx';
import { CheckedTab } from './CheckedTab.jsx';
import { Together } from './Together.jsx';
import { TryTab } from './TryTab.jsx';

export function Printed({ report, id }) {
  const names = Object.fromEntries(report.fields.map((f) => [f.id, f.name]));
  const findings = report.findings.filter((f) => !report.hidden.includes(f.key));
  return (
    <>
      <div className="wrap section stack"><h2>Scores</h2><FieldList fields={report.fields} /></div>
      {report.together?.length > 0 && <div className="wrap section"><Together report={report} /></div>}
      <div className="wrap section stack">
        <h2>What was found</h2>
        {!findings.length && <p>Nothing was found in what could be checked. That does not prove there are no flaws.</p>}
        {findings.map((f) => (
          <article key={f.key} className="printed">
            <h3>{f.title}</h3>
            <div className="row soft small"><SeverityMark severity={f.severity} /><span><AboutFinding finding={f} fieldName={names[f.field]} answer={report.answers[f.key]} /></span></div>
            <FindingBody finding={f} answer={report.answers[f.key]} />
            <Standards finding={f} />
          </article>
        ))}
      </div>
      {report.tryouts?.length > 0 && <TryTab report={report} id={id} />}
      <CheckedTab report={report} />
    </>
  );
}
