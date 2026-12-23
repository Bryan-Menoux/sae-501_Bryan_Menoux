import { createHash, randomBytes } from 'node:crypto';
import type { Prisma, TripRole } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import { toNullableDate, toNullableIsoString } from '../shared/trip-values.js';
import type { TripBody } from './trip.schemas.js';

const invitationLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const invitationTokenBytes = 32;

export type TripRecord = {
  id: string;
  title: string;
  description: string | null;
  departureAt: Date | null;
  createdAt: Date;
  avatar: { updatedAt: Date } | null;
  banner: { updatedAt: Date } | null;
  stops: { name: string }[];
  _count: { memberships: number };
};

export type TripSummary = {
  id: string;
  title: string;
  description: string | null;
  departureAt: string | null;
  createdAt: string;
  role: TripRole;
  avatarPath: string | null;
  bannerPath: string | null;
  stopNames: string[];
  memberCount: number;
};

export type TripPage = { trips: TripSummary[]; page: number; pageCount: number; total: number };

const tripsPerPage = 12;

const tripFields = {
  id: true,
  title: true,
  description: true,
  departureAt: true,
  createdAt: true,
  avatar: { select: { updatedAt: true } },
  banner: { select: { updatedAt: true } },
  stops: { select: { name: true }, orderBy: { position: 'asc' } },
  _count: { select: { memberships: { where: { leftAt: null } } } },
} satisfies Prisma.TripSelect;

export function toTripSummary(trip: TripRecord, role: TripRole): TripSummary {
  return {
    id: trip.id,
    title: trip.title,
    description: trip.description,
    departureAt: toNullableIsoString(trip.departureAt),
    createdAt: trip.createdAt.toISOString(),
    role,
    avatarPath: toImagePath(trip.id, 'avatar', trip.avatar),
    bannerPath: toImagePath(trip.id, 'banner', trip.banner),
    stopNames: trip.stops.map((stop) => stop.name),
    memberCount: trip._count.memberships,
  };
}

export function toImagePath(tripId: string, name: string, image: { updatedAt: Date } | null): string | null {
  return image === null ? null : `/trips/${tripId}/${name}?v=${image.updatedAt.getTime()}`;
}

export async function listTripsForUser(database: Database, userId: string, search: string, requestedPage: number): Promise<TripPage> {
  const where: Prisma.TripMembershipWhereInput = { userId, leftAt: null, ...(search === '' ? {} : { trip: matchingTrip(search) }) };
  const total = await database.tripMembership.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / tripsPerPage));
  const page = Math.min(requestedPage, pageCount);
  const memberships = await database.tripMembership.findMany({
    where,
    select: { role: true, trip: { select: tripFields } },
    orderBy: [{ trip: { createdAt: 'desc' } }, { tripId: 'asc' }],
    skip: (page - 1) * tripsPerPage,
    take: tripsPerPage,
  });
  return { trips: memberships.map((membership) => toTripSummary(membership.trip, membership.role)), page, pageCount, total };
}

function matchingTrip(search: string): Prisma.TripWhereInput {
  const text = { contains: search.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' as const };
  return { OR: [{ title: text }, { stops: { some: { name: text } } }] };
}

export function findTripRecord(database: Database, tripId: string): Promise<TripRecord | null> {
  return database.trip.findUnique({ where: { id: tripId }, select: tripFields });
}

export function createTrip(database: Database, ownerId: string, body: TripBody): Promise<TripRecord> {
  return database.trip.create({
    data: {
      title: body.title,
      description: body.description?.trim() || null,
      departureAt: toNullableDate(body.departureAt),
      ownerUserId: ownerId,
      memberships: { create: { userId: ownerId, role: 'OWNER' } },
      personalBudgets: { create: { userId: ownerId } },
      sharedBudget: { create: {} },
    },
    select: tripFields,
  });
}

export function updateTripRecord(database: Database, tripId: string, body: TripBody): Promise<TripRecord> {
  return database.trip.update({
    where: { id: tripId },
    data: {
      title: body.title,
      description: body.description?.trim() || null,
      departureAt: toNullableDate(body.departureAt),
    },
    select: tripFields,
  });
}

export async function deleteTripRecord(database: Database, tripId: string): Promise<void> {
  await database.trip.delete({ where: { id: tripId } });
}

type InvitationSecret = {
  token: string;
  tokenHash: string;
  expiresAt: Date;
};

export function createInvitationSecret(now: Date): InvitationSecret {
  const token = randomBytes(invitationTokenBytes).toString('base64url');
  return {
    token,
    tokenHash: hashInvitationToken(token),
    expiresAt: new Date(now.getTime() + invitationLifetimeMs),
  };
}

function hashInvitationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function createInvitation(database: Database, tripId: string, createdById: string, secret: InvitationSecret) {
  return database.invitation.create({
    data: {
      tripId,
      createdById,
      tokenHash: secret.tokenHash,
      expiresAt: secret.expiresAt,
    },
    select: { id: true, expiresAt: true },
  });
}

export function listActiveInvitations(database: Database, tripId: string, now: Date) {
  return database.invitation.findMany({
    where: { tripId, revokedAt: null, expiresAt: { gt: now } },
    select: { id: true, expiresAt: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });
}

export async function revokeInvitation(database: Database, tripId: string, invitationId: string): Promise<boolean> {
  const { count } = await database.invitation.updateMany({
    where: { id: invitationId, tripId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return count > 0;
}

export function findUsableInvitation(database: Database, token: string, now: Date) {
  return database.invitation.findFirst({
    where: { tokenHash: hashInvitationToken(token), revokedAt: null, expiresAt: { gt: now } },
    select: { tripId: true, trip: { select: { title: true } } },
  });
}
