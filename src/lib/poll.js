// Repeats a request while something is still going on. The next one only starts when the last one is answered.
import { useEffect, useEffectEvent } from 'react';

export function usePoll(isOn, seconds, ask) {
  const onTick = useEffectEvent(ask);
  useEffect(() => {
    if (!isOn) return undefined;
    const stop = new AbortController();
    const start = Date.now();
    // The longer it takes, the less often it asks: up to 8 seconds in between. A slow server needs its time for the check.
    const pause = () => Math.min(8000, seconds * 1000 + (Date.now() - start) / 20);
    let timer;
    const tick = async () => {
      // Nobody is looking at a hidden tab, so it can wait.
      if (!document.hidden) await onTick(stop.signal);
      if (!stop.signal.aborted) timer = setTimeout(tick, pause());
    };
    timer = setTimeout(tick, pause());
    return () => {
      stop.abort();
      clearTimeout(timer);
    };
  }, [isOn, seconds]);
}
