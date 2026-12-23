import { matchesSearch } from "./lists";
import type { Category, Stop } from "./trips";

export const shownLinesLimit = 10;
const wholeTrip = "Tout le voyage";

export type BudgetLine = { title: string; categoryId: string; stopId: string | null; totalEur: number; settledEur: number };
export type BudgetSort = "categorie" | "etape";
type LineGroup<Line> = { name: string; position?: number; lines: Line[] };

export class BudgetSorter {
  private readonly categoryNames: Map<string, string>;
  private readonly stopNames: Map<string, string>;

  constructor(
    private readonly categories: Category[],
    private readonly stops: Stop[],
  ) {
    const names = new Map(categories.map((category) => [category.id, category.name]));
    this.categoryNames = new Map(categories.map((category) => [category.id, (category.parentId && names.get(category.parentId)) || category.name]));
    this.stopNames = new Map(stops.map((stop) => [stop.id, stop.name]));
  }

  search<Line extends BudgetLine>(lines: Line[], search: string): Line[] {
    return lines.filter((line) => matchesSearch(search, [line.title, ...this.detailNames(line), this.stopName(line) ?? wholeTrip]));
  }

  group<Line extends BudgetLine>(lines: Line[], sort: BudgetSort): LineGroup<Line>[] {
    const groups: LineGroup<Line>[] = sort === "etape" ? this.groupByStop(lines) : this.groupByCategory(lines);
    return groups.filter((group) => group.lines.length > 0);
  }

  describe(line: BudgetLine, sort: BudgetSort): string | null {
    return sort === "etape" ? this.categoryName(line) : this.stopName(line);
  }

  private groupByStop<Line extends BudgetLine>(lines: Line[]): LineGroup<Line>[] {
    return [
      { name: wholeTrip, lines: lines.filter((line) => this.stopName(line) === null) },
      ...this.stops.map((stop, index) => ({ name: stop.name, position: index + 1, lines: lines.filter((line) => line.stopId === stop.id) })),
    ];
  }

  private groupByCategory<Line extends BudgetLine>(lines: Line[]): LineGroup<Line>[] {
    return this.categories
      .filter((category) => category.parentId === null)
      .map((category) => ({ name: category.name, lines: lines.filter((line) => this.categoryName(line) === category.name) }));
  }

  private detailNames(line: BudgetLine): (string | undefined)[] {
    return [this.categoryName(line), this.categories.find((category) => category.id === line.categoryId)?.name];
  }

  private categoryName(line: BudgetLine): string {
    return this.categoryNames.get(line.categoryId) ?? "";
  }

  private stopName(line: BudgetLine): string | null {
    return (line.stopId && this.stopNames.get(line.stopId)) || null;
  }
}

export function sumLines(lines: BudgetLine[], key: "totalEur" | "settledEur"): number {
  return Math.round(lines.reduce((total, line) => total + line[key], 0) * 100) / 100;
}
