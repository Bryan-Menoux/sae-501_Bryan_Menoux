import type { FastifyBaseLogger, FastifyReply } from 'fastify';
import { Prisma, type TripRole } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';

export const notLoggedInMessage = 'Vous devez être connecté.';
export const tripNotFoundMessage = 'Voyage introuvable.';
export const ownerOnlyMessage = 'Cette action est réservée au propriétaire du voyage.';
export const organizerOnlyMessage = 'Cette action est réservée au propriétaire et aux administrateurs.';
const unexpectedErrorMessage = 'Une erreur est survenue. Réessayez plus tard.';
const uniqueConstraintErrorCode = 'P2002';

export type TripAccess = {
  userId: string;
  role: TripRole;
};

type SessionRequest = {
  session: { userId?: string | undefined };
};

export type TripRequest = SessionRequest & {
  params: { tripId: string };
};

export async function requireUserId(request: SessionRequest, reply: FastifyReply): Promise<string | undefined> {
  const userId = request.session.userId;
  if (userId === undefined) {
    await reply.code(401).send({ error: notLoggedInMessage });
  }
  return userId;
}

export async function requireTripAccess(
  database: Database,
  request: TripRequest,
  reply: FastifyReply,
): Promise<TripAccess | undefined> {
  const userId = await requireUserId(request, reply);
  if (userId === undefined) {
    return undefined;
  }
  const role = await findTripRole(database, request.params.tripId, userId);
  if (role === null) {
    await reply.code(404).send({ error: tripNotFoundMessage });
    return undefined;
  }
  return { userId, role };
}

export async function requireOrganizer(
  database: Database,
  request: TripRequest,
  reply: FastifyReply,
): Promise<TripAccess | undefined> {
  const access = await requireTripAccess(database, request, reply);
  if (access === undefined) {
    return undefined;
  }
  if (!isOrganizer(access.role)) {
    await reply.code(403).send({ error: organizerOnlyMessage });
    return undefined;
  }
  return access;
}

export async function requireOwner(
  database: Database,
  request: TripRequest,
  reply: FastifyReply,
): Promise<TripAccess | undefined> {
  const access = await requireTripAccess(database, request, reply);
  if (access === undefined) {
    return undefined;
  }
  if (access.role !== 'OWNER') {
    await reply.code(403).send({ error: ownerOnlyMessage });
    return undefined;
  }
  return access;
}

export function isOrganizer(role: TripRole): boolean {
  return role !== 'MEMBER';
}

export function serverErrorBody(log: FastifyBaseLogger, error: unknown): { error: string } {
  log.error(error);
  return { error: unexpectedErrorMessage };
}

export function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === uniqueConstraintErrorCode;
}

function findTripRole(database: Database, tripId: string, userId: string): Promise<TripRole | null> {
  return database.tripMembership
    .findFirst({
      where: { tripId, userId, leftAt: null },
      select: { role: true },
    })
    .then((membership) => membership?.role ?? null);
}
