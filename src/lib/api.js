// Talks to the backend. Every failed request throws an error whose message can be shown as it is.
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const OFFLINE = 'SENTINEL cannot be reached. Check your connection and try again in a minute.';

// Whether an answer takes long. A free server that nobody used for a while is asleep, and needs about a minute to wake up.
const late = new Set();
const watchers = new Set();
const tell = () => watchers.forEach((watcher) => watcher());
export const lateness = {
  watch(watcher) {
    watchers.add(watcher);
    return () => watchers.delete(watcher);
  },
  isLate: () => late.size > 0,
};

async function ask(method, path, { body, signal } = {}) {
  let response;
  const timer = setTimeout(() => {
    late.add(timer);
    tell();
  }, 5000);
  try {
    response = await fetch(`/api${path}`, { method, signal, headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(OFFLINE, 0);
  } finally {
    clearTimeout(timer);
    if (late.delete(timer)) tell();
  }
  if (response.status === 204) return null;
  const answer = await response.json().catch(() => null);
  if (!response.ok || !answer) throw new ApiError(answer?.error ?? OFFLINE, response.status);
  return answer;
}

export const api = {
  me: () => ask('GET', '/auth/me'),
  fields: () => ask('GET', '/fields').then((a) => a.fields),
  signIn: (email, password) => ask('POST', '/auth/login', { body: { email, password } }),
  signUp: (email, password) => ask('POST', '/auth/register', { body: { email, password } }),
  signOut: () => ask('POST', '/auth/logout', { body: {} }),
  changePassword: (password, newPassword) => ask('PUT', '/auth/me/password', { body: { password, newPassword } }),
  deleteAccount: (password) => ask('DELETE', '/auth/me', { body: { password } }),
  scans: (signal) => ask('GET', '/scans', { signal }).then((a) => a.scans),
  scan: (id, signal) => ask('GET', `/scans/${encodeURIComponent(id)}`, { signal }).then((a) => a.scan),
  report: (id, signal) => ask('GET', `/scans/${encodeURIComponent(id)}/report`, { signal }).then((a) => a.report),
  start: (details) => ask('POST', '/scans', { body: { ...details, mayTest: true } }).then((a) => a.scan),
  // answer: right, wrong, fine, or null to take it back
  say: (id, key, answer) => ask('PUT', `/scans/${encodeURIComponent(id)}/answers`, { body: { key, answer } }),
  allowLearning: (id, mayLearn) => ask('PUT', `/scans/${encodeURIComponent(id)}/learning`, { body: { mayLearn } }).then((a) => a.scan),
  addMissed: (id, note) => ask('POST', `/scans/${encodeURIComponent(id)}/missed`, { body: note }),
  removeMissed: (id) => ask('DELETE', `/learning/missed/${encodeURIComponent(id)}`).then((a) => a.learning),
  learning: (signal) => ask('GET', '/learning', { signal }).then((a) => a.learning),
  useLessons: (ids, isUsed) => ask('PUT', '/learning/lessons', { body: { ids, isUsed } }).then((a) => a.learning),
  ai: (signal) => ask('GET', '/ai', { signal }).then((a) => a.ai),
  tryAi: () => ask('POST', '/ai/test', { body: {} }),
  remove: (id) => ask('DELETE', `/scans/${encodeURIComponent(id)}`),
  // An older kind of request is used here because it can say how far the upload is.
  upload(zip, { name, site, previousId, mayLearn, withAi }, onProgress) {
    const query = new URLSearchParams({ name, mayTest: '1', ...(mayLearn && { mayLearn: '1' }), ...(withAi && { withAi: '1' }), ...(site && { site }), ...(previousId && { previousId }) });
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open('POST', `/api/scans/upload?${query}`);
      request.setRequestHeader('content-type', 'application/zip');
      request.responseType = 'json';
      request.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      request.onload = () => (request.status === 201 && request.response ? resolve(request.response.scan) : reject(new ApiError(request.response?.error ?? OFFLINE, request.status)));
      request.onerror = () => reject(new ApiError(OFFLINE, 0));
      request.send(zip);
    });
  },
};
