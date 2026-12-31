// What the pages need to know about severities, certainty, scores and answers.
import { isFoundByAi } from './ai.js';
import { plural } from './format.js';

export const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'];
export const SEVERITY = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Info' };
export const CERTAINTY = {
  confirmed: ['Confirmed', 'SENTINEL saw this directly.'],
  likely: ['Likely', 'There is strong evidence, but no proof.'],
  potential: ['Check by hand', 'This may be fine. Someone who knows the app should look at it.'],
};

// What someone can say about a finding.
export const ANSWERS = { right: 'Right', wrong: 'Wrong', fine: 'Fine in my app' };
// These two no longer count in the score.
export const isOut = (answer) => answer === 'wrong' || answer === 'fine';

// What people said about a kind of finding: { from, right, all }
export const peopleSaid = ({ from, right, all }) => (from === 'potential' ? `right in ${right} of ${plural(all, 'app')}` : `wrong in ${all - right} of ${plural(all, 'app')}`);

// How a score from 0 to 100 is shown.
export function levelOf(score) {
  if (score === null) return { id: 'none', name: 'Not checked' };
  if (score >= 90) return { id: 'good', name: 'Good' };
  if (score >= 70) return { id: 'fair', name: 'Fair' };
  if (score >= 40) return { id: 'weak', name: 'Weak' };
  return { id: 'poor', name: 'Poor' };
}

// The level that goes with a verdict. A live address alone gets no score, and can still be in a bad state.
const WITHOUT_SCORE = { stop: 'poor', fix: 'weak', unfinished: 'weak' };
export const verdictLevel = ({ score, level }) => (score === null ? WITHOUT_SCORE[level] ?? 'none' : levelOf(score).id);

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

// Live pages often stand on one single line, so its number says nothing there.
export const whereIs = (p) => (p.file ? `${p.file}${p.line ? `, line ${p.line}` : ''}` : p.url ? `${p.url}${p.line > 1 ? `, line ${p.line}` : ''}` : 'The whole project');

// Lines from the middle of a file often start far to the right. What they all have in front is left out, so that they fit on a phone.
export function withoutIndent(lines) {
  const fronts = lines.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)[0]);
  if (!fronts.length) return lines;
  const [first] = fronts;
  let shared = 0;
  while (shared < first.length && fronts.every((f) => f[shared] === first[shared])) shared++;
  return lines.map((l) => l.slice(shared));
}

// A finding written as a task, to paste into a chat with a developer or an AI coding helper.
export function asTask(finding, appName, answer = null) {
  const places = finding.places.slice(0, 15).map((p) => `- ${whereIs(p)}${p.note ? `: ${p.note}` : ''}`);
  if (finding.total > places.length) places.push(`- and ${finding.total - places.length} more`);
  return [
    `Please fix this flaw in ${appName}: ${finding.title}`, '', `Why it matters: ${finding.why}`, '', 'Where:', ...places, '',
    `How to fix it: ${finding.fix}`, ...(finding.example ? ['', 'Example:', finding.example] : []), '',
    `${finding.certainty === 'confirmed' || answer === 'right' ? 'Check each place first.' : `This was found by an ${isFoundByAi(finding) ? 'AI model' : 'automatic check'} and may be wrong, so check each place first.`} Change only what is needed, and say what you changed.`,
  ].join('\n');
}

// A flaw that SENTINEL missed, written as a task to make a rule for it.
export function asRule({ text, place }) {
  return [
    `Please teach SENTINEL a new rule. It missed this flaw: ${text}`, ...(place ? ['', `Where it was: ${place}`] : []), '',
    'The code is in test-agents-backend: the rules in src/rules, the checks that use them in src/checks, and the tests in test.',
    'Find this kind of flaw also when it is written a little differently. Add a test with code that has the flaw, and one with correct code that must not be reported. Then run npm test.',
  ].join('\n');
}
