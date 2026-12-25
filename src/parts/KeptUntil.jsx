// Says until when this server keeps everything, if it does not keep it for good.
import { day } from '../lib/format.js';
import { useSession } from '../lib/session.js';

export function KeptUntil({ children = null }) {
  const { keptUntil } = useSession().settings;
  if (!keptUntil) return null;
  return <p className="message calm"><span>This is a trial server. It keeps accounts and reports until <strong>{day(keptUntil)}</strong>. {children}</span></p>;
}
