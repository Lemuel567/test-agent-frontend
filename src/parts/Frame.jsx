// The top and bottom of every page.
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { go, Link } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { AskFirst } from './AskFirst.jsx';
import { Logo, Message } from './Marks.jsx';

export function Header({ path }) {
  const session = useSession();
  const [isOpen, setOpen] = useState(false); // The menu, which is folded on a phone
  const [isBusy, setBusy] = useState(false);
  const [isAsking, setAsking] = useState(false); // "Do you want to sign out?"
  const [problem, setProblem] = useState(null);
  const menuButton = useRef(null);
  const close = () => setOpen(false);
  useEffect(close, [path]); // Also when someone goes back
  const at = (to) => ({ to: to || '/', onClick: close, 'aria-current': path === to ? 'page' : !to && path.startsWith('/reports/') ? 'true' : undefined });
  const ask = () => {
    close();
    setAsking(true);
  };
  const signOut = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await api.signOut();
      setAsking(false);
      session.setUser(null);
      go('/signed-out');
    } catch {
      setAsking(false);
      // Never look signed out while the next person at this computer could still open the reports.
      setProblem('You are still signed in, because SENTINEL cannot be reached. Check your connection and try again.');
    }
    setBusy(false);
  };
  const onKeyDown = (e) => {
    if (e.key !== 'Escape' || !isOpen) return;
    close();
    menuButton.current.focus();
  };
  return (
    <header className="top" onKeyDown={onKeyDown}>
      <div className="wrap bar">
        <Link className="brand" to="/" onClick={close}><Logo />SENTINEL</Link>
        {session?.user && (
          <button ref={menuButton} type="button" className="menu-button" aria-expanded={isOpen} aria-controls="menu" onClick={() => setOpen(!isOpen)}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={isOpen ? 'm5 5 10 10M15 5 5 15' : 'M3 5.5h14M3 10h14M3 14.5h14'} /></svg>Menu
          </button>
        )}
        <nav id="menu" aria-label="Main" className={session?.user ? `menu${isOpen ? ' open' : ''}` : undefined}>
          {session?.user && <Link {...at('')}>Your reports</Link>}
          <Link {...at('/about')}>What it checks</Link>
          {session?.user && <Link {...at('/learning')}>What it learned</Link>}
          {session?.user && <Link {...at('/account')}>Account</Link>}
          {session?.user && <button type="button" onClick={ask} disabled={isBusy}>Sign out</button>}
          {session && !session.user && <Link {...at('/sign-in')}>Sign in</Link>}
        </nav>
      </div>
      {problem && <div className="wrap"><Message>{problem}</Message></div>}
      {isAsking && <AskFirst title="Sign out?" text="You need your email address and password to sign in again." yes="Sign out" no="Stay signed in" isDanger={false} isBusy={isBusy} onYes={signOut} onNo={() => setAsking(false)} />}
    </header>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="wrap row">
        <span>SENTINEL reads and looks. It never attacks an app.</span>
        <span className="row"><Link to="/about">What it checks</Link><Link to="/example">Example report</Link><Link to="/privacy">Your data</Link></span>
      </div>
    </footer>
  );
}

// The blue band that opens a page. isCompact: for pages that people open often, where the work matters more than the words.
export function Opening({ title, children, isCompact = false }) {
  return (
    <div className="band">
      <div className={`wrap opening stack${isCompact ? ' compact' : ''}`}>
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  );
}
