// Signing in and creating an account.
import { useState } from 'react';
import { api } from '../lib/api.js';
import { go, Link, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { Opening } from '../parts/Frame.jsx';
import { KeptUntil } from '../parts/KeptUntil.jsx';
import { LevelIcon, Message } from '../parts/Marks.jsx';
import { PasswordField } from '../parts/PasswordField.jsx';

const PROMISES = ['Your code is read, never run, and deleted after the check.', 'Other users cannot see your reports.', 'You can delete your account and everything in it at any time.'];

export function Sign({ isNew, reason = null }) {
  const title = isNew ? 'Create an account' : 'Sign in';
  useTitle(title);
  const { user, settings, setUser } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState(null);
  const [isBusy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      const answer = await (isNew ? api.signUp : api.signIn)(email, password);
      setUser(answer.user);
      // Someone who opened a report first stays there. Everyone else goes to the start page.
      if (/^\/sign-/.test(window.location.pathname)) go('/', { replace: true });
    } catch (err) {
      setProblem(err.message);
      setBusy(false);
    }
  };

  if (user) {
    return (
      <Opening title="You are signed in">
        <p>{user.email}</p>
        <div className="row"><Link className="button" to="/">Go to your reports</Link></div>
      </Opening>
    );
  }
  if (isNew && !settings.signUpOpen) {
    return (
      <Opening title="New accounts are closed">
        <p>The person who runs this server does not accept new accounts at the moment.</p>
        <div className="row"><Link className="button" to="/sign-in">Sign in</Link></div>
      </Opening>
    );
  }
  return (
    <div className="band">
      <div className="wrap opening split sign">
        <div className="stack">
          <h1>{title}</h1>
          <p>{reason ?? (isNew ? 'Then you can hand in your first app right away.' : 'Your reports are waiting for you.')}</p>
          {isNew && <ul className="promises">{PROMISES.map((p) => <li key={p}><LevelIcon score={100} />{p}</li>)}</ul>}
        </div>
        <form className="panel stack" onSubmit={submit}>
          {isNew && <KeptUntil />}
          {problem && <Message>{problem}</Message>}
          <label className="field">Email address
            <input type="email" name="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <PasswordField label="Password" value={password} onChange={setPassword} isNew={isNew} hint={isNew ? 'At least 10 characters. A few words in a row work well. Keep it safe, because a lost password cannot be replaced.' : null} />
          <button type="submit" className="button" disabled={isBusy}>{title}</button>
          {isNew
            ? <p className="small soft">Already have an account? <Link to="/sign-in">Sign in</Link>. See <Link to="/privacy">what happens with your data</Link>.</p>
            : settings.signUpOpen && <p className="small soft">New here? <Link to="/sign-up">Create an account</Link>. A lost password cannot be replaced. If that happened, make a new account with another email address.</p>}
        </form>
      </div>
    </div>
  );
}
