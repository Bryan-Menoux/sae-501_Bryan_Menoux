import type { Prisma } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import { listSharedEquipmentCosts } from '../equipment/equipment-data.js';
import { allAreActiveMembers } from '../planning/planning-data.js';
import { decimalToNumber, nullableDecimalToNumber, sumAmounts, sumCosts } from '../shared/trip-values.js';
import { toColorValue } from '../trip/member-colors.js';
import { findItemStopId, stopSelect } from './budget-links.js';
import type { SharedItemBody } from './budget.schemas.js';

const sharedItemSelect = {
  id: true,
  title: true,
  estimatedEur: true,
  notes: true,
  isPerPerson: true,
  isForEveryone: true,
  activityId: true,
  legId: true,
  accommodationId: true,
  category: { select: { id: true, name: true } },
  shares: { select: { userId: true, paidEur: true } },
  ...stopSelect,
} as const;

const minimumParticipants = 2;

const personSelect = { userId: true, color: true, customColor: true, leftAt: true, user: { select: { displayName: true } } } as const;

type Person = Prisma.TripMembershipGetPayload<{ select: typeof personSelect }>;
type SharedItemRow = Prisma.SharedBudgetItemGetPayload<{ select: typeof sharedItemSelect }>;
type Share = { userId: string; plannedEur: number; paidEur: number | null };

function toShares(item: SharedItemRow, activeUserIds: string[]): Share[] {
  const payments = new Map(item.shares.map((share) => [share.userId, nullableDecimalToNumber(share.paidEur)]));
  const assigned = item.isForEveryone ? activeUserIds : activeUserIds.filter((userId) => payments.has(userId));
  const payers = item.shares.filter((share) => share.paidEur !== null).map((share) => share.userId);
  const participants = [...new Set([...assigned, ...payers])].sort();
  const amount = decimalToNumber(item.estimatedEur);
  const amounts = item.isPerPerson ? participants.map(() => amount) : splitAmount(amount, participants.length);
  return participants.map((userId, index) => ({ userId, plannedEur: amounts[index] ?? 0, paidEur: payments.get(userId) ?? null }));
}

function splitAmount(total: number, count: number): number[] {
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / count);
  return Array.from({ length: count }, (_, index) => (base + (index < cents % count ? 1 : 0)) / 100);
}

function toSharedItemView(item: SharedItemRow, people: Person[]) {
  const enteredEur = decimalToNumber(item.estimatedEur);
  const shares = toShares(item, toActiveUserIds(people));
  const costs = sumCosts(shares.length > 0 ? shares.map(hideRealPrice) : [{ plannedEur: enteredEur, paidEur: null }]);
  return {
    id: item.id,
    categoryId: item.category.id,
    categoryName: item.category.name,
    title: item.title,
    enteredEur,
    isPerPerson: item.isPerPerson,
    estimatedEur: costs.plannedEur,
    paidEur: costs.paidEur,
    remainingEur: costs.remainingEur,
    paidCount: shares.filter((share) => share.paidEur !== null).length,
    isForEveryone: item.isForEveryone,
    participantIds: shares.map((share) => share.userId),
    shares: toNamedShares(shares, people),
    notes: item.notes,
    stopId: findItemStopId(item),
    activityId: item.activityId,
    legId: item.legId,
    accommodationId: item.accommodationId,
  };
}

function hideRealPrice(share: Share): Share {
  return { ...share, paidEur: share.paidEur === null ? null : share.plannedEur };
}

function toNamedShares(shares: Share[], people: Person[]) {
  return people.flatMap((person) => {
    const share = shares.find((candidate) => candidate.userId === person.userId);
    return share === undefined ? [] : [{ displayName: person.user.displayName, color: toColorValue(person), amountEur: share.plannedEur, isPaid: share.paidEur !== null }];
  });
}

function toActiveUserIds(people: Person[]): string[] {
  return people.filter((person) => person.leftAt === null).map((person) => person.userId);
}

function listPeople(database: Database, tripId: string): Promise<Person[]> {
  return database.tripMembership.findMany({ where: { tripId }, select: personSelect, orderBy: { joinedAt: 'asc' } });
}

export async function findSharedBudgetId(database: Database, tripId: string): Promise<string | null> {
  const budget = await database.sharedBudget.findUnique({ where: { tripId }, select: { id: true } });
  return budget?.id ?? null;
}

