import { useState } from 'react';
import { api } from '../lib/api.js';
import { go, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { forgetTicks } from '../lib/ticks.js';
import { Opening } from '../parts/Frame.jsx';
import { Message } from '../parts/Marks.jsx';

export function Account() {
  useTitle('Your account');
  const { user, setUser, explain } = useSession();
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState(null);
  const [isBusy, setBusy] = useState(false);

  const remove = async (e) => {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      await api.deleteAccount(password);
      forgetTicks();
      setUser(null);
      go('/');
    } catch (err) {
      setProblem(explain(err));
      setBusy(false);
    }
  };

  return (
    <>
      <Opening title="Your account"><p>You are signed in as {user.email}.</p></Opening>
      <div className="wrap section">
        <form className="panel stack narrow" onSubmit={remove}>
          <h2>Delete your account</h2>
          <p>This deletes your account and all your reports right away. It cannot be undone.</p>
          {problem && <Message>{problem}</Message>}
          <label className="field">Your password
            <input type="password" name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button type="submit" className="button danger" disabled={isBusy}>Delete my account and all reports</button>
        </form>
      </div>
    </>
  );
}
