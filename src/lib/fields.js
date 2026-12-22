// The list of fields comes from the server, so that both sides always agree. It is only asked for once.
import { useEffect, useState } from 'react';
import { api } from './api.js';

let known = null;

export function useFields() {
  const [fields, setFields] = useState(known ?? []);
  useEffect(() => {
    if (known) return undefined;
    let isGone = false;
    api.fields().then((list) => {
      known = list;
      if (!isGone) setFields(list);
    }, () => {});
    return () => {
      isGone = true;
    };
  }, []);
  return fields;
}
