// Generates widget/Atelier Streak.js, the Scriptable streak widget ("Glow" design), from scripts/streak-widget.src.js,
// and installs it in Scriptable's iCloud folder when that folder exists.
// Run: deno run --allow-read --allow-write --allow-env=HOME scripts/streak-widget.ts --atelier=<your Atelier link> [--no-install]
const ATELIER = (Deno.args.find((a) => a.startsWith('--atelier='))?.slice(10) ?? (() => { throw new Error('Pass --atelier=<the link of your Atelier artifact>'); })());
if (!/^https:\/\/claude\.ai\/(code\/)?artifact\/[A-Za-z0-9-]+$/.test(ATELIER)) throw new Error('The Atelier link must look like https://claude.ai/artifact/…');
const src = await Deno.readTextFile('scripts/streak-widget.src.js');

const script = src.replace('__ATELIER__', ATELIER);
if (/__[A-Z_]+__/.test(script)) throw new Error('Unfilled placeholder in the widget script');

await Deno.mkdir('widget', { recursive: true });
await Deno.writeTextFile('widget/Atelier Streak.js', script);
console.log('widget/Atelier Streak.js written');

const icloud = `${Deno.env.get('HOME')}/Library/Mobile Documents/iCloud~dk~simonbs~Scriptable/Documents`;
try {
  await Deno.stat(icloud);
  if (Deno.args.includes('--no-install')) throw new Error('skip');
  const header = '// Variables used by Scriptable.\n// These must be at the very top of the file. Do not edit.\n// icon-color: pink; icon-glyph: feather-alt;\n';
  await Deno.writeTextFile(`${icloud}/Atelier Streak.js`, header + script);
  console.log('Installed in Scriptable (iCloud): Atelier Streak.js');
} catch {
  console.log('Scriptable iCloud folder not installed (not found or --no-install); copy widget/Atelier Streak.js by hand.');
}
