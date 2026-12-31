// For the owner: which AI model this server uses, and whether it works.
import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { aiName } from '../lib/ai.js';
import { timeAgo } from '../lib/format.js';
import { useSession } from '../lib/session.js';
import { Message } from './Marks.jsx';

const HELP = 'https://github.com/Lemuel567/test-agents-backend#let-an-ai-model-read-the-code';
const capital = (text) => text[0].toUpperCase() + text.slice(1);

function WhoMay({ ai }) {
  if (ai.isPrivate) return null;
  return <p>{ai.everyone ? `Everyone with an account can use it, for ${ai.perDay} apps a day.` : 'Only you can use it.'}</p>;
}

export function AiState() {
  const { explain } = useSession();
  const [ai, setAi] = useState(undefined);
  const [result, setResult] = useState(null); // { isGood, text }
  const [isBusy, setBusy] = useState(false);
  useEffect(() => {
    const stop = new AbortController();
    api.ai(stop.signal).then(setAi, (err) => err.name !== 'AbortError' && setResult({ isGood: false, text: explain(err) }));
    return () => stop.abort();
  }, [explain]);
  const tryIt = async () => {
    setBusy(true);
    setResult(null);
    try {
      const { ok, problem, ai: next } = await api.tryAi();
      setAi(next);
      setResult(ok ? { isGood: true, text: `It works. ${next.last.model} answered.` } : { isGood: false, text: problem });
    } catch (err) {
      setResult({ isGood: false, text: explain(err) });
    }
    setBusy(false);
  };
  return (
    <section className="panel stack">
      <h2>AI model</h2>
      {ai === null && <p>There is none yet. With one, SENTINEL can find flaws that its rules miss. <a href={HELP} target="_blank" rel="noreferrer">How to add one for free</a></p>}
      {ai && (
        <>
          <p>{capital(aiName(ai))} can read apps here. The person who hands an app in has to allow it each time.</p>
          <WhoMay ai={ai} />
          <p className="soft small">{ai.models.length > 1 ? `It starts with ${ai.models[0]}. When the free limit of that one is used up, it goes on with ${ai.models.slice(1).join(', ')}.` : `The model is ${ai.models[0]}.`}</p>
          {ai.last && !result && <p className="soft small">{ai.last.ok ? 'It last answered' : `The last question failed: ${ai.last.problem} That was`} {timeAgo(new Date(ai.last.at).toISOString())}.</p>}
          <button type="button" className="button start-self" disabled={isBusy} onClick={tryIt}>{isBusy ? 'Asking…' : 'See if it works'}</button>
        </>
      )}
      {result && !result.isGood && <Message>{result.text}</Message>}
      <p role="status" className={result?.isGood ? 'message calm' : 'only-read'}>{result?.isGood && result.text}</p>
    </section>
  );
}
