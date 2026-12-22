import { useSession } from '../lib/session.js';
import { Reports } from './Reports.jsx';
import { Welcome } from './Welcome.jsx';

export function Home() {
  const { user } = useSession();
  return user ? <Reports /> : <Welcome />;
}
