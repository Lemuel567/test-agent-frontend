// A field for a password that can be shown while typing.
import { useId, useState } from 'react';

export function PasswordField({ label, hint = null, value, onChange, isNew = false, name = 'password' }) {
  const [isShown, setShown] = useState(false);
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <span className="hint" id={`${id}-hint`}>{hint}</span>}
      <span className="password">
        <input id={id} type={isShown ? 'text' : 'password'} name={name} autoComplete={isNew ? 'new-password' : 'current-password'} aria-describedby={hint ? `${id}-hint` : undefined} required minLength={isNew ? 10 : undefined} maxLength={200} value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" aria-label={`${isShown ? 'Hide' : 'Show'}: ${label}`} onClick={() => setShown(!isShown)}>{isShown ? 'Hide' : 'Show'}</button>
      </span>
    </div>
  );
}
