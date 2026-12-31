import { useState } from 'react';
import { api } from '../lib/api.js';
import { go, Link, useTitle } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { forgetTicks } from '../lib/ticks.js';
import { AiState } from '../parts/AiState.jsx';
import { Opening } from '../parts/Frame.jsx';
import { Message } from '../parts/Marks.jsx';
import { PasswordField } from '../parts/PasswordField.jsx';

function ChangePassword() {
  const { explain } = useSession();
  const [password, setPassword] = useState('');
  const [next, setNext] = useState('');
  const [problem, setProblem] = useState(null);
  const [isBusy, setBusy] = useState(false);
  const [isDone, setDone] = useState(false);
  const change = async (e) => {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    setDone(false);
    try {
      await api.changePassword(password, next);
      setPassword('');
      setNext('');
      setDone(true);
    } catch (err) {
      setProblem(explain(err));
    }
    setBusy(false);
  };
  return (
    <form className="panel stack" onSubmit={change}>
      <h2>Change your password</h2>
      <p>You stay signed in here. Every other browser and phone is signed out.</p>
      {problem && <Message>{problem}</Message>}
      <p role="status" className={isDone ? 'message calm' : 'only-read'}>{isDone && 'Your password is changed.'}</p>
      <PasswordField label="Password you have now" value={password} onChange={setPassword} />
      <PasswordField label="New password" name="new-password" value={next} onChange={setNext} isNew hint="At least 10 characters. A few words in a row work well." />
      <button type="submit" className="button" disabled={isBusy}>Change the password</button>
    </form>
  );
}

function DeleteAccount() {
  const { setUser, explain } = useSession();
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
    <form className="panel stack" onSubmit={remove}>
      <h2>Delete your account</h2>
      <p>This deletes your account and all your reports right away. It cannot be undone.</p>
      {problem && <Message>{problem}</Message>}
      <PasswordField label="Your password" value={password} onChange={setPassword} />
      <button type="submit" className="button danger" disabled={isBusy}>Delete my account and all reports</button>
    </form>
  );
}

export function Account() {
  useTitle('Your account');
  const { user } = useSession();
  return (
    <>
      <Opening title="Your account">
        <p>You are signed in as {user.email}.</p>
        {user.isOwner && <p>You are the owner of this SENTINEL. So you decide <Link to="/learning">which lessons it uses</Link>.</p>}
      </Opening>
      <div className="wrap section halves">
        {user.isOwner && <AiState />}
        <ChangePassword />
        <DeleteAccount />
      </div>
    </>
  );
}
