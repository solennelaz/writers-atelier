/** Only http(s) links may be rendered from stored or imported data: a `javascript:` or `data:` URL in an imported file must never become a clickable link. */
export function safeUrl(u: string | null | undefined): string | undefined {
  if (!u) return undefined;
  try {
    const url = new URL(u);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}
