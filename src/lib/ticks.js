// Which things someone has tried already. Kept in this browser only, for each report.
import { useState } from 'react';

const nameOf = (id) => `sentinel-tried-${id}`;

function read(id) {
  try {
    const kept = JSON.parse(localStorage.getItem(nameOf(id)));
    return Array.isArray(kept) ? kept : [];
  } catch {
    return []; // Some browsers keep nothing. Then the ticks last until the page is closed.
  }
}

export function useTicks(id) {
  const [ticks, setTicks] = useState(() => read(id));
  const tick = (name, isOn) => {
    const next = isOn ? [...ticks, name] : ticks.filter((t) => t !== name);
    setTicks(next);
    try {
      if (next.length) localStorage.setItem(nameOf(id), JSON.stringify(next));
      else localStorage.removeItem(nameOf(id));
    } catch { /* See above. */ }
  };
  return [ticks, tick];
}

// Without an id, the ticks of all reports are forgotten.
export function forgetTicks(id = '') {
  try {
    for (const name of Object.keys(localStorage)) if (id ? name === nameOf(id) : name.startsWith(nameOf(''))) localStorage.removeItem(name);
  } catch { /* Nothing was kept. */ }
}
