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

export function paginate<T>(items: T[], requestedPage: number, perPage = 12) {
  const pageCount = Math.max(1, Math.ceil(items.length / perPage));
  const page = Math.min(requestedPage, pageCount);
  const start = (page - 1) * perPage;
  return { page, pageCount, start, shown: items.slice(start, start + perPage) };
}

type Sortable = { name: string; createdAt: string; updatedAt: string; stopRank: number; isSettled: boolean };

const byName = (first: Sortable, second: Sortable) => first.name.localeCompare(second.name, "fr", { numeric: true });
const comparisons = {
  recentes: (first: Sortable, second: Sortable) => second.createdAt.localeCompare(first.createdAt),
  anciennes: (first: Sortable, second: Sortable) => first.createdAt.localeCompare(second.createdAt),
  modifiees: (first: Sortable, second: Sortable) => second.updatedAt.localeCompare(first.updatedAt),
  nom: byName,
  etape: (first: Sortable, second: Sortable) => first.stopRank - second.stopRank,
  attente: (first: Sortable, second: Sortable) => Number(first.isSettled) - Number(second.isSettled),
};
export type Sort = keyof typeof comparisons;

export function readSort(url: URL): Sort {
  const requested = url.searchParams.get("tri") ?? "";
  return isSort(requested) ? requested : "recentes";
}

function isSort(value: string): value is Sort {
  return Object.hasOwn(comparisons, value);
}

export function sortItems<T>(items: T[], sort: Sort, toSortable: (item: T) => Sortable): T[] {
  return items
    .map((item) => ({ item, sortable: toSortable(item) }))
    .sort((first, second) => comparisons[sort](first.sortable, second.sortable) || byName(first.sortable, second.sortable))
    .map(({ item }) => item);
}

export function findStopRank(stops: { id: string }[], stopIds: string[]): number {
  const rank = stops.findIndex((stop) => stopIds.includes(stop.id));
  return rank === -1 ? stops.length : rank;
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
