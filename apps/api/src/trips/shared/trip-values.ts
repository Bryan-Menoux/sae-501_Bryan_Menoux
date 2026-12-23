import type { Prisma } from '../../../generated/prisma/client.js';

export function toNullableDate(value: string | null | undefined): Date | null {
  return value === null || value === undefined ? null : new Date(value);
}

export function toNullableIsoString(value: Date | null): string | null {
  return value === null ? null : value.toISOString();
}

export function decimalToNumber(value: Prisma.Decimal): number {
  return value.toNumber();
}

export function nullableDecimalToNumber(value: Prisma.Decimal | null): number | null {
  return value === null ? null : value.toNumber();
}

export function isChronological(start: string | null | undefined, end: string | null | undefined): boolean {
  return !start || !end || Date.parse(start) <= Date.parse(end);
}

type Cost = { plannedEur: number; paidEur: number | null };

export function sumCosts(costs: Cost[]) {
  return {
    plannedEur: sumAmounts(costs.map((cost) => cost.plannedEur)),
    paidEur: sumAmounts(costs.map((cost) => cost.paidEur ?? 0)),
    remainingEur: sumAmounts(costs.map((cost) => (cost.paidEur === null ? cost.plannedEur : 0))),
  };
}

export function sumAmounts(amounts: number[]): number {
  return amounts.reduce((total, amount) => total + Math.round(amount * 100), 0) / 100;
}

export function splitAmount(total: number, count: number): number[] {
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / count);
  return Array.from({ length: count }, (_, index) => (base + (index < cents % count ? 1 : 0)) / 100);
}
