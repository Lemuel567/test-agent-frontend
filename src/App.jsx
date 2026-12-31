import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { api, lateness } from './lib/api.js';
import { useAddress } from './lib/router.jsx';
import { SessionContext } from './lib/session.js';
import { Message } from './parts/Marks.jsx';
import { Footer, Header } from './parts/Frame.jsx';
import { About } from './pages/About.jsx';
import { Account } from './pages/Account.jsx';
import { Example } from './pages/Example.jsx';
import { Home } from './pages/Home.jsx';
import { Learning } from './pages/Learning.jsx';
import { NotFound } from './pages/NotFound.jsx';
import { Privacy } from './pages/Privacy.jsx';
import { ReportPage } from './pages/ReportPage.jsx';
import { Sign } from './pages/Sign.jsx';

function pageFor(path, user) {
  const signIn = <Sign key="in" isNew={false} reason="Please sign in to see this page." />;
  const report = /^\/reports\/([\w-]+)$/.exec(path)?.[1];
  if (report) return user ? <ReportPage key={report} id={report} /> : signIn;
  switch (path) {
    case '': return <Home />;
    case '/sign-in': return <Sign key="in" isNew={false} />;
    case '/signed-out': return user ? <Home /> : <Sign key="out" isNew={false} reason="You are signed out. See you next time." />;
    case '/sign-up': return <Sign key="up" isNew />;
    case '/account': return user ? <Account /> : signIn;
    case '/learning': return user ? <Learning /> : signIn;
    case '/about': return <About />;
    case '/example': return <Example />;
    case '/privacy': return <Privacy />;
    default: return <NotFound />;
  }
}

export function App() {
  const path = useAddress().split('?')[0].replace(/\/$/, '');
  const [session, setSession] = useState(null);
  const [problem, setProblem] = useState(null);
  const isLate = useSyncExternalStore(lateness.watch, lateness.isLate);
  const main = useRef(null);
  const shownPath = useRef(path);

  useEffect(() => {
    api.me().then(setSession, (err) => setProblem(err.message));
  }, []);

  // A screen reader continues at the new page, not in the middle of the old one.
  useEffect(() => {
    if (shownPath.current === path) return;
    shownPath.current = path;
    main.current?.focus({ preventScroll: true });
  }, [path]);

  const value = useMemo(() => session && {
    ...session,
    setUser: (user) => setSession((s) => ({ ...s, user })),
    // Gives the text to show for a failed request. If the session has ended, the sign-in page appears instead.
    explain: (err) => {
      if (err.status === 401) setSession((s) => ({ ...s, user: null }));
      return err.message;
    },
  }, [session]);

  return (
    <SessionContext value={value}>
      <a className="skip" href="#main">Skip to the content</a>
      <Header path={path} />
      <p role="status" className={isLate ? 'late' : 'only-read'}>{isLate && 'Waiting for the server. If nobody used it for a while, it needs about a minute to wake up.'}</p>
      <main id="main" tabIndex={-1} ref={main}>
        {value && pageFor(path, value.user)}
        {problem && <div className="wrap section"><Message>{problem}</Message></div>}
      </main>
      <Footer />
    </SessionContext>
  );
}
