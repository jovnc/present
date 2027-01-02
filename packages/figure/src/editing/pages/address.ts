const FILE = /^[^/?#]+\.html?$/i;
const SITE = /^(?:[\p{L}\p{N}-]+\.)+\p{L}{2,}(?::\d+)?(?=[/?#]|$)/u;

export function pageAddress(typed: string): string {
  const address = typed.trim();
  if (/^https?:\/\//i.test(address)) return address.replace(/^https?/i, "https");
  return SITE.test(address) && !FILE.test(address) ? `https://${address}` : address;
}

export function pageTitle(address: string): string {
  const { host, file } = partsOf(address);
  return host ?? file;
}

export function partsOf(address: string): { host: string | null; file: string } {
  const host = /^https:\/\/(?:www\.)?([^/?#]+)/i.exec(address)?.[1] ?? null;
  return { host, file: address.split("/").at(-1) ?? address };
}
