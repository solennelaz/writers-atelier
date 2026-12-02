// Package dist/ as a Claude artifact page: the artifact tool supplies the
// <!doctype>/<head>/<body> skeleton, so we emit only the page content plus
// the asset files it references. Run after `deno task build`.
// `--friends` packages the friends edition (dist-friends → dist-artifact-friends).
const friends = Deno.args.includes('--friends');
const dist = new URL(friends ? '../dist-friends/' : '../dist/', import.meta.url);
const out = new URL(friends ? '../dist-artifact-friends/' : '../dist-artifact/', import.meta.url);
const html = await Deno.readTextFile(new URL('index.html', dist));

const pick = (re: RegExp) => [...html.matchAll(re)].map((m) => m[0]);
const themeScript = pick(/<script>[\s\S]*?<\/script>/g).join('\n');
const styles = pick(/<link rel="stylesheet"[^>]*>/g).join('\n');
const modules = pick(/<script type="module"[^>]*><\/script>/g).join('\n');
if (!styles || !modules) throw new Error('Unexpected dist/index.html shape — rebuild first.');

const page = `<title>${friends ? "The Writer's Atelier" : "The Writer's Atelier"}</title>
<meta name="description" content="${friends ? 'An English writing coach for writers working in a second language.' : 'A private English literary-writing studio.'}">
${themeScript}
${styles}
<div id="root"></div>
${modules}
`;

await Deno.remove(out, { recursive: true }).catch(() => {});
await Deno.mkdir(new URL('assets/', out), { recursive: true });
await Deno.writeTextFile(new URL('index.html', out), page);
const files: Record<string, string> = {};
for await (const f of Deno.readDir(new URL('assets/', dist))) {
  // Browsers only fetch the woff2 faces; skip the woff fallbacks.
  if (f.name.endsWith('.woff')) continue;
  await Deno.copyFile(new URL(`assets/${f.name}`, dist), new URL(`assets/${f.name}`, out));
  files[`assets/${f.name}`] = `${friends ? 'dist-artifact-friends' : 'dist-artifact'}/assets/${f.name}`;
}
await Deno.writeTextFile(new URL('files.json', out), JSON.stringify(files, null, 2));
console.log(`dist-artifact/index.html + ${Object.keys(files).length} assets`);
