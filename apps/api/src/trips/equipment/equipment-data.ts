import type { Prisma } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import { nullableDecimalToNumber, splitAmount, sumAmounts } from '../shared/trip-values.js';
import type { ChoiceBody, PersonalEquipmentBody, SuggestionBody } from './equipment.schemas.js';

const suggestionSelect = {
  id: true,
  name: true,
  description: true,
  recommendedSolution: true,
  location: true,
  priceEur: true,
  isForGroup: true,
  stops: { select: { stopId: true } },
  createdAt: true,
  updatedAt: true,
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
  createdAt: true,
  updatedAt: true,
} as const;

type SuggestionRow = Prisma.EquipmentSuggestionGetPayload<{ select: typeof suggestionSelect }>;
type SuggestionKey = { id: string; name: string; isForGroup: boolean };
type ItemRow = Prisma.PersonalEquipmentItemGetPayload<{ select: typeof itemSelect }>;

export type PersonalEquipmentCost = {
  suggestionId: string | null;
  name: string;
  status: ItemRow['status'] | null;
  plannedEur: number;
  actualEur: number | null;
  isForGroup: boolean;
  removed: boolean;
};

function toSuggestionView(suggestion: SuggestionRow) {
  return {
    id: suggestion.id,
    name: suggestion.name,
    description: suggestion.description,
    recommendedSolution: suggestion.recommendedSolution,
    location: suggestion.location,
    priceEur: nullableDecimalToNumber(suggestion.priceEur),
    isForGroup: suggestion.isForGroup,
    stopIds: suggestion.stops.map((link) => link.stopId),
    ...toDates(suggestion),
  };
}

function toItemView(item: ItemRow) {
  return { id: item.id, name: item.name, status: item.status, notes: item.notes, removed: item.suggestionRemoved, ...toDates(item) };
}

function toDates({ createdAt, updatedAt }: { createdAt: Date; updatedAt: Date }) {
  return { createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() };
}

