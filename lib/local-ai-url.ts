/** LM Studio is served only by this PC on its fixed loopback port. */
export function isLocalAiUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" && url.hostname === "127.0.0.1" && url.port === "1234"
      && !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash;
  } catch { return false; }
}

export function assertLocalAiUrl(value: string, label: string): void {
  if (!isLocalAiUrl(value)) throw new Error(`${label} must use http://127.0.0.1:1234.`);
}
