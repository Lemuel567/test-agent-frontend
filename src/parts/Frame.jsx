// The top and bottom of every page.
import { useState } from 'react';
import { api } from '../lib/api.js';
import { go, Link } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { Message } from './Marks.jsx';

export function Header({ path }) {
  const session = useSession();
  const [isBusy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const at = (to) => ({ to: to || '/', 'aria-current': path === to ? 'page' : undefined });
  const signOut = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await api.signOut();
      session.setUser(null);
      go('/');
    } catch {
      // Never look signed out while the next person at this computer could still open the reports.
      setProblem('You are still signed in, because SENTINEL cannot be reached. Check your connection and try again.');
    }
    setBusy(false);
  };
  return (
    <header className="band">
      <div className="wrap bar">
        <Link className="brand" to="/"><img src="/icon.svg" alt="" width="30" height="30" />SENTINEL</Link>
        <nav aria-label="Main">
          {session?.user && <Link {...at('')}>Your reports</Link>}
          <Link {...at('/about')}>What it checks</Link>
          {session?.user && <Link {...at('/learning')}>What it learned</Link>}
          {session?.user && <Link {...at('/account')}>Account</Link>}
          {session && !session.user && <Link {...at('/sign-in')}>Sign in</Link>}
        </nav>
        {session?.user && <button type="button" className="as-link" onClick={signOut} disabled={isBusy}>Sign out</button>}
      </div>
      {problem && <div className="wrap"><Message>{problem}</Message></div>}
    </header>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="wrap row">
        <span>SENTINEL reads and looks. It never attacks an app.</span>
        <span className="row"><Link to="/about">What it checks</Link><Link to="/privacy">Your data</Link></span>
      </div>
    </footer>
  );
}

// The blue band that opens a page.
export function Opening({ title, children }) {
  return (
    <div className="band">
      <div className="wrap opening stack">
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  );
}
