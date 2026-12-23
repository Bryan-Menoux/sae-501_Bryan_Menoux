import type { Database } from '../../db.js';

export async function findPersonalBudgetId(database: Database, tripId: string, userId: string): Promise<string | null> {
  const budget = await database.personalBudget.findUnique({
    where: { tripId_userId: { tripId, userId } },
    select: { id: true },
  });
  return budget?.id ?? null;
}