export async function findSharedBudget(database: Database, tripId: string) {
  const [budget, people, equipment] = await Promise.all([
    database.sharedBudget.findUnique({
      where: { tripId },
      select: { id: true, items: { select: sharedItemSelect, orderBy: { title: 'asc' } } },
    }),
    listPeople(database, tripId),
    listSharedEquipmentCosts(database, tripId),
  ]);
  if (budget === null) {
    return null;
  }
  const items = budget.items.map((item) => toSharedItemView(item, people));
  const lines = [...items.map((item) => ({ ...item, totalEur: item.estimatedEur })), ...equipment];
  return {
    budget: {
      id: budget.id,
      totalEstimatedEur: sumAmounts(lines.map((line) => line.totalEur)),
      totalPaidEur: sumAmounts(lines.map((line) => line.paidEur)),
      totalRemainingEur: sumAmounts(lines.map((line) => line.remainingEur)),
    },
    items,
    equipment,
  };
}

export async function listPersonalShares(database: Database, tripId: string, userId: string) {
  const [items, people] = await Promise.all([
    database.sharedBudgetItem.findMany({ where: { sharedBudget: { tripId } }, select: sharedItemSelect, orderBy: { title: 'asc' } }),
    listPeople(database, tripId),
  ]);
  const activeUserIds = toActiveUserIds(people);
  return items.flatMap((item) => {
    const shares = toShares(item, activeUserIds);
    const own = shares.find((share) => share.userId === userId);
    return own === undefined
      ? []
      : [{ itemId: item.id, title: item.title, categoryId: item.category.id, stopId: findItemStopId(item), plannedEur: own.plannedEur, paidEur: own.paidEur, participantCount: shares.length }];
  });
}

export async function hasValidParticipants(database: Database, tripId: string, body: SharedItemBody): Promise<boolean> {
  const participantIds = toChosenIds(body);
  return body.isForEveryone !== false || (participantIds.length >= minimumParticipants && allAreActiveMembers(database, tripId, participantIds));
}

function toChosenIds(body: SharedItemBody): string[] {
  return body.isForEveryone === false ? (body.participantIds ?? []) : [];
}

function toSharedItemData(body: SharedItemBody) {
  return {
    categoryId: body.categoryId,
    title: body.title.trim(),
    estimatedEur: body.estimatedEur,
    isPerPerson: body.isPerPerson ?? false,
    isForEveryone: body.isForEveryone ?? true,
    notes: body.notes ?? null,
    stopId: body.stopId ?? null,
    activityId: body.activityId ?? null,
    legId: body.legId ?? null,
    accommodationId: body.accommodationId ?? null,
  };
}

export async function createSharedItem(database: Database, tripId: string, sharedBudgetId: string, body: SharedItemBody) {
  const item = await database.sharedBudgetItem.create({
    data: { sharedBudgetId, ...toSharedItemData(body), shares: { create: toChosenIds(body).map((userId) => ({ userId })) } },
    select: sharedItemSelect,
  });
  return toSharedItemView(item, await listPeople(database, tripId));
}

export async function updateSharedItem(database: Database, tripId: string, itemId: string, body: SharedItemBody) {
  if (!(await sharedItemExists(database, tripId, itemId))) {
    return null;
  }
  const userIds = toChosenIds(body);
  const item = await database.sharedBudgetItem.update({
    where: { id: itemId },
    data: {
      ...toSharedItemData(body),
      shares: {
        deleteMany: { paidEur: null, userId: { notIn: userIds } },
        createMany: { data: userIds.map((userId) => ({ userId })), skipDuplicates: true },
      },
    },
    select: sharedItemSelect,
  });
  return toSharedItemView(item, await listPeople(database, tripId));
}

async function sharedItemExists(database: Database, tripId: string, itemId: string): Promise<boolean> {
  return (await database.sharedBudgetItem.count({ where: { id: itemId, sharedBudget: { tripId } } })) === 1;
}

export async function deleteSharedItem(database: Database, tripId: string, itemId: string): Promise<boolean> {
  const { count } = await database.sharedBudgetItem.deleteMany({
    where: { id: itemId, sharedBudget: { tripId } },
  });
  return count > 0;
}

export async function saveSharePayment(
  database: Database,
  tripId: string,
  userId: string,
  itemId: string,
  paidEur: number | null,
): Promise<boolean> {
  const shares = await listPersonalShares(database, tripId, userId);
  if (!shares.some((share) => share.itemId === itemId)) {
    return false;
  }
  await database.sharedBudgetShare.upsert({
    where: { itemId_userId: { itemId, userId } },
    create: { itemId, userId, paidEur },
    update: { paidEur },
  });
  return true;
}
