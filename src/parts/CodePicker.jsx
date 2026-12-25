// Lets someone choose their project folder or a ZIP, by button or by dragging it here.
import { useRef, useState } from 'react';
import { plural, size } from '../lib/format.js';
import { filesFromDrop, isPrivate, isWanted } from '../lib/pack.js';

const CAN_PICK_FOLDERS = 'webkitdirectory' in HTMLInputElement.prototype;
const isZip = (file) => /\.zip$/i.test(file.name) || /zip/.test(file.type);

// Tells the form what was chosen: { zip, name } or { files, name }.
function choiceOf(files, isFolder) {
  if (!isFolder && files.length === 1 && isZip(files[0].file)) return { zip: files[0].file, name: files[0].file.name.replace(/\.zip$/i, '') };
  const wanted = files.filter((f) => isWanted(f.path));
  return wanted.length ? { files: wanted, name: wanted[0].path.includes('/') ? wanted[0].path.split('/')[0] : 'Your app' } : null;
}

function describe(choice) {
  if (choice.zip) return `ZIP file, ${size(choice.zip.size)}`;
  const own = choice.files.filter((f) => !isPrivate(f.path));
  return `${plural(own.length, 'file')}. Installed packages stay on your computer.`;
}

export function CodePicker({ choice, onChoose, onProblem }) {
  const folderInput = useRef(null);
  const zipInput = useRef(null);
  const [isOver, setOver] = useState(false);
  const [isReading, setReading] = useState(false);

  const take = (files, isFolder) => {
    const chosen = choiceOf(files, isFolder);
    if (chosen) onChoose(chosen);
    else onProblem('There are no files to check in there.');
  };
  const drop = async (e) => {
    e.preventDefault();
    setOver(false);
    setReading(true);
    try {
      const { files, isFolder } = await filesFromDrop(e.dataTransfer);
      take(files, isFolder);
    } catch (err) {
      onProblem(err.message);
    }
    setReading(false);
  };
  const pick = (isFolder) => (e) => {
    take([...e.target.files].map((file) => ({ path: file.webkitRelativePath || file.name, file })), isFolder);
    // Otherwise choosing the same folder again would do nothing.
    e.target.value = '';
  };
  const left = choice?.files?.filter((f) => isPrivate(f.path)).map((f) => f.path) ?? [];

  return (
    <div className={isOver ? 'drop over' : 'drop'} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
      <div role="status">
        {isReading && <strong>Reading the folder…</strong>}
        {!isReading && choice && <><strong>{choice.name}</strong><div className="soft">{describe(choice)}</div></>}
        {!isReading && !choice && (
          <>
            {/* Nobody can drop anything on a phone. */}
            <div className="with-mouse"><strong>Drop your project here</strong><div className="soft">or choose it on your computer</div></div>
            <strong className="with-finger">Choose your project</strong>
          </>
        )}
        {!isReading && left.length > 0 && <div className="soft small">Left out, because they often hold passwords: {left.slice(0, 3).join(', ')}{left.length > 3 ? ` and ${left.length - 3} more` : ''}</div>}
      </div>
      <div className="row middle">
        {CAN_PICK_FOLDERS && <button type="button" className="button plain" onClick={() => folderInput.current.click()}>{choice ? 'Choose another folder' : 'Choose a folder'}</button>}
        <button type="button" className="button plain" onClick={() => zipInput.current.click()}>{choice ? 'Choose another ZIP' : 'Choose a ZIP'}</button>
      </div>
      <input ref={folderInput} type="file" webkitdirectory="" multiple hidden onChange={pick(true)} aria-label="Project folder" data-pick="folder" />
      <input ref={zipInput} type="file" accept=".zip,application/zip" hidden onChange={pick(false)} aria-label="ZIP file" data-pick="zip" />
    </div>
  );
}
