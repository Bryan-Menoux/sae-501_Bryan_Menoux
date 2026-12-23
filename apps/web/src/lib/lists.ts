const searchMaxLength = 150;

export function readPage(url: URL): number {
  return Math.max(1, Math.trunc(Number(url.searchParams.get("page"))) || 1);
}

export function readSearch(url: URL): string {
  return url.searchParams.get("search")?.trim().slice(0, searchMaxLength) ?? "";
}

export function toListUrl(url: URL, changes: Record<string, string>): string {
  const params = new URLSearchParams(url.search);
  params.delete("page");
  Object.entries(changes).forEach(([name, value]) => (value === "" ? params.delete(name) : params.set(name, value)));
  return `?${params}`;
}

export const listAnchor = "liste";

export function toListAnchor(url: URL, changes: Record<string, string>): string {
  return `${toListUrl(url, changes)}#${listAnchor}`;
}
