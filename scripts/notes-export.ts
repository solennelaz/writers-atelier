// Export one Apple Notes folder (default "Writing") for the Writer's Atelier.
//
//   deno run --allow-run --allow-read --allow-write --allow-env=HOME scripts/notes-export.ts export <outDir> [--all] [--folder=<name>]
//   deno run --allow-read --allow-write --allow-env=HOME scripts/notes-export.ts commit <outDir>
//
// `export` writes, for each note changed since the last commit:
//   <outDir>/docs/<id>.json   {fileId, name, modifiedTime, kind: "note", parts}
//   <outDir>/parts/<id>-<i>.json  {text}   (≤ 60k chars each, under the 256 KiB doc cap)
//   <outDir>/text/<id>.txt    plain text, for the pattern review
//   <outDir>/manifest.json    {changed: [{id, name, modifiedTime, parts}]}
// `commit` records those modification times so they aren't sent again.
// Nothing leaves the Mac from this script; the sync task uploads the files.
import { DRIVE_PART_CHARS } from '../src/lib/drive.ts';

const HOME = Deno.env.get('HOME') ?? '';
const STATE = `${HOME}/.config/atelier/notes-sync.json`;
const FOLDER = (Deno.args.find((a) => a.startsWith('--folder='))?.slice(9) || 'Writing').slice(0, 200);
const [cmd, outDir] = Deno.args.filter((a) => !a.startsWith('--'));
const flag = Deno.args.includes('--all') ? '--all' : undefined;

type SyncState = Record<string, string>; // note id -> modifiedTime last sent
const readState = async (): Promise<SyncState> => JSON.parse(await Deno.readTextFile(STATE).catch(() => '{}'));

if (cmd === 'commit') {
  const manifest = JSON.parse(await Deno.readTextFile(`${outDir}/manifest.json`));
  const state = await readState();
  for (const n of manifest.changed) state[n.id] = n.modifiedTime;
  await Deno.mkdir(`${HOME}/.config/atelier`, { recursive: true });
  await Deno.writeTextFile(STATE, JSON.stringify(state, null, 2) + '\n');
  console.log(`COMMITTED ${manifest.changed.length} note(s)`);
  Deno.exit(0);
}
if (cmd !== 'export' || !outDir) {
  console.error('usage: export <outDir> [--all] | commit <outDir>');
  Deno.exit(2);
}

// JXA keeps the JSON escaping correct for any text.
const jxa = `
const f = Application('Notes').folders.byName(${JSON.stringify(FOLDER)});
JSON.stringify(f.notes().map(n => ({ rawId: n.id(), name: n.name(), modifiedTime: n.modificationDate().toISOString(), text: n.plaintext() })));
`;
const res = await new Deno.Command('osascript', { args: ['-l', 'JavaScript', '-e', jxa], stdout: 'piped', stderr: 'piped' }).output();
if (!res.success) {
  console.log(`NOTES_ERROR ${new TextDecoder().decode(res.stderr).trim().slice(0, 200)}`);
  Deno.exit(1);
}
const notes: { rawId: string; name: string; modifiedTime: string; text: string }[] = JSON.parse(new TextDecoder().decode(res.stdout));

const state = flag === '--all' ? {} : await readState();
for (const d of ['docs', 'parts', 'text']) await Deno.mkdir(`${outDir}/${d}`, { recursive: true });
const changed: { id: string; name: string; modifiedTime: string; parts: number }[] = [];
for (const n of notes) {
  // x-coredata://…/ICNote/p123 → note-p123 (artifact ids allow letters, digits, _ - . ~ : @ +)
  const id = 'note-' + (n.rawId.split('/').pop() ?? n.rawId).replace(/[^A-Za-z0-9_\-.~:@+]/g, '');
  if (state[id] === n.modifiedTime) continue;
  const parts: string[] = [];
  for (let i = 0; i < n.text.length; i += DRIVE_PART_CHARS) parts.push(n.text.slice(i, i + DRIVE_PART_CHARS));
  if (!parts.length) parts.push('');
  await Deno.writeTextFile(`${outDir}/docs/${id}.json`, JSON.stringify({ fileId: id, name: n.name, modifiedTime: n.modifiedTime, kind: 'note', parts: parts.length }));
  for (let i = 0; i < parts.length; i++) await Deno.writeTextFile(`${outDir}/parts/${id}-${i}.json`, JSON.stringify({ text: parts[i] }));
  await Deno.writeTextFile(`${outDir}/text/${id}.txt`, `# ${n.name}\n\n${n.text}`);
  changed.push({ id, name: n.name, modifiedTime: n.modifiedTime, parts: parts.length });
}
await Deno.writeTextFile(`${outDir}/manifest.json`, JSON.stringify({ folder: FOLDER, total: notes.length, changed }, null, 2));
console.log(`EXPORTED ${changed.length} changed note(s) of ${notes.length} in "${FOLDER}"`);
