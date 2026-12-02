// Offer a file to the user. Inside a Claude artifact, browser downloads from
// the sandboxed frame are routed through the `downloads` capability (the
// viewer confirms); elsewhere a plain object-URL link is used.

type Downloads = { save(f: { filename: string; data: Blob | string }): Promise<unknown> };

export async function saveFile(filename: string, text: string, mime: string): Promise<void> {
  const claude = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
  if (claude?.use) {
    const dl = (await claude.use('downloads').catch(() => null)) as Downloads | null;
    if (dl) {
      await dl.save({ filename, data: new Blob([text], { type: mime }) });
      return;
    }
  }
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
