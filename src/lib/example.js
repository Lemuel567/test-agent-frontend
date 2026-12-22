// The result shown on the start page. These are the real scores of OWASP NodeGoat (github.com/OWASP/NodeGoat).
// To renew them, check that project with SENTINEL and copy the scores.
export const EXAMPLE = {
  name: 'OWASP NodeGoat',
  score: 39,
  title: 'Not safe to use yet',
  fields: [
    { id: 'security', name: 'Security', status: 'checked', score: 5 },
    { id: 'privacy', name: 'Privacy', status: 'checked', score: 89 },
    { id: 'dependencies', name: 'Third-party packages', status: 'checked', score: 2 },
    { id: 'reliability', name: 'Bugs and reliability', status: 'checked', score: 87 },
    { id: 'performance', name: 'Speed', status: 'checked', score: 100 },
    { id: 'accessibility', name: 'Accessibility', status: 'checked', score: 62 },
    { id: 'web', name: 'Mobile, links and search', status: 'checked', score: 84 },
    { id: 'quality', name: 'Code quality', status: 'checked', score: 83 },
    { id: 'architecture', name: 'Structure', status: 'checked', score: 100 },
    { id: 'testing', name: 'Automated tests', status: 'checked', score: 100 },
    { id: 'setup', name: 'Docs and setup', status: 'checked', score: 100 },
  ],
};
