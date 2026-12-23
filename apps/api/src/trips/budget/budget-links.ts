import type { Database } from '../../db.js';

export const stopSelect = {
  stopId: true,
  activity: { select: { stopId: true } },
  accommodation: { select: { stopId: true } },
  leg: { select: { toStopId: true } },
} as const;

type StopLinks = {
  stopId: string | null;
  activity: { stopId: string } | null;
  accommodation: { stopId: string } | null;
  leg: { toStopId: string } | null;
};

export function findItemStopId(item: StopLinks): string | null {
  return item.stopId ?? item.activity?.stopId ?? item.accommodation?.stopId ?? item.leg?.toStopId ?? null;
}

export type BudgetLinks = {
  stopId?: string | null | undefined;
  activityId?: string | null | undefined;
  legId?: string | null | undefined;
  accommodationId?: string | null | undefined;
  personalEquipmentId?: string | null | undefined;
};

export async function linksBelongToTrip(
  database: Database,
  tripId: string,
  userId: string,
  links: BudgetLinks,
): Promise<boolean> {
  const checks = await Promise.all([
    linkExists(links.stopId, (id) => database.tripStop.count({ where: { id, tripId } })),
    linkExists(links.activityId, (id) => database.activity.count({ where: { id, stop: { tripId } } })),
    linkExists(links.legId, (id) => database.tripSegment.count({ where: { id, tripId } })),
    linkExists(links.accommodationId, (id) => database.accommodation.count({ where: { id, stop: { tripId } } })),
    linkExists(links.personalEquipmentId, (id) =>
      database.personalEquipmentItem.count({ where: { id, budget: { tripId, userId } } }),
    ),
  ]);
  return checks.every(Boolean);
}

async function linkExists(id: string | null | undefined, countMatches: (id: string) => Promise<number>): Promise<boolean> {
  if (id === null || id === undefined) {
    return true;
  }
  return (await countMatches(id)) === 1;
}

const personalLinkKeys = ['activityId', 'legId', 'accommodationId', 'personalEquipmentId'] as const;

export function countLinks(links: BudgetLinks): number {
  return personalLinkKeys.filter((key) => links[key] !== null && links[key] !== undefined).length;
}
