// A real report that everybody can open, to see what SENTINEL finds before making an account.
import { useEffect, useState } from 'react';
import { day } from '../lib/format.js';
import { Link, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { Opening } from '../parts/Frame.jsx';
import { Message } from '../parts/Marks.jsx';
import { Report } from '../parts/Report.jsx';

export function Example() {
  useTitle('Example report');
  const { user, settings } = useSession();
  const [report, setReport] = useState(null);
  const [problem, setProblem] = useState(null);
  useEffect(() => {
    // It is large, so it is only loaded here.
    import('../lib/example-report.json').then((file) => setReport(file.default), () => setProblem('The example could not be loaded. Check your connection and open this page again.'));
  }, []);
  if (!report) return <Opening title="Example report">{problem ? <Message>{problem}</Message> : <p>One moment…</p>}</Opening>;
  const actions = (
    <>
      {user ? <Link className="button" to="/">Check your own app</Link> : <Link className="button" to={settings.signUpOpen ? '/sign-up' : '/sign-in'}>Check your own app</Link>}
      <button type="button" className="button plain" onClick={() => window.print()}>Print or save as PDF</button>
    </>
  );
  return (
    <>
      <p className="notice">This is an example: a real report about OWASP NodeGoat, a practice app with flaws built in on purpose.</p>
      <Report report={report} id="example" address="/example" when={`Checked on ${day(report.finishedAt)}`} actions={actions} />
    </>
  );
}
