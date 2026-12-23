import type { Prisma } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import { listPersonalEquipmentCosts } from '../equipment/equipment-data.js';
import { decimalToNumber, nullableDecimalToNumber, sumCosts } from '../shared/trip-values.js';
import { findItemStopId, stopSelect } from './budget-links.js';
import type { PersonalItemBody } from './budget.schemas.js';
import { listPersonalShares } from './shared-budget-data.js';

const categorySelect = { id: true, name: true, parentId: true } as const;

const personalItemSelect = {
  id: true,
  title: true,
  plannedEur: true,
  actualEur: true,
  localCurrency: true,
  activityId: true,
  legId: true,
  accommodationId: true,
  personalEquipmentId: true,
  category: { select: { id: true, name: true } },
  ...stopSelect,
} as const;

type PersonalItemRow = Prisma.PersonalBudgetItemGetPayload<{ select: typeof personalItemSelect }>;

function toPersonalItemView(item: PersonalItemRow) {
  return {
    id: item.id,
    categoryId: item.category.id,
    categoryName: item.category.name,
    title: item.title,
    plannedEur: decimalToNumber(item.plannedEur),
    actualEur: nullableDecimalToNumber(item.actualEur),
    localCurrency: item.localCurrency,
    stopId: findItemStopId(item),
    activityId: item.activityId,
    legId: item.legId,
    accommodationId: item.accommodationId,
    personalEquipmentId: item.personalEquipmentId,
  };
}

export function listBudgetCategories(database: Database) {
  return database.budgetCategory.findMany({ select: categorySelect, orderBy: { name: 'asc' } }).then((categories) =>
    categories.map((category) => ({ id: category.id, name: category.name, parentId: category.parentId })),
  );
}

export async function categoryExists(database: Database, categoryId: string): Promise<boolean> {
  return (await database.budgetCategory.count({ where: { id: categoryId } })) === 1;
}

export async function findPersonalBudget(database: Database, tripId: string, userId: string) {
  const budget = await database.personalBudget.findUnique({
    where: { tripId_userId: { tripId, userId } },
    select: {
      id: true,
      showLocalCurrency: true,
      items: {
        select: { ...personalItemSelect, personalEquipment: { select: { status: true } } },
        orderBy: { title: 'asc' },
      },
    },
  });
  if (budget === null) {
    return null;
  }
  const [equipment, shares] = await Promise.all([
    listPersonalEquipmentCosts(database, tripId, userId),
    listPersonalShares(database, tripId, userId),
  ]);
  const totals = sumCosts([
    ...budget.items.map((item) => ({
      plannedEur: item.personalEquipment?.status === 'ALREADY_OWNED' ? 0 : decimalToNumber(item.plannedEur),
      paidEur: nullableDecimalToNumber(item.actualEur),
    })),
    ...equipment.map((line) => ({ plannedEur: line.plannedEur, paidEur: line.actualEur })),
    ...shares,
  ]);
  return {
    budget: {
      id: budget.id,
      showLocalCurrency: budget.showLocalCurrency,
      totalPlannedEur: totals.plannedEur,
      totalActualEur: totals.paidEur,
      totalRemainingEur: totals.remainingEur,
    },
    items: budget.items.map(toPersonalItemView),
    shares,
    equipment,
  };
}

export async function updatePersonalSettings(database: Database, tripId: string, userId: string, showLocalCurrency: boolean) {
  await database.personalBudget.updateMany({
    where: { tripId, userId },
    data: { showLocalCurrency },
  });
}

export async function findPersonalBudgetId(database: Database, tripId: string, userId: string): Promise<string | null> {
  const budget = await database.personalBudget.findUnique({
    where: { tripId_userId: { tripId, userId } },
    select: { id: true },
  });
  return budget?.id ?? null;
}

function toPersonalItemData(body: PersonalItemBody) {
  return {
    categoryId: body.categoryId,
    title: body.title.trim(),
    plannedEur: body.plannedEur,
    actualEur: body.actualEur ?? null,
    localCurrency: body.localCurrency ?? null,
    stopId: body.stopId ?? null,
    activityId: body.activityId ?? null,
    legId: body.legId ?? null,
    accommodationId: body.accommodationId ?? null,
    personalEquipmentId: body.personalEquipmentId ?? null,
  };
}

export async function createPersonalItem(database: Database, budgetId: string, body: PersonalItemBody) {
  const item = await database.personalBudgetItem.create({
    data: { budgetId, ...toPersonalItemData(body) },
    select: personalItemSelect,
  });
  return toPersonalItemView(item);
}

export async function updatePersonalItem(database: Database, tripId: string, userId: string, itemId: string, body: PersonalItemBody) {
  const { count } = await database.personalBudgetItem.updateMany({
    where: { id: itemId, budget: { tripId, userId } },
    data: toPersonalItemData(body),
  });
  if (count === 0) {
    return null;
  }
  const item = await database.personalBudgetItem.findFirst({
    where: { id: itemId, budget: { tripId, userId } },
    select: personalItemSelect,
  });
  return item === null ? null : toPersonalItemView(item);
}

export async function deletePersonalItem(database: Database, tripId: string, userId: string, itemId: string): Promise<boolean> {
  const { count } = await database.personalBudgetItem.deleteMany({
    where: { id: itemId, budget: { tripId, userId } },
  });
  return count > 0;
}

export async function savePersonalPayment(
  database: Database,
  tripId: string,
  userId: string,
  itemId: string,
  paidEur: number | null,
): Promise<boolean> {
  const { count } = await database.personalBudgetItem.updateMany({
    where: { id: itemId, budget: { tripId, userId } },
    data: { actualEur: paidEur },
  });
  return count > 0;
}