function toSuggestionData(body: SuggestionBody) {
  return {
    name: body.name.trim(),
    description: body.description?.trim() || null,
    recommendedSolution: body.recommendedSolution?.trim() || null,
    location: body.location?.trim() || null,
    priceEur: body.priceEur ?? null,
    isForGroup: body.isForGroup ?? false,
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

export function findSuggestion(database: Database, tripId: string, suggestionId: string): Promise<SuggestionKey | null> {
  return database.equipmentSuggestion.findFirst({
    where: { id: suggestionId, tripId },
    select: { id: true, name: true, isForGroup: true },
  });
}

export async function createSuggestion(database: Database, tripId: string, body: SuggestionBody) {
  const suggestion = await database.equipmentSuggestion.create({
    data: { tripId, ...toSuggestionData(body), stops: { create: body.stopIds.map((stopId) => ({ stopId })) } },
    select: suggestionSelect,
  });
  return toSuggestionView(suggestion);
}

export async function updateSuggestion(database: Database, current: SuggestionKey, body: SuggestionBody) {
  const data = toSuggestionData(body);
  const suggestion = await database.equipmentSuggestion.update({
    where: { id: current.id },
    data: {
      ...data,
      updatedAt: new Date(),
      stops: { deleteMany: {}, create: body.stopIds.map((stopId) => ({ stopId })) },
      personalItems:
        data.isForGroup === current.isForGroup ? { updateMany: { where: {}, data: { name: data.name } } } : { deleteMany: {} },
    },
    select: suggestionSelect,
  });
  return toSuggestionView(suggestion);
}

export async function deleteSuggestion(database: Database, tripId: string, suggestionId: string): Promise<boolean> {
  const suggestion = await database.equipmentSuggestion.findFirst({
    where: { id: suggestionId, tripId },
    select: { priceEur: true },
  });
  if (suggestion === null) {
    return false;
  }
  await database.$transaction([
    database.personalEquipmentItem.updateMany({
      where: { suggestionId },
      data: { suggestionRemoved: true, keptPriceEur: suggestion.priceEur },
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

function isActiveMember(tripId: string) {
  return { memberships: { some: { tripId, leftAt: null } } };
}

function listGroupChoices(database: Database, tripId: string) {
  return database.personalEquipmentItem.findMany({
    where: { suggestion: { tripId, isForGroup: true }, budget: { user: isActiveMember(tripId) } },
    select: { ...itemSelect, budget: { select: { user: { select: { id: true, displayName: true } } } } },
    orderBy: { id: 'asc' },
  });
}

export async function findPersonalEquipment(database: Database, tripId: string, userId: string) {
  const [suggestions, items, groupChoices] = await Promise.all([
    listSuggestions(database, tripId),
    listItems(database, tripId, userId),
    listGroupChoices(database, tripId),
  ]);
  return {
    suggested: suggestions.map((suggestion) => {
      const groupChoice = groupChoices.find((item) => item.suggestionId === suggestion.id);
      const choice = suggestion.isForGroup ? groupChoice : items.find((item) => item.suggestionId === suggestion.id);
      return {
        ...suggestion,
        status: choice?.status ?? null,
        notes: choice?.notes ?? null,
        actualEur: nullableDecimalToNumber(choice?.actualEur ?? null),
        holderId: groupChoice?.budget.user.id ?? null,
        holderName: groupChoice?.budget.user.displayName ?? null,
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
  const [{ suggested }, items, members] = await Promise.all([
    findPersonalEquipment(database, tripId, userId),
    listItems(database, tripId, userId),
    database.tripMembership.findMany({ where: { tripId, leftAt: null }, select: { userId: true }, orderBy: { userId: 'asc' } }),
  ]);
  const rank = members.findIndex((member) => member.userId === userId);
  const toOwnShare = (amount: number) => splitAmount(amount, members.length)[rank] ?? 0;
  const removed = items.filter((item) => item.suggestionRemoved);
  const current = suggested.map(({ id, name, status, priceEur, actualEur, isForGroup }) => {
    const plannedEur = toPlannedEur(status, priceEur);
    return {
      suggestionId: id,
      name,
      status,
      plannedEur: isForGroup ? toOwnShare(plannedEur) : plannedEur,
      actualEur: isForGroup && actualEur !== null ? toOwnShare(actualEur) : actualEur,
      isForGroup,
      removed: false,
    };
  });
  const kept = removed.map((item) => ({
    suggestionId: null,
    name: item.name,
    status: item.status,
    plannedEur: toPlannedEur(item.status, nullableDecimalToNumber(item.keptPriceEur)),
    actualEur: nullableDecimalToNumber(item.actualEur),
    isForGroup: false,
    removed: true,
  }));
  return [...current, ...kept];
}

function toPlannedEur(status: ItemRow['status'] | null, price: number | null): number {
  return status === 'ALREADY_OWNED' ? 0 : (price ?? 0);
}

export async function listSharedEquipmentCosts(database: Database, tripId: string) {
  const [memberCount, suggestions] = await Promise.all([
    database.tripMembership.count({ where: { tripId, leftAt: null } }),
    database.equipmentSuggestion.findMany({
      where: { tripId, priceEur: { not: null } },
      select: {
        id: true,
        name: true,
        priceEur: true,
        isForGroup: true,
        personalItems: { where: { budget: { user: isActiveMember(tripId) } }, select: { status: true, actualEur: true }, orderBy: { id: 'asc' } },
      },
      orderBy: { name: 'asc' },
    }),
  ]);
  return suggestions.map((suggestion) => {
    const priceEur = nullableDecimalToNumber(suggestion.priceEur) ?? 0;
    const choices = suggestion.isForGroup ? suggestion.personalItems.slice(0, 1) : suggestion.personalItems;
    const ownedCount = choices.filter((item) => item.status === 'ALREADY_OWNED').length;
    const neededCount = (suggestion.isForGroup ? 1 : memberCount) - ownedCount;
    const paidCount = choices.filter((item) => item.status !== 'ALREADY_OWNED' && item.actualEur !== null).length;
    const priceOf = (count: number) => sumAmounts(Array.from({ length: count }, () => priceEur));
    return {
      suggestionId: suggestion.id,
      name: suggestion.name,
      priceEur,
      isForGroup: suggestion.isForGroup,
      neededCount,
      totalEur: priceOf(neededCount),
      paidEur: priceOf(paidCount),
      remainingEur: priceOf(neededCount - paidCount),
      paidCount,
    };
  });
}

export async function saveChoice(
  database: Database,
  tripId: string,
  ownBudgetId: string,
  suggestion: SuggestionKey,
  body: ChoiceBody,
) {
  const data = { status: body.status, notes: body.notes?.trim() || null, actualEur: body.actualEur ?? null };
  const suggestionId = suggestion.id;
  const budgetId = (await findGroupBudgetId(database, tripId, suggestionId)) ?? ownBudgetId;
  await database.$transaction([
    database.personalEquipmentItem.deleteMany({
      where: { suggestionId, suggestion: { isForGroup: true }, budgetId: { not: budgetId } },
    }),
    database.personalEquipmentItem.upsert({
      where: { budgetId_suggestionId: { budgetId, suggestionId } },
      create: { budgetId, suggestionId, name: suggestion.name, ...data },
      update: data,
    }),
  ]);
}

async function findGroupBudgetId(database: Database, tripId: string, suggestionId: string): Promise<string | undefined> {
  const choice = await database.personalEquipmentItem.findFirst({
    where: { suggestionId, suggestion: { isForGroup: true }, budget: { user: isActiveMember(tripId) } },
    select: { budgetId: true },
    orderBy: { id: 'asc' },
  });
  return choice?.budgetId;
}

export async function deleteChoice(database: Database, tripId: string, userId: string, suggestion: SuggestionKey) {
  await database.personalEquipmentItem.deleteMany({
    where: { suggestionId: suggestion.id, ...(suggestion.isForGroup ? {} : { budget: { tripId, userId } }) },
  });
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
  const data = toItemData(body);
  const current = await database.personalEquipmentItem.findFirst({ where, select: { name: true, notes: true } });
  if (current === null) {
    return null;
  }
  const isRewritten = current.name !== data.name || current.notes !== data.notes;
  await database.personalEquipmentItem.updateMany({ where, data: { ...data, ...(isRewritten && { updatedAt: new Date() }) } });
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
