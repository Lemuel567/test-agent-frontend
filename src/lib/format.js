export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

export const day = (time) => new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function timeAgo(time, now = Date.now()) {
  const seconds = Math.max(0, (now - new Date(time).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  for (const [size, name, limit] of [[60, 'minute', 60], [3600, 'hour', 24], [86_400, 'day', 14]]) {
    const n = Math.floor(seconds / size);
    if (n < limit) return `${plural(n, name)} ago`;
  }
  return day(time);
}

// '41 seconds' or '2 min 5 s', or null when one of the two times is missing
export function duration(from, to) {
  const seconds = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 1000);
  if (!from || !to || !(seconds > 0)) return null;
  return seconds < 60 ? plural(seconds, 'second') : `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${seconds % 60} s` : ''}`;
}

export const size = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
