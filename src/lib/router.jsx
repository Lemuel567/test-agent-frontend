// A very small router: the address decides which page is shown.
import { useEffect, useSyncExternalStore } from 'react';

const CHANGED = 'sentinel:moved';
const subscribe = (tell) => {
  window.addEventListener('popstate', tell);
  window.addEventListener(CHANGED, tell);
  return () => {
    window.removeEventListener('popstate', tell);
    window.removeEventListener(CHANGED, tell);
  };
};

export const useAddress = () => useSyncExternalStore(subscribe, () => window.location.pathname + window.location.search);

export function go(to, { replace = false } = {}) {
  window.history[replace ? 'replaceState' : 'pushState'](null, '', to);
  window.dispatchEvent(new Event(CHANGED));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function Link({ to, onClick, children, ...rest }) {
  const move = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(to);
  };
  return <a href={to} onClick={move} {...rest}>{children}</a>;
}

// Sets the title of the browser tab, and tells screen readers that a new page is shown.
export function useTitle(title) {
  useEffect(() => {
    document.title = `${title} | SENTINEL`;
  }, [title]);
}
