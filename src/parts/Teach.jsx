// Teaching SENTINEL: whether it may learn from this app, and flaws that it missed.
import { useState } from 'react';
import { api } from '../lib/api.js';
import { Link } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { Message } from './Marks.jsx';

export const LEARN_HINT = 'It uses your answers, the kind of flaw and the programming language. Never your code.';

// Shown after an answer. "Fine in my app" teaches nothing, so there it is left out.
export function LearnNote({ mayLearn, onAllow }) {
  if (mayLearn) return <span>SENTINEL can learn from this.</span>;
  return <span>This only counts in your report. <button type="button" className="as-link" onClick={() => onAllow(true)}>Let SENTINEL learn from this app</button></span>;
}

function MissedForm({ scanId, onSent }) {
  const { explain } = useSession();
  const [text, setText] = useState('');
  const [place, setPlace] = useState('');
  const [problem, setProblem] = useState(null);
  const [isBusy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.addMissed(scanId, { text, place });
      onSent();
    } catch (err) {
      setProblem(explain(err));
      setBusy(false);
    }
  };
  return (
    <form className="stack" onSubmit={send}>
      <label className="field">What did it miss?
        <span className="hint">For example: the first account has a password that is easy to guess.</span>
        <textarea name="missed" rows={3} minLength={10} maxLength={1000} required value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label className="field">Where is it? (optional)
        <span className="hint">For example: schema.sql, line 12</span>
        <input type="text" name="place" autoComplete="off" maxLength={300} value={place} onChange={(e) => setPlace(e.target.value)} />
      </label>
      <p className="small soft">Whoever runs this SENTINEL can read your note. Leave out passwords and names.</p>
      {problem && <Message>{problem}</Message>}
      <button type="submit" className="button slim start-self" disabled={isBusy}>Send the note</button>
    </form>
  );
}

export function Teach({ scan, onAllow }) {
  const [step, setStep] = useState(null); // null, 'writing' or 'sent'
  return (
    <section className="panel stack" aria-labelledby="teach-heading">
      <h2 id="teach-heading">Teach SENTINEL</h2>
      <label className="tick">
        <input type="checkbox" name="mayLearn" checked={scan.mayLearn} onChange={(e) => onAllow(e.target.checked)} />
        <span>SENTINEL may learn from my answers about this app.<span className="hint">{LEARN_HINT}</span></span>
      </label>
      {scan.mayLearn && step !== 'writing' && (
        <div className="row">
          <button type="button" className="button plain slim" onClick={() => setStep('writing')}>{step === 'sent' ? 'It missed another flaw' : 'It missed a flaw'}</button>
          <span role="status" className="small soft">{step === 'sent' && <>Thank you. Your note is on <Link to="/learning">the list for new rules</Link>.</>}</span>
        </div>
      )}
      {scan.mayLearn && step === 'writing' && <MissedForm scanId={scan.id} onSent={() => setStep('sent')} />}
    </section>
  );
}
