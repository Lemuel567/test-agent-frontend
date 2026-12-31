// Small signs that go with a word. Each level has its own shape, so nobody has to tell colors apart.
import { levelOf, SEVERITY } from '../lib/report.js';

// The sign of SENTINEL, for the dark band on top of each page.
export function Logo() {
  return (
    <svg width="31" height="22" viewBox="5 7.4 24.2 17.2" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 9.5h10M7 16h7M7 22.5h10" stroke="var(--button)" strokeWidth="3" />
      <path d="m18 16.5 3.2 3.2L27 12" stroke="currentColor" strokeWidth="3.4" />
    </svg>
  );
}

const COLORS = { critical: 'var(--poor)', high: 'var(--weak)', medium: 'var(--fair)', low: 'var(--low)', info: 'none' };
const SHAPES = {
  critical: <path d="M5.3.8h5.4l4 4v6.4l-4 4H5.3l-4-4V4.8z" />,
  high: <path d="M8 .9 15.4 14.6H.6z" />,
  medium: <path d="M8 .4 15.6 8 8 15.6.4 8z" />,
  low: <circle cx="8" cy="8" r="5.6" />,
  info: <circle cx="8" cy="8" r="5.6" strokeWidth="2" stroke="currentColor" />,
};
const INNER = { critical: 'M8 4v4.6M8 11.1v.9', high: 'M8 6v3.6M8 11.8v.7' };

export function SeverityMark({ severity, children }) {
  return (
    <span className="mark">
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill={COLORS[severity]}>
        {SHAPES[severity]}
        {INNER[severity] && <path d={INNER[severity]} stroke={severity === 'critical' ? '#fff' : '#0b0b0b'} strokeWidth="1.8" strokeLinecap="round" />}
      </svg>
      {children ?? SEVERITY[severity]}
    </span>
  );
}

const LEVEL_ICONS = {
  good: <path d="m3.4 8.3 3.1 3.1 6.2-6.6" />,
  fair: <path d="M3 8h10" />,
  weak: <path d="M8 3.4v5.4M8 12v.5" />,
  poor: <path d="m4 4 8 8M12 4l-8 8" />,
  none: <path d="M4 12 12 4" />,
};
const LEVEL_COLORS = { good: 'var(--good)', fair: 'var(--fair)', weak: 'var(--weak)', poor: 'var(--poor)', none: 'var(--line)' };

export function LevelIcon({ score, level = levelOf(score).id, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" fill="none">
      <circle cx="8" cy="8" r="8" fill={LEVEL_COLORS[level]} />
      <g stroke={level === 'poor' || level === 'good' ? '#fff' : '#0b0b0b'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" transform="translate(1.6 1.6) scale(.8)">{LEVEL_ICONS[level]}</g>
    </svg>
  );
}

// A score as a large number, with a bar in the color of its level.
export function Total({ score, isSmall = false }) {
  const level = levelOf(score);
  return (
    <div className={`total level-${level.id}${isSmall ? ' small-total' : ''}`}>
      <span className="score">{score}{isSmall ? <span className="only-read"> out of 100, {level.name}</span> : <small>{' '}of 100<span className="only-read">, {level.name}</span></small>}</span>
      <span className="meter"><i style={{ width: `${score}%` }} /></span>
    </div>
  );
}

// The three ways to hand in an app.
const WAYS = {
  zip: <path d="M3 6.6C3 5.7 3.7 5 4.6 5h4.1l2.2 2.5h8.5c.9 0 1.6.7 1.6 1.6v8.3c0 .9-.7 1.6-1.6 1.6H4.6c-.9 0-1.6-.7-1.6-1.6z" />,
  github: <><circle cx="7" cy="5.5" r="2.4" /><circle cx="7" cy="18.5" r="2.4" /><circle cx="17" cy="8" r="2.4" /><path d="M7 7.9v8.2M17 10.4c0 3.9-4.6 3.7-8 5.9" /></>,
  site: <><circle cx="12" cy="12" r="9" /><path d="M3.4 9.2h17.2M3.4 14.8h17.2M12 3c-5 5.4-5 12.6 0 18M12 3c5 5.4 5 12.6 0 18" /></>,
};
export function WayIcon({ way }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{WAYS[way]}</svg>;
}

export function Arrow() {
  return <svg className="arrow" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m5.5 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function Message({ children, isCalm = false }) {
  return (
    <div className={isCalm ? 'message calm' : 'message'} role={isCalm ? 'status' : 'alert'}>
      {!isCalm && <SeverityMark severity="critical"><span className="only-read">Problem</span></SeverityMark>}
      <span>{children}</span>
    </div>
  );
}
