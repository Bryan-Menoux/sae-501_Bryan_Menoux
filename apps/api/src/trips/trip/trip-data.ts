import type { TripRole } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import { toNullableDate, toNullableIsoString } from '../shared/trip-values.js';
import type { TripBody } from './trip.schemas.js';

export type TripRecord = {
  id: string;
  title: string;
  description: string | null;
  departureAt: Date | null;
  createdAt: Date;
};

export type TripSummary = {
  id: string;
  title: string;
  description: string | null;
  departureAt: string | null;
  createdAt: string;
  role: TripRole;
};

const tripFields = {
  id: true,
  title: true,
  description: true,
  departureAt: true,
  createdAt: true,
} as const;

export function toTripSummary(trip: TripRecord, role: TripRole): TripSummary {
  return {
    id: trip.id,
    title: trip.title,
    description: trip.description,
    departureAt: toNullableIsoString(trip.departureAt),
    createdAt: trip.createdAt.toISOString(),
    role,
  };
}

export async function listTripsForUser(database: Database, userId: string): Promise<TripSummary[]> {
  const memberships = await database.tripMembership.findMany({
    where: { userId, leftAt: null },
    select: { role: true, trip: { select: tripFields } },
    orderBy: { trip: { createdAt: 'desc' } },
  });
  return memberships.map((membership) => toTripSummary(membership.trip, membership.role));
}

export function findTripRecord(database: Database, tripId: string): Promise<TripRecord | null> {
  return database.trip.findUnique({ where: { id: tripId }, select: tripFields });
}

export function createTrip(database: Database, ownerId: string, body: TripBody): Promise<TripRecord> {
  return database.trip.create({
    data: {
      title: body.title,
      description: body.description ?? null,
      departureAt: toNullableDate(body.departureAt),
      ownerUserId: ownerId,
      memberships: { create: { userId: ownerId, role: 'OWNER' } },
    },
    select: tripFields,
  });
}
