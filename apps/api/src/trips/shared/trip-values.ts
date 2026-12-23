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
