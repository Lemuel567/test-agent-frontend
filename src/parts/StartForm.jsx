// The form that hands in an app.
import { useState } from 'react';
import { aiName, WHO_MAY, whereCodeGoes } from '../lib/ai.js';
import { api } from '../lib/api.js';
import { size } from '../lib/format.js';
import { packFiles } from '../lib/pack.js';
import { go } from '../lib/router.jsx';
import { useSession } from '../lib/session.js';
import { CodePicker } from './CodePicker.jsx';
import { Message, WayIcon } from './Marks.jsx';
import { LEARN_HINT } from './Teach.jsx';

// hadIt: whether an AI model read this app the last time
function AiTick({ isTicked, hadIt, onChange }) {
  const { user, settings: { ai } } = useSession();
  const more = ai.place === 'internet'
    ? 'SENTINEL first hides the passwords, keys and email addresses that it recognises. Do not tick this for code that has to stay secret. The check then takes some minutes longer.'
    : 'This can take a long time.';
  return (
    <label className="tick">
      <input type="checkbox" name="withAi" checked={isTicked} onChange={(e) => onChange(e.target.checked)} />
      <span>Let {aiName(ai)} read this app too (optional).
        <span className="hint">It can find more, but can be wrong. {whereCodeGoes(ai)}</span>
        {isTicked && <span className="hint">{more}{ai.isGoogle && !user.isOwner ? ` ${WHO_MAY}` : ''}</span>}
        {hadIt && !isTicked && <span className="hint">The last time, an AI model read this app too. Without it, what it found then cannot be compared.</span>}
      </span>
    </label>
  );
}

const WAYS = [['zip', 'Folder or ZIP'], ['github', 'GitHub link'], ['site', 'Live address']];

// again: an earlier check of the same app, to compare with.
// from: a check whose details are filled in. That is the same one, or one that failed.
export function StartForm({ again, from }) {
  const { settings, explain } = useSession();
  const [way, setWay] = useState(from?.kind ?? 'zip');
  const [code, setCode] = useState(null);
  const [github, setGithub] = useState(from?.kind === 'github' ? from.target : '');
  const [site, setSite] = useState((from?.kind === 'site' ? from.target : from?.site) ?? '');
  const [mayTest, setMayTest] = useState(false);
  const [mayLearn, setMayLearn] = useState(from?.mayLearn ?? false);
  // When the code leaves this server, the box has to be ticked anew each time.
  const [withAi, setWithAi] = useState(Boolean(from?.withAi && settings.ai?.mayUse && settings.ai.place !== 'internet'));
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(null); // { step, share }

  async function send() {
    const extra = { site: site.trim() || undefined, previousId: again?.id, mayLearn, withAi };
    if (way === 'github') return api.start({ ...extra, github: github.trim() });
    if (way === 'site') return api.start(extra);
    if (!code) throw new Error('Choose your project folder or a ZIP file first.');
    const packed = code.zip ? { blob: code.zip } : await packFiles(code.files, (share) => setBusy({ step: 'Packing your files', share }));
    if (packed.blob.size > settings.maxUpload) throw new Error(`This is ${size(packed.blob.size)}, and at most ${size(settings.maxUpload)} is possible. ${code.zip ? 'Choose the project folder instead. SENTINEL then leaves out what it does not need.' : 'Choose only the folder with your code.'}`);
    setBusy({ step: 'Uploading', share: 0 });
    return api.upload(packed.blob, { ...extra, name: code.name }, (share) => setBusy({ step: share < 1 ? 'Uploading' : 'Starting the check', share }));
  }

  const submit = async (e) => {
    e.preventDefault();
    setProblem(null);
    setBusy({ step: 'Starting the check', share: null });
    try {
      const scan = await send();
      go(`/reports/${scan.id}`);
    } catch (err) {
      setProblem(explain(err));
      setBusy(null);
    }
  };

  const address = (
    <label className="field">{way === 'site' ? 'Address of the site' : 'Is it online too? Add its address (optional)'}
      <span className="hint">{way === 'site' ? 'This way, only the outside is checked, like seeing a house from the street. Most flaws are in the code, so hand that in too if you have it.' : 'The live pages are then checked as well.'}</span>
      <input type="text" inputMode="url" autoCapitalize="none" autoComplete="off" spellCheck="false" name="site" placeholder="https://example.com" required={way === 'site'} value={site} onChange={(e) => setSite(e.target.value)} />
    </label>
  );
  return (
    <form className="panel stack" style={{ gap: 20 }} onSubmit={submit}>
      <fieldset className="ways">
        <legend className="only-read">How do you want to hand in your app?</legend>
        {WAYS.map(([id, name]) => <label key={id}><input type="radio" name="way" value={id} checked={way === id} onChange={() => { setWay(id); setProblem(null); }} /><WayIcon way={id} />{name}</label>)}
      </fieldset>
      {way === 'zip' && <CodePicker choice={code} onChoose={(c) => { setCode(c); setProblem(null); }} onProblem={setProblem} />}
      {way === 'github' && (
        <label className="field">Address of the project on GitHub
          <span className="hint">The project has to be public. For a private one, choose the folder instead.</span>
          <input type="text" inputMode="url" autoCapitalize="none" autoComplete="off" spellCheck="false" name="github" placeholder="https://github.com/owner/project" required value={github} onChange={(e) => setGithub(e.target.value)} />
        </label>
      )}
      {address}
      <label className="tick"><input type="checkbox" name="mayTest" required checked={mayTest} onChange={(e) => setMayTest(e.target.checked)} />This app is mine, or I have permission to check it.</label>
      <label className="tick">
        <input type="checkbox" name="mayLearn" checked={mayLearn} onChange={(e) => setMayLearn(e.target.checked)} />
        <span>SENTINEL may learn from my answers about this app (optional).{mayLearn && <span className="hint">{LEARN_HINT}</span>}</span>
      </label>
      {settings.ai?.mayUse && <AiTick isTicked={withAi} hadIt={Boolean(from?.withAi)} onChange={setWithAi} />}
      {problem && <Message>{problem}</Message>}
      {busy
        ? <div role="status" className="stack" style={{ gap: 8 }}><span>{busy.step}{busy.share !== null && `, ${Math.round(busy.share * 100)}%`}</span><div className="progress"><i style={{ width: `${(busy.share ?? 0) * 100}%` }} /></div></div>
        : <button type="submit" className="button">Start the check</button>}
      <p className="small soft">Your code is read, never run, and deleted {withAi && settings.ai.place === 'internet' ? 'from this server ' : ''}after the check.</p>
    </form>
  );
}
