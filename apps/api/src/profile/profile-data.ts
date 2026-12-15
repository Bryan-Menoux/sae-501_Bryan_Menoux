import type { Database } from '../db.js';

export type ProfileView = {
  user: { id: string; displayName: string; email: string; createdAt: string };
  preferences: {
    options: { id: string; category: string; label: string }[];
    selectedIds: string[];
  };
};

export type ProfileUpdate = {
  displayName: string;
  preferenceIds: string[];
};

export async function findProfile(database: Database, userId: string): Promise<ProfileView | null> {
  const [user, options] = await Promise.all([
    database.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        displayName: true,
        email: true,
        createdAt: true,
        preferences: { select: { preferenceId: true } },
      },
    }),
    database.travelPreference.findMany({
      select: { id: true, category: true, label: true },
      orderBy: [{ category: 'asc' }, { label: 'asc' }],
    }),
  ]);
  if (user === null) {
    return null;
  }
  return {
    user: {
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    },
    preferences: {
      options,
      selectedIds: user.preferences.map((preference) => preference.preferenceId),
    },
  };
}

export function countKnownPreferences(database: Database, preferenceIds: string[]): Promise<number> {
  return database.travelPreference.count({ where: { id: { in: preferenceIds } } });
}

export async function saveProfile(database: Database, userId: string, update: ProfileUpdate): Promise<void> {
  await database.$transaction([
    database.user.update({
      where: { id: userId },
      data: { displayName: update.displayName },
    }),
    database.userPreference.deleteMany({ where: { userId } }),
    database.userPreference.createMany({
      data: update.preferenceIds.map((preferenceId) => ({ userId, preferenceId })),
    }),
  ]);
}
