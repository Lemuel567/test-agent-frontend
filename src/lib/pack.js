// Packs a chosen folder into a ZIP inside the browser, so that nobody has to make one by hand.
import { Zip, ZipDeflate } from 'fflate';

// Folders with installed packages, build results and tool data. They are huge and hold nothing the person wrote.
const SKIP_FOLDER = /^(node_modules|bower_components|jspm_packages|\.git|\.svn|\.hg|\.venv|venv|__pycache__|\.next|\.nuxt|\.svelte-kit|\.cache|\.parcel-cache|\.turbo|\.gradle|\.idea|\.vs|\.dart_tool|Pods|DerivedData|\.terraform|\.pytest_cache|\.mypy_cache|\.tox)$/;
const PRIVATE = /^\.env(\.(?!example|sample|template|dist)[\w.-]+)?$/i;
const MEDIA = /\.(png|jpe?g|gif|webp|avif|bmp|tiff?|ico|heic|mp[34]|mov|avi|mkv|webm|wav|ogg|flac|m4a|pdf|psd|ai|sketch|fig|woff2?|ttf|otf|eot|zip|rar|7z|gz|tar|exe|dll|so|dylib|jar|apk|ipa)$/i;
const MOST_FILES = 60_000;
export const MOST_TEXT = 25_000_000;

export class PackError extends Error {}

export function isWanted(path) {
  const parts = path.split('/');
  return !parts.slice(0, -1).some((p) => SKIP_FOLDER.test(p)) && !/^(\.DS_Store|Thumbs\.db)$/.test(parts.at(-1));
}
export const isPrivate = (path) => PRIVATE.test(path.split('/').at(-1));

// Reads what was dropped on the page. Folders are walked here, so that skipped ones are never opened.
export async function filesFromDrop({ items, files }) {
  const entries = [...items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
  if (!entries.length) return { files: [...files].map((file) => ({ path: file.name, file })), isFolder: false };
  const out = [];
  const walk = async (entry, path) => {
    if (entry.isFile) {
      if (isWanted(path)) out.push({ path, file: await new Promise((resolve, reject) => entry.file(resolve, reject)) });
      if (out.length > MOST_FILES) throw new PackError('This folder holds too many files. Choose only the folder with your code.');
      return;
    }
    if (SKIP_FOLDER.test(entry.name)) return;
    const reader = entry.createReader();
    for (;;) {
      const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
      if (!batch.length) break;
      for (const child of batch) await walk(child, `${path}/${child.name}`);
    }
  };
  for (const entry of entries) await walk(entry, entry.name);
  return { files: out, isFolder: entries.some((e) => e.isDirectory) };
}

// files: [{ path, file }]. Returns { blob, name, left: [paths that were left out on purpose] }
export async function packFiles(files, onProgress = () => {}) {
  const wanted = files.filter((f) => isWanted(f.path));
  if (wanted.length > MOST_FILES) throw new PackError('This folder holds too many files. Choose only the folder with your code.');
  const left = wanted.filter((f) => isPrivate(f.path)).map((f) => f.path);
  const chosen = wanted.filter((f) => !isPrivate(f.path));
  if (!chosen.length) throw new PackError('There are no files to check in this folder.');

  const chunks = [];
  let failure = null;
  const zip = new Zip((err, chunk) => (err ? (failure = err) : chunks.push(chunk)));
  const empty = new Uint8Array(1_000_000);
  let pause = performance.now();
  for (const [i, { path, file }] of chosen.entries()) {
    const entry = new ZipDeflate(path, { level: 6 });
    entry.mtime = Math.max(file.lastModified || 0, Date.UTC(1981, 0));
    zip.add(entry);
    if (MEDIA.test(path) || file.size > MOST_TEXT) {
      // Only the size of pictures and other media matters for the report, so their content stays here.
      let rest = Math.min(file.size, 400_000_000);
      while (rest > empty.length) {
        entry.push(empty);
        rest -= empty.length;
      }
      entry.push(empty.subarray(0, rest), true);
    } else {
      entry.push(new Uint8Array(await file.arrayBuffer()), true);
    }
    if (failure) throw new PackError('The folder could not be packed. Put it in a ZIP file and choose that instead.');
    if (performance.now() - pause > 40) {
      onProgress((i + 1) / chosen.length);
      await new Promise((r) => setTimeout(r));
      pause = performance.now();
    }
  }
  zip.end();
  onProgress(1);
  return { blob: new Blob(chunks, { type: 'application/zip' }), name: chosen[0].path.split('/')[0], left };
}
