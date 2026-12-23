import type { Database } from '../db.js';

export type ProfileView = {
  user: {
    id: string;
    displayName: string;
    email: string;
    createdAt: string;
    bio: string | null;
    homeCountry: string | null;
    hasAvatar: boolean;
    hasBanner: boolean;
  };
  preferences: {
    options: { id: string; category: string; label: string }[];
    selectedIds: string[];
  };
};

export type ProfileUpdate = {
  displayName: string;
  bio: string | null;
  homeCountry: string | null;
  preferenceIds: string[];
};

export type PublicProfileView = {
  user: {
    id: string;
    displayName: string;
    createdAt: string;
    bio: string | null;
    homeCountry: string | null;
    hasAvatar: boolean;
    hasBanner: boolean;
  };
  preferences: { id: string; category: string; label: string }[];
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
        bio: true,
        homeCountry: true,
        avatar: { select: { userId: true } },
        banner: { select: { userId: true } },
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
      bio: user.bio,
      homeCountry: user.homeCountry,
      hasAvatar: user.avatar !== null,
      hasBanner: user.banner !== null,
    },
    preferences: {
      options,
      selectedIds: user.preferences.map((preference) => preference.preferenceId),
    },
  };
}

export async function findPublicProfile(database: Database, userId: string): Promise<PublicProfileView | null> {
  const user = await database.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      displayName: true,
      createdAt: true,
      bio: true,
      homeCountry: true,
      avatar: { select: { userId: true } },
        banner: { select: { userId: true } },
      preferences: {
        select: { preference: { select: { id: true, category: true, label: true } } },
      },
    },
  });
  if (user === null) {
    return null;
  }
  const preferences = user.preferences
    .map((entry) => entry.preference)
    .sort((first, second) => first.category.localeCompare(second.category) || first.label.localeCompare(second.label));
  return {
    user: {
      id: user.id,
      displayName: user.displayName,
      createdAt: user.createdAt.toISOString(),
      bio: user.bio,
      homeCountry: user.homeCountry?.trim() ?? null,
      hasAvatar: user.avatar !== null,
      hasBanner: user.banner !== null,
    },
    preferences,
  };
}

export function countKnownPreferences(database: Database, preferenceIds: string[]): Promise<number> {
  return database.travelPreference.count({ where: { id: { in: preferenceIds } } });
}

export async function saveProfile(database: Database, userId: string, update: ProfileUpdate): Promise<void> {
  await database.$transaction([
    database.user.update({
      where: { id: userId },
      data: {
        displayName: update.displayName,
        bio: update.bio,
        homeCountry: update.homeCountry,
      },
    }),
    database.userPreference.deleteMany({ where: { userId } }),
    database.userPreference.createMany({
      data: update.preferenceIds.map((preferenceId) => ({ userId, preferenceId })),
    }),
  ]);
}
