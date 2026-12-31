// A question in front of the page, for steps that cannot be undone.
import { useEffect, useId, useRef } from 'react';

export function AskFirst({ title, text, yes, no = 'Keep it', isDanger = true, isBusy, onYes, onNo }) {
  const dialog = useRef(null);
  const heading = useId();
  useEffect(() => {
    const box = dialog.current;
    box.showModal();
    return () => box.close();
  }, []);
  return (
    <dialog ref={dialog} className="panel" aria-labelledby={heading} onCancel={onNo}>
      <div className="stack">
        <h2 id={heading}>{title}</h2>
        <p>{text}</p>
        <div className="row">
          <button type="button" className={isDanger ? 'button danger' : 'button'} onClick={onYes} disabled={isBusy}>{yes}</button>
          <button type="button" className="button plain" onClick={onNo}>{no}</button>
        </div>
      </div>
    </dialog>
  );
}
