// The start page for someone who is not signed in.
import { EXAMPLE } from '../lib/example.js';
import { useFields } from '../lib/fields.js';
import { Link, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { FieldList } from '../parts/FieldList.jsx';

export function Welcome() {
  useTitle('Have your app inspected');
  const { settings } = useSession();
  const fields = useFields();
  return (
    <>
      <div className="band">
        <div className="wrap opening split">
          <div className="stack" style={{ gap: 22 }}>
            <h1>Have your app inspected</h1>
            <p>Hand in the code of your app, or its address. SENTINEL checks it in 11 fields, from security to accessibility, and shows what is wrong, where it is and how to fix it.</p>
            <div className="row">
              {settings.signUpOpen && <Link className="button" to="/sign-up">Create an account</Link>}
              <Link className={settings.signUpOpen ? 'button plain' : 'button'} to="/sign-in">Sign in</Link>
            </div>
          </div>
          <figure className="panel sample">
            <div className="sample-top"><span className="score">{EXAMPLE.score}<small>of 100</small></span><strong>{EXAMPLE.title}</strong></div>
            <FieldList fields={EXAMPLE.fields} />
            <figcaption className="small soft">A real result: {EXAMPLE.name}, a practice app with flaws built in on purpose.</figcaption>
          </figure>
        </div>
      </div>
      <div className="wrap section stack" style={{ gap: 26 }}>
        <h2>Three ways to hand it in</h2>
        <div className="three">
          <div className="stack" style={{ gap: 6 }}><h3>A folder or ZIP</h3><p>Choose the project on your computer. Installed packages and private <code>.env</code> files stay behind.</p></div>
          <div className="stack" style={{ gap: 6 }}><h3>A GitHub link</h3><p>Paste the address of a public project. SENTINEL gets the code itself.</p></div>
          <div className="stack" style={{ gap: 6 }}><h3>A live address</h3><p>SENTINEL visits the pages like a visitor would. It follows links, but never sends a form.</p></div>
        </div>
      </div>
      {fields.length > 0 && (
        <div className="shaded">
          <div className="wrap section stack" style={{ gap: 22 }}>
            <h2>What it looks for</h2>
            <ul className="questions">{fields.map((f) => <li key={f.id}><h3>{f.name}</h3><p className="soft">{f.question}</p></li>)}</ul>
          </div>
        </div>
      )}
      <div className="wrap section stack">
        <h2>What it cannot do</h2>
        <p>No tool finds every flaw. SENTINEL never attacks an app and cannot tell whether your business rules are right. So every report lists what was not checked, and gives you tests that fit your app to do by hand. <Link to="/about">Read more about the checks</Link>.</p>
      </div>
    </>
  );
}
