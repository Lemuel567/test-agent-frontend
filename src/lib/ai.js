// What people should know about the AI model of this server, before and after it reads their app.
// ai: { name, place: 'computer', 'network' or 'internet', isGoogle, mayUse }, or null when there is none
export const AI_CHECK = 'ai-reader';
export const isFoundByAi = (finding) => finding.check === AI_CHECK;

export const aiName = (ai) => (ai.place === 'internet' ? `an AI model from ${ai.name}` : ai.name);

// What happens with the code. The free plan of Google is the only one whose rules SENTINEL knows.
export function whereCodeGoes(ai) {
  if (ai.place === 'computer') return 'Your code stays on this computer.';
  if (ai.place === 'network') return 'Your code stays in this network.';
  if (!ai.isGoogle) return `Your code is sent to ${ai.name} for this. The rules of that company say what happens with it there.`;
  return 'Your code is sent to Google for this. On the free plan, Google may use it to improve its products, and people there may read it.';
}
// Google's rules for people who use its free plan through the server of someone else
export const WHO_MAY = 'You have to be 18 or older, and must not be in the European Economic Area, Switzerland or the United Kingdom.';

// How sure an AI model is about what it found. It never counts as seen directly.
export const AI_CERTAINTY = {
  confirmed: 'An AI model found this.',
  likely: 'An AI model found this, and agreed when it looked a second time. It can still be wrong.',
  potential: 'An AI model found this. It can easily be wrong, so look at the code yourself first.',
};
