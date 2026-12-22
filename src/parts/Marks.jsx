// Small signs that go with a word. Each level has its own shape, so nobody has to tell colors apart.
import { levelOf, SEVERITY } from '../lib/report.js';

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

export function LevelIcon({ score, size = 18 }) {
  const { id } = levelOf(score);
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" fill="none">
      <circle cx="8" cy="8" r="8" fill={LEVEL_COLORS[id]} />
      <g stroke={id === 'poor' || id === 'good' ? '#fff' : '#0b0b0b'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" transform="translate(1.6 1.6) scale(.8)">{LEVEL_ICONS[id]}</g>
    </svg>
  );
}

export function Arrow() {
  return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m5.5 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function Message({ children, isCalm = false }) {
  return (
    <div className={isCalm ? 'message calm' : 'message'} role={isCalm ? 'status' : 'alert'}>
      {!isCalm && <SeverityMark severity="critical"><span className="only-read">Problem</span></SeverityMark>}
      <span>{children}</span>
    </div>
  );
}
