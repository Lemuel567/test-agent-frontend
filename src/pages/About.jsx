import { useFields } from '../lib/fields.js';
import { CERTAINTY, SEVERITIES } from '../lib/report.js';
import { Link, useTitle } from '../lib/router.jsx';
import { Opening } from '../parts/Frame.jsx';
import { SeverityMark } from '../parts/Marks.jsx';
import { Cell, Row, RowName, Table } from '../parts/Table.jsx';

const MEANING = {
  critical: 'Someone could take over the app or its data right now. Fix this before anything else.',
  high: 'A serious risk, or something important that is broken. Fix it soon.',
  medium: 'A real problem with limited harm, or one that needs special circumstances.',
  low: 'Small, but worth fixing when you are in the area.',
  info: 'Good to know. Nothing is wrong yet.',
};

export function About() {
  useTitle('What it checks');
  const fields = useFields();
  return (
    <>
      <Opening title="What SENTINEL checks, and what it cannot see">
        <p>It reads the code of an app and visits its live pages like a visitor would. It never runs the code, never sends a form and never attacks.</p>
      </Opening>
      <div className="wrap section stack" style={{ gap: 52 }}>
        <div className="stack">
          <h2>The 12 fields</h2>
          <Table label="The 12 fields" head={['Field', 'The question', 'What needs a person']}>
            {fields.map((f) => <Row key={f.id}><RowName>{f.name}</RowName><Cell>{f.question}</Cell><Cell name="What needs a person">{f.limits.map((l) => <div key={l}>{l}</div>)}</Cell></Row>)}
          </Table>
        </div>
        <div className="halves">
          <div className="stack">
            <h2>How bad is it?</h2>
            <ul className="meanings">{SEVERITIES.map((s) => <li key={s}><SeverityMark severity={s} /><span>{MEANING[s]}</span></li>)}</ul>
          </div>
          <div className="stack">
            <h2>How sure is it?</h2>
            <ul className="meanings">{Object.values(CERTAINTY).map(([name, meaning]) => <li key={name}><strong>{name}</strong><span>{meaning}</span></li>)}</ul>
          </div>
        </div>
        <div className="halves">
          <div className="stack">
            <h2>Which apps it knows</h2>
            <p>Websites, servers and APIs. Phone apps for Android and iPhone, also made with Flutter or React Native. Apps with AI features. The settings of servers and cloud accounts, such as Docker, Kubernetes, Terraform and nginx.</p>
            <p>JavaScript, TypeScript, Python, PHP, Java, Kotlin, C#, Go and Ruby get the deepest checks: what a visitor sends is followed to the place where it does harm. Dart and Swift get fewer checks. C, C++, Rust and Scala are only searched for a few well-known mistakes.</p>
            <p>When most of an app is written in another language, the report says so and gives no score for it.</p>
          </div>
          <div className="stack">
            <h2>How the scores work</h2>
            <p>Each field starts at 100 and loses points for every flaw. Serious flaws, flaws SENTINEL is sure about and flaws in many places cost more. Things marked “Check by hand” cost little.</p>
            <p>The total counts security most. With a critical flaw it is never above 39, with a high-risk flaw never above 69, and with a medium one never above 89. An app that is not finished never gets more than 59. Every further flaw of that kind lowers the total again.</p>
            <p>A live address alone gets no total. From outside, most of an app cannot be seen.</p>
          </div>
          <div className="stack">
            <h2>Chains, and things to try yourself</h2>
            <p>Two small flaws can add up to a big one. A login that allows endless tries is bad, and with short passwords it is much worse. The report shows such chains first.</p>
            <p>Some flaws only show up when a person uses the app, such as paying less than an order costs. So each report also lists tests that fit your app, with the steps to take and what should happen.</p>
          </div>
          <div className="stack">
            <h2>No tool finds everything</h2>
            <p>A good score means that nothing was found in what could be checked. It does not prove that an app is safe. In an exam with 97 real security holes in JavaScript projects, SENTINEL found 40%. For an app that handles money, health or other sensitive data, also have a person test it.</p>
            <p>SENTINEL can also be wrong, above all in large apps. In a trial with 32 real apps, only every third serious warning was right. Under each finding you can say “Right”, “Wrong” or “Fine in my app”. What is wrong or fine stops counting, in this report and the next ones about the same app.</p>
          </div>
          <div className="stack">
            <h2>An AI model can read along</h2>
            <p>Whoever runs a SENTINEL can add an AI model. When you allow it, that one reads your app too, the way a person would. It can find flaws for which there is no rule. Each finding then says “Found by AI”.</p>
            <p>An AI model can also make things up. So SENTINEL only shows what points to a line that is really in your app, and has the model look at everything a second time.</p>
          </div>
          <div className="stack">
            <h2>It learns from your answers</h2>
            <p>If you allow it, SENTINEL learns from your answers how sure it should be. Each lesson first has to pass an exam, and never hides a flaw. You can also tell it about a flaw that it missed.</p>
          </div>
          <div className="stack">
            <h2>See it for yourself</h2>
            <p>The <Link to="/example">example report</Link> is about a practice app with flaws built in on purpose. You can open it without an account.</p>
          </div>
        </div>
      </div>
    </>
  );
}
