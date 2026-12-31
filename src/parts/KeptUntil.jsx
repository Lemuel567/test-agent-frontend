// Says until when this server keeps everything, if it does not keep it for good.
import { day } from '../lib/format.js';
import { useSession } from '../lib/session.js';

export function KeptUntil({ children = null }) {
  const { keptUntil } = useSession().settings;
  if (!keptUntil) return null;
  return <p className="message calm"><span>Trial server: accounts and reports are kept until <strong>{day(keptUntil)}</strong>.{children && ' '}{children}</span></p>;
}
