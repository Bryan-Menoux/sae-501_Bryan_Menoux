import type { Prisma } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import { nullableDecimalToNumber, sumAmounts } from '../shared/trip-values.js';
import type { ChoiceBody, PersonalEquipmentBody, SuggestionBody } from './equipment.schemas.js';

const suggestionSelect = {
  id: true,
  name: true,
  description: true,
  recommendedSolution: true,
  location: true,
  pricePerPersonEur: true,
  stops: { select: { stopId: true } },
} as const;

const itemSelect = {
  id: true,
  name: true,
  status: true,
  notes: true,
  actualEur: true,
  suggestionId: true,
  suggestionRemoved: true,
  keptPriceEur: true,
} as const;

type SuggestionRow = Prisma.EquipmentSuggestionGetPayload<{ select: typeof suggestionSelect }>;
type ItemRow = Prisma.PersonalEquipmentItemGetPayload<{ select: typeof itemSelect }>;

export type PersonalEquipmentCost = {
  suggestionId: string | null;
  name: string;
  status: ItemRow['status'] | null;
  plannedEur: number;
  actualEur: number | null;
  removed: boolean;
};

function toSuggestionView(suggestion: SuggestionRow) {
  return {
    id: suggestion.id,
    name: suggestion.name,
    description: suggestion.description,
    recommendedSolution: suggestion.recommendedSolution,
    location: suggestion.location,
    pricePerPersonEur: nullableDecimalToNumber(suggestion.pricePerPersonEur),
    stopIds: suggestion.stops.map((link) => link.stopId),
  };
}

function toItemView(item: ItemRow) {
  return { id: item.id, name: item.name, status: item.status, notes: item.notes, removed: item.suggestionRemoved };
}

function toSuggestionData(body: SuggestionBody) {
  return {
    name: body.name.trim(),
    description: body.description?.trim() || null,
    recommendedSolution: body.recommendedSolution?.trim() || null,
    location: body.location?.trim() || null,
    pricePerPersonEur: body.pricePerPersonEur ?? null,
  };
}

export async function listSuggestions(database: Database, tripId: string) {
  const suggestions = await database.equipmentSuggestion.findMany({
    where: { tripId },
    select: suggestionSelect,
    orderBy: { name: 'asc' },
  });
  return suggestions.map(toSuggestionView);
}

export function findSuggestion(database: Database, tripId: string, suggestionId: string) {
  return database.equipmentSuggestion.findFirst({ where: { id: suggestionId, tripId }, select: { id: true, name: true } });
}

export async function createSuggestion(database: Database, tripId: string, body: SuggestionBody) {
  const suggestion = await database.equipmentSuggestion.create({
    data: { tripId, ...toSuggestionData(body), stops: { create: body.stopIds.map((stopId) => ({ stopId })) } },
    select: suggestionSelect,
  });
  return toSuggestionView(suggestion);
}

export async function updateSuggestion(database: Database, suggestionId: string, body: SuggestionBody) {
  const suggestion = await database.equipmentSuggestion.update({
    where: { id: suggestionId },
    data: {
      ...toSuggestionData(body),
      stops: { deleteMany: {}, create: body.stopIds.map((stopId) => ({ stopId })) },
      personalItems: { updateMany: { where: {}, data: { name: body.name.trim() } } },
    },
    select: suggestionSelect,
  });
  return toSuggestionView(suggestion);
}

export async function deleteSuggestion(database: Database, tripId: string, suggestionId: string): Promise<boolean> {
  const suggestion = await database.equipmentSuggestion.findFirst({
    where: { id: suggestionId, tripId },
    select: { pricePerPersonEur: true },
  });
  if (suggestion === null) {
    return false;
  }
  await database.$transaction([
    database.personalEquipmentItem.updateMany({
      where: { suggestionId },
      data: { suggestionRemoved: true, keptPriceEur: suggestion.pricePerPersonEur },
    }),
    database.equipmentSuggestion.delete({ where: { id: suggestionId } }),
  ]);
  return true;
}

function listItems(database: Database, tripId: string, userId: string) {
  return database.personalEquipmentItem.findMany({
    where: { budget: { tripId, userId } },
    select: itemSelect,
    orderBy: { name: 'asc' },
  });
}

export async function findPersonalEquipment(database: Database, tripId: string, userId: string) {
  const [suggestions, items] = await Promise.all([listSuggestions(database, tripId), listItems(database, tripId, userId)]);
  return {
    suggested: suggestions.map((suggestion) => {
      const choice = items.find((item) => item.suggestionId === suggestion.id);
      return {
        ...suggestion,
        status: choice?.status ?? null,
        notes: choice?.notes ?? null,
        actualEur: nullableDecimalToNumber(choice?.actualEur ?? null),
      };
    }),
    items: items.filter((item) => item.suggestionId === null).map(toItemView),
  };
}

