// Generates widget/Atelier Streak.js, the Scriptable streak widget ("A book being written"), from
// scripts/streak-widget.src.js plus the book drawing in widget/streak-designs.html (used for the animated
// page shown after "Light my widget"), and installs it in Scriptable's iCloud folder when that folder exists.
// Run: deno run --allow-read --allow-write --allow-env scripts/streak-widget.ts
const ATELIER = (Deno.args.find((a) => a.startsWith('--atelier='))?.slice(10) ?? (() => { throw new Error('Pass --atelier=<the link of your Atelier artifact>'); })());
if (!/^https:\/\/claude\.ai\/(code\/)?artifact\/[A-Za-z0-9-]+$/.test(ATELIER)) throw new Error('The Atelier link must look like https://claude.ai/artifact/…');
const gallery = await Deno.readTextFile('widget/streak-designs.html');
const src = await Deno.readTextFile('scripts/streak-widget.src.js');

const between = (from: string, to: string) => {
  const a = gallery.indexOf(from), b = gallery.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`Marker not found in streak-designs.html: ${a < 0 ? from : to}`);
  return gallery.slice(a, b);
};
const lineStarting = (start: string) => {
  const l = gallery.split('\n').find((x) => x.startsWith(start));
  if (!l) throw new Error(`Line not found in streak-designs.html: ${start}`);
  return l;
};

const css = between('/* animations', '.still *');
const js = [between('const OBJ = [', 'const obj ='), lineStarting('const sparkle ='), lineStarting('const T ='), between('function bookGrow() {', 'const V = [')].join('\n');

const script = src
  .replace('__ATELIER__', ATELIER)
  .replace('__BOOK_CSS__', JSON.stringify(css))
  .replace('__BOOK_JS__', JSON.stringify(js).replaceAll('</', '<\\/'));
if (/__[A-Z_]+__/.test(script)) throw new Error('Unfilled placeholder in the widget script');

await Deno.writeTextFile('widget/Atelier Streak.js', script);
console.log('widget/Atelier Streak.js written');

const icloud = `${Deno.env.get('HOME')}/Library/Mobile Documents/iCloud~dk~simonbs~Scriptable/Documents`;
try {
  await Deno.stat(icloud);
  if (Deno.args.includes("--no-install")) throw new Error("skip");
  const header = '// Variables used by Scriptable.\n// These must be at the very top of the file. Do not edit.\n// icon-color: deep-brown; icon-glyph: feather-alt;\n';
  await Deno.writeTextFile(`${icloud}/Atelier Streak.js`, header + script);
  console.log('Installed in Scriptable (iCloud): Atelier Streak.js');
} catch {
  console.log('Scriptable iCloud folder not found; copy widget/Atelier Streak.js into Scriptable by hand.');
}
