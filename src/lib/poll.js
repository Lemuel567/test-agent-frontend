// Repeats a request while something is still going on. The next one only starts when the last one is answered.
import { useEffect, useEffectEvent } from 'react';

export function usePoll(isOn, seconds, ask) {
  const onTick = useEffectEvent(ask);
  useEffect(() => {
    if (!isOn) return undefined;
    const stop = new AbortController();
    let timer;
    const tick = async () => {
      // Nobody is looking at a hidden tab, so it can wait.
      if (!document.hidden) await onTick(stop.signal);
      if (!stop.signal.aborted) timer = setTimeout(tick, seconds * 1000);
    };
    timer = setTimeout(tick, seconds * 1000);
    return () => {
      stop.abort();
      clearTimeout(timer);
    };
  }, [isOn, seconds]);
}
