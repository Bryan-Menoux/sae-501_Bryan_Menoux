import type { Database } from '../../db.js';

type MemberColor = { color: number; customColor: string | null };
type ColorChange = 'saved' | 'taken' | 'tooLight';

const presetColorCount = 9;
const minimumContrast = 3;
const pageBackground = '#f9f8f3';

export function toColorValue({ color, customColor }: MemberColor): string {
  return customColor ?? String(color);
}

export async function chooseColor(database: Database, tripId: string, userId: string): Promise<MemberColor> {
  const [previous, taken] = await Promise.all([
    database.tripMembership.findUnique({ where: { tripId_userId: { tripId, userId } }, select: { color: true, customColor: true } }),
    listOtherColors(database, tripId, userId),
  ]);
  if (previous !== null && !taken.includes(toColorValue(previous))) {
    return previous;
  }
  const uses = Array.from({ length: presetColorCount }, (_, index) => taken.filter((value) => value === String(index + 1)).length);
  return { color: uses.indexOf(Math.min(...uses)) + 1, customColor: null };
}

export async function changeColor(database: Database, tripId: string, userId: string, value: string): Promise<ColorChange> {
  const isCustom = value.startsWith('#');
  if (isCustom && contrastWithPage(value) < minimumContrast) {
    return 'tooLight';
  }
  if ((await listOtherColors(database, tripId, userId)).includes(value)) {
    return 'taken';
  }
  await database.tripMembership.update({
    where: { tripId_userId: { tripId, userId } },
    data: isCustom ? { customColor: value } : { color: Number(value), customColor: null },
  });
  return 'saved';
}

async function listOtherColors(database: Database, tripId: string, userId: string): Promise<string[]> {
  const others = await database.tripMembership.findMany({
    where: { tripId, leftAt: null, userId: { not: userId } },
    select: { color: true, customColor: true },
  });
  return others.map(toColorValue);
}

function contrastWithPage(hex: string): number {
  return (luminance(pageBackground) + 0.05) / (luminance(hex) + 0.05);
}

function luminance(hex: string): number {
  return 0.2126 * linearChannel(hex, 1) + 0.7152 * linearChannel(hex, 3) + 0.0722 * linearChannel(hex, 5);
}

function linearChannel(hex: string, start: number): number {
  const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}