export async function listPersonalEquipmentCosts(
  database: Database,
  tripId: string,
  userId: string,
): Promise<PersonalEquipmentCost[]> {
  const { suggested } = await findPersonalEquipment(database, tripId, userId);
  const removed = (await listItems(database, tripId, userId)).filter((item) => item.suggestionRemoved);
  const current = suggested.map((suggestion) => ({
    suggestionId: suggestion.id,
    name: suggestion.name,
    status: suggestion.status,
    plannedEur: toPlannedEur(suggestion.status, suggestion.pricePerPersonEur),
    actualEur: suggestion.actualEur,
    removed: false,
  }));
  const kept = removed.map((item) => ({
    suggestionId: null,
    name: item.name,
    status: item.status,
    plannedEur: toPlannedEur(item.status, nullableDecimalToNumber(item.keptPriceEur)),
    actualEur: nullableDecimalToNumber(item.actualEur),
    removed: true,
  }));
  return [...current, ...kept];
}

function toPlannedEur(status: ItemRow['status'] | null, price: number | null): number {
  return status === 'ALREADY_OWNED' ? 0 : (price ?? 0);
}

export async function listSharedEquipmentCosts(database: Database, tripId: string) {
  const activeMember = { memberships: { some: { tripId, leftAt: null } } };
  const [memberCount, suggestions] = await Promise.all([
    database.tripMembership.count({ where: { tripId, leftAt: null } }),
    database.equipmentSuggestion.findMany({
      where: { tripId, pricePerPersonEur: { not: null } },
      select: {
        id: true,
        name: true,
        pricePerPersonEur: true,
        personalItems: { where: { budget: { user: activeMember } }, select: { status: true, actualEur: true } },
      },
      orderBy: { name: 'asc' },
    }),
  ]);
  return suggestions.map((suggestion) => {
    const pricePerPersonEur = nullableDecimalToNumber(suggestion.pricePerPersonEur) ?? 0;
    const choices = suggestion.personalItems.filter((item) => item.status !== 'ALREADY_OWNED');
    const neededCount = memberCount - (suggestion.personalItems.length - choices.length);
    const paidCount = choices.filter((item) => item.actualEur !== null).length;
    const priceForMembers = (count: number) => sumAmounts(Array.from({ length: count }, () => pricePerPersonEur));
    return {
      suggestionId: suggestion.id,
      name: suggestion.name,
      pricePerPersonEur,
      neededCount,
      totalEur: priceForMembers(neededCount),
      paidEur: priceForMembers(paidCount),
      remainingEur: priceForMembers(neededCount - paidCount),
      paidCount,
    };
  });
}

export async function saveChoice(
  database: Database,
  budgetId: string,
  suggestion: { id: string; name: string },
  body: ChoiceBody,
) {
  const data = { status: body.status, notes: body.notes?.trim() || null, actualEur: body.actualEur ?? null };
  await database.personalEquipmentItem.upsert({
    where: { budgetId_suggestionId: { budgetId, suggestionId: suggestion.id } },
    create: { budgetId, suggestionId: suggestion.id, name: suggestion.name, ...data },
    update: data,
  });
}

export async function deleteChoice(database: Database, tripId: string, userId: string, suggestionId: string) {
  await database.personalEquipmentItem.deleteMany({ where: { suggestionId, budget: { tripId, userId } } });
}

function toItemData(body: PersonalEquipmentBody) {
  return { name: body.name.trim(), status: body.status, notes: body.notes?.trim() || null };
}

export async function createPersonalEquipment(database: Database, budgetId: string, body: PersonalEquipmentBody) {
  const item = await database.personalEquipmentItem.create({ data: { budgetId, ...toItemData(body) }, select: itemSelect });
  return toItemView(item);
}

export async function updatePersonalEquipment(
  database: Database,
  tripId: string,
  userId: string,
  equipmentId: string,
  body: PersonalEquipmentBody,
) {
  const where = { id: equipmentId, suggestionId: null, budget: { tripId, userId } };
  const { count } = await database.personalEquipmentItem.updateMany({ where, data: toItemData(body) });
  if (count === 0) {
    return null;
  }
  const item = await database.personalEquipmentItem.findFirst({ where, select: itemSelect });
  return item === null ? null : toItemView(item);
}

export async function deletePersonalEquipment(
  database: Database,
  tripId: string,
  userId: string,
  equipmentId: string,
): Promise<boolean> {
  const { count } = await database.personalEquipmentItem.deleteMany({
    where: { id: equipmentId, suggestionId: null, budget: { tripId, userId } },
  });
  return count > 0;
}
