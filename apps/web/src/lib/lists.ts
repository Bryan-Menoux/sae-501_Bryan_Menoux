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

export function paginate<T>(items: T[], requestedPage: number, perPage = 10) {
  const pageCount = Math.max(1, Math.ceil(items.length / perPage));
  const page = Math.min(requestedPage, pageCount);
  const start = (page - 1) * perPage;
  return { page, pageCount, start, shown: items.slice(start, start + perPage) };
}

export function matchesSearch(search: string, texts: (string | null | undefined)[]): boolean {
  const content = simplify(texts.filter(Boolean).join(" "));
  return simplify(search)
    .split(/\s+/)
    .every((word) => content.includes(word));
}

function simplify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("’", "'")
    .toLowerCase();
}
