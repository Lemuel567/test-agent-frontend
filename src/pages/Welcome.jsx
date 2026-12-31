// The start page for someone who is not signed in.
import example from '../lib/example.json';
import { useFields } from '../lib/fields.js';
import { Link, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { FieldList } from '../parts/FieldList.jsx';
import { AboutFinding, FindingBody } from '../parts/Finding.jsx';
import { LevelIcon, SeverityMark, Total, WayIcon } from '../parts/Marks.jsx';

const SHOWN = 5;
const weakest = [...example.fields].sort((a, b) => (a.score ?? 101) - (b.score ?? 101)).slice(0, SHOWN);

const WAYS = [
  ['zip', 'A folder or ZIP', <>Choose the project on your computer. Installed packages and private <code>.env</code> files stay behind.</>],
  ['github', 'A GitHub link', 'Paste the address of a public project. SENTINEL gets the code itself.'],
  ['site', 'A live address', 'SENTINEL visits the pages like a visitor would, and never sends a form. It cannot see the code behind them.'],
];

export function Welcome() {
  useTitle('Have your app inspected');
  const { settings } = useSession();
  const fields = useFields();
  const { verdict, finding } = example;
  const start = settings.signUpOpen ? <Link className="button" to="/sign-up">Create an account</Link> : <Link className="button" to="/sign-in">Sign in</Link>;
  return (
    <>
      <div className="band">
        <div className="wrap opening hero split">
          <div className="stack" style={{ gap: 22 }}>
            <h1>Have your app inspected</h1>
            <p>Hand in the code of your app, or its address. SENTINEL checks it in 12 fields, from security to accessibility, and shows what is wrong, where it is and how to fix it.</p>
            <div className="row">{start}<Link className="button plain" to="/example">See an example report</Link></div>
            <p className="small">Your code is read, never run, and deleted after the check.</p>
          </div>
          <section className="panel sample" aria-labelledby="sample-heading">
            <div className="sample-top">
              <div className="stack tight">
                <h2 id="sample-heading">{example.name}</h2>
                <p className="verdict"><LevelIcon score={verdict.score} /> {verdict.title}</p>
              </div>
              <Total score={verdict.score} />
            </div>
            <FieldList fields={weakest} />
            <p className="small soft">A real result for a practice app with flaws built in on purpose. These are its {SHOWN} weakest fields of {example.fields.length}.</p>
          </section>
        </div>
      </div>
      <div className="wrap section demo">
        <div className="stack">
          <h2>Every flaw comes with its fix</h2>
          <p>A report does not only say that something is wrong. It shows the exact line, why it matters and what to do about it.</p>
          <p>Copy a flaw as a task, and give it to your developer or your AI coding helper.</p>
          <p><Link to="/example">Open the whole example report</Link></p>
        </div>
        <article className="panel stack">
          <div className="stack tight">
            <SeverityMark severity={finding.severity} />
            <h3 className="big">{finding.title}</h3>
            <div className="soft small"><AboutFinding finding={finding} fieldName="Security" /></div>
          </div>
          <FindingBody finding={finding} />
        </article>
      </div>
      <div className="shaded">
        <div className="wrap section stack" style={{ gap: 26 }}>
          <h2>Three ways to hand it in</h2>
          <ul className="three">
            {WAYS.map(([id, name, text]) => <li key={id}><WayIcon way={id} /><div><h3>{name}</h3><p>{text}</p></div></li>)}
          </ul>
        </div>
      </div>
      {fields.length > 0 && (
        <div className="wrap section stack" style={{ gap: 22 }}>
          <h2>What it looks for</h2>
          <ul className="questions">
            {fields.map((f) => <li key={f.id}><h3>{f.name}</h3><p className="soft">{f.question}</p></li>)}
          </ul>
          <p className="message calm"><span><strong>And what only you can try:</strong> each report also lists tests that fit your app, step by step.</span></p>
        </div>
      )}
      <div className="band">
        <div className="wrap section stack closing">
          <h2>No tool finds every flaw</h2>
          <p>SENTINEL never attacks an app and cannot tell whether your business rules are right. So every report also says what was not checked. <Link to="/about">Read more about the checks</Link>.</p>
          <div className="row">{start}</div>
        </div>
      </div>
    </>
  );
}
