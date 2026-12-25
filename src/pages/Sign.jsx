// Signing in and creating an account.
import { useState } from 'react';
import { api } from '../lib/api.js';
import { go, Link, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { Opening } from '../parts/Frame.jsx';
import { KeptUntil } from '../parts/KeptUntil.jsx';
import { Message } from '../parts/Marks.jsx';

export function Sign({ isNew, reason = null }) {
  const title = isNew ? 'Create an account' : 'Sign in';
  useTitle(title);
  const { user, settings, setUser } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isShown, setShown] = useState(false);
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
    <>
      <Opening title={title}>
        <p>{reason ?? (isNew ? 'Your reports are kept in your account. Other users cannot see them.' : 'Your reports are waiting for you.')}</p>
      </Opening>
      <div className="wrap section">
        <form className="panel stack narrow" onSubmit={submit}>
          {isNew && <KeptUntil />}
          {problem && <Message>{problem}</Message>}
          <label className="field">Email address
            <input type="email" name="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">Password
            {isNew && <span className="hint">At least 10 characters. A few words in a row work well. Keep it safe, because a lost password cannot be replaced.</span>}
            <input type={isShown ? 'text' : 'password'} name="password" autoComplete={isNew ? 'new-password' : 'current-password'} required minLength={isNew ? 10 : undefined} maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <label className="tick"><input type="checkbox" checked={isShown} onChange={(e) => setShown(e.target.checked)} />Show the password</label>
          <button type="submit" className="button" disabled={isBusy}>{title}</button>
          {isNew
            ? <p className="small soft">Already have an account? <Link to="/sign-in">Sign in</Link>. See <Link to="/privacy">what happens with your data</Link>.</p>
            : settings.signUpOpen && <p className="small soft">New here? <Link to="/sign-up">Create an account</Link>. A lost password cannot be replaced. If that happened, make a new account with another email address.</p>}
        </form>
      </div>
    </>
  );
}
