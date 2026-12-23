import type { TripRole } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import { chooseColor, toColorValue } from './member-colors.js';

export function findMembership(database: Database, tripId: string, userId: string) {
  return database.tripMembership.findUnique({
    where: { tripId_userId: { tripId, userId } },
    select: { role: true, leftAt: true, excludedAt: true },
  });
}

export async function findActiveRole(database: Database, tripId: string, userId: string): Promise<TripRole | null> {
  const membership = await findMembership(database, tripId, userId);
  return membership === null || membership.leftAt !== null ? null : membership.role;
}

export async function listActiveMembers(database: Database, tripId: string) {
  const memberships = await database.tripMembership.findMany({
    where: { tripId, leftAt: null },
    select: { role: true, color: true, customColor: true, joinedAt: true, user: { select: { id: true, displayName: true, avatar: { select: { updatedAt: true } } } } },
    orderBy: { joinedAt: 'asc' },
  });
  return memberships.map((membership) => ({
    userId: membership.user.id,
    displayName: membership.user.displayName,
    hasAvatar: membership.user.avatar !== null,
    role: membership.role,
    color: toColorValue(membership),
    joinedAt: membership.joinedAt.toISOString(),
  }));
}

export async function listExcludedUsers(database: Database, tripId: string) {
  const memberships = await database.tripMembership.findMany({
    where: { tripId, excludedAt: { not: null } },
    select: { user: { select: { id: true, displayName: true } } },
    orderBy: { excludedAt: 'desc' },
  });
  return memberships.map((membership) => ({ userId: membership.user.id, displayName: membership.user.displayName }));
}

export async function joinTrip(database: Database, tripId: string, userId: string): Promise<TripRole> {
  const current = await findMembership(database, tripId, userId);
  if (current !== null && current.leftAt === null) {
    return current.role;
  }
  const color = await chooseColor(database, tripId, userId);
  await database.$transaction([
    database.tripMembership.upsert({
      where: { tripId_userId: { tripId, userId } },
      create: { tripId, userId, role: 'MEMBER', ...color },
      update: { leftAt: null, role: 'MEMBER', ...color },
    }),
    database.personalBudget.upsert({
      where: { tripId_userId: { tripId, userId } },
      create: { tripId, userId },
      update: {},
    }),
  ]);
  return 'MEMBER';
}

export async function leaveTrip(database: Database, tripId: string, userId: string): Promise<void> {
  await database.tripMembership.updateMany({
    where: { tripId, userId, leftAt: null },
    data: { leftAt: new Date(), role: 'MEMBER' },
  });
}

export async function excludeMember(database: Database, tripId: string, userId: string): Promise<void> {
  const now = new Date();
  await database.tripMembership.updateMany({
    where: { tripId, userId, leftAt: null },
    data: { leftAt: now, excludedAt: now, role: 'MEMBER' },
  });
}

export async function allowExcludedUser(database: Database, tripId: string, userId: string): Promise<boolean> {
  const { count } = await database.tripMembership.updateMany({
    where: { tripId, userId, excludedAt: { not: null } },
    data: { excludedAt: null },
  });
  return count > 0;
}

export async function changeRole(database: Database, tripId: string, userId: string, role: 'ADMIN' | 'MEMBER'): Promise<void> {
  await database.tripMembership.update({ where: { tripId_userId: { tripId, userId } }, data: { role } });
}

export async function transferOwnership(database: Database, tripId: string, ownerId: string, newOwnerId: string): Promise<void> {
  await database.$transaction([
    database.trip.update({ where: { id: tripId }, data: { ownerUserId: newOwnerId } }),
    database.tripMembership.update({ where: { tripId_userId: { tripId, userId: ownerId } }, data: { role: 'ADMIN' } }),
    database.tripMembership.update({ where: { tripId_userId: { tripId, userId: newOwnerId } }, data: { role: 'OWNER' } }),
  ]);
}
