// What the report page needs to know about severities, certainty and scores.
export const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'];
export const SEVERITY = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Info' };
export const CERTAINTY = {
  confirmed: ['Confirmed', 'SENTINEL saw this directly.'],
  likely: ['Likely', 'There is strong evidence, but no proof.'],
  potential: ['Check by hand', 'This may be fine. Someone who knows the app should look at it.'],
};

// How a score from 0 to 100 is shown.
export function levelOf(score) {
  if (score === null) return { id: 'none', name: 'Not checked' };
  if (score >= 90) return { id: 'good', name: 'Good' };
  if (score >= 70) return { id: 'fair', name: 'Fair' };
  if (score >= 40) return { id: 'weak', name: 'Weak' };
  return { id: 'poor', name: 'Poor' };
}

// filter: { field, severity, text, hidden }
export function filterFindings(findings, hiddenKeys, { field, severity, text = '', hidden = false }) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return findings.filter((f) => {
    if (hiddenKeys.includes(f.key) !== hidden) return false;
    if ((field && f.field !== field) || (severity && f.severity !== severity)) return false;
    if (!words.length) return true;
    const all = `${f.id} ${f.title} ${f.why} ${f.fix} ${f.cwe ?? ''} ${f.places.map((p) => `${p.file ?? p.url ?? ''} ${p.note ?? ''}`).join(' ')}`.toLowerCase();
    return words.every((w) => all.includes(w));
  });
}

export const whereIs = (p) => (p.file ? `${p.file}${p.line ? `, line ${p.line}` : ''}` : p.url ?? 'The whole project');

// A finding written as a task, to paste into a chat with a developer or an AI coding helper.
export function asTask(finding, appName) {
  const places = finding.places.slice(0, 15).map((p) => `- ${whereIs(p)}${p.note ? `: ${p.note}` : ''}`);
  if (finding.total > places.length) places.push(`- and ${finding.total - places.length} more`);
  return [
    `Please fix this flaw in ${appName}: ${finding.title}`, '', `Why it matters: ${finding.why}`, '', 'Where:', ...places, '',
    `How to fix it: ${finding.fix}`, ...(finding.example ? ['', 'Example:', finding.example] : []), '',
    `${finding.certainty === 'confirmed' ? 'Check each place first.' : 'This was found by an automatic check and may be wrong, so check each place first.'} Change only what is needed, and say what you changed.`,
  ].join('\n');
}
