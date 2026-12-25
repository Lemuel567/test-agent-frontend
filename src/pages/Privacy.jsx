import { day } from '../lib/format.js';
import { useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { Opening } from '../parts/Frame.jsx';

export function Privacy() {
  useTitle('Your data');
  const { keptUntil } = useSession().settings;
  return (
    <>
      <Opening title="What happens with your data"><p>The short version: your code is read, checked and deleted. Only the report stays.</p></Opening>
      <div className="wrap section">
        <div className="text">
          <h2>Your code</h2>
          <ul>
            <li>If you choose a folder, your browser packs it. Private settings files such as <code>.env</code>, installed packages and the content of pictures never leave your computer.</li>
            <li>The code is read on the server that runs SENTINEL. It is never run, and it is not sent to anyone else.</li>
            <li>The uploaded ZIP is deleted as soon as the check ends, also when the check fails.</li>
            <li>The report keeps a few lines of code around each flaw. Passwords and keys in those lines are hidden first.</li>
          </ul>
          <h2>What others get to see</h2>
          <ul>
            <li>To find known problems in packages, SENTINEL sends their names and versions to public databases: npm, PyPI, OSV and Maven Central. Your code, your name and the name of your app are not sent.</li>
            <li>A GitHub link is opened on GitHub, and a live address is visited like any visitor would. Those sites see the visit in their own records.</li>
            <li>There are no ads, no tracking and no outside scripts on these pages.</li>
          </ul>
          <h2>What is kept</h2>
          <ul>
            <li>Your email address, your password in a form that cannot be read back, your reports, and what you say about the findings. That is all.</li>
            <li>It is kept on the server that runs SENTINEL, or in a database that only this server uses. Other users cannot see it, but whoever runs SENTINEL could.</li>
            {keptUntil && <li>This is a trial server. It keeps all of this until {day(keptUntil)}.</li>}
            <li>SENTINEL only learns from an app when you allow it. It then uses your answers, the kind of flaw and the programming language, never your code. A note about a flaw that it missed can be read by whoever runs this SENTINEL.</li>
            <li>One cookie keeps you signed in. It goes away when you sign out.</li>
            <li>What you tick off under “Try it yourself” stays in your own browser. It is not sent to the server.</li>
            <li>You can delete one report at a time, or your account with everything in it. Both happen right away.</li>
          </ul>
        </div>
      </div>
    </>
  );
}
