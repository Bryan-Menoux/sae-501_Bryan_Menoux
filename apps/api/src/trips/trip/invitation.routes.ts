import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../../db.js';
import { requireOrganizer, requireUserId, serverErrorBody } from '../shared/trip-access.js';
import {
  createInvitation,
  createInvitationSecret,
  findUsableInvitation,
  listActiveInvitations,
  revokeInvitation,
  findTripRecord,
  toTripSummary,
} from './trip-data.js';
import { findMembership, joinTrip } from './member-data.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import {
  acceptInvitationBodySchema,
  invitationCreatedSchema,
  invitationListSchema,
  invitationParamsSchema,
  invitationPreviewSchema,
  tripResponseSchema,
} from './trip.schemas.js';

type InvitationRoutesOptions = {
  database: Database;
};

const invitationAcceptRateLimit = { max: 20, timeWindow: '15 minutes' };
const invalidInvitationMessage = 'Invitation invalide ou expirée.';
const invitationNotFoundMessage = 'Invitation introuvable.';
const excludedMessage = 'Vous avez été retiré de ce voyage. Demandez à un organisateur de vous réautoriser.';

export const invitationRoutes: FastifyPluginAsyncTypebox<InvitationRoutesOptions> = async (app, { database }) => {
  app.get(
    '/:tripId/invitations',
    { schema: { params: tripIdParamsSchema, response: { 200: invitationListSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        const access = await requireOrganizer(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const invitations = await listActiveInvitations(database, request.params.tripId, new Date());
        return reply.send({
          invitations: invitations.map((invitation) => ({
            id: invitation.id,
            expiresAt: invitation.expiresAt.toISOString(),
            createdAt: invitation.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/:tripId/invitations',
    { schema: { params: tripIdParamsSchema, response: { 201: invitationCreatedSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        const access = await requireOrganizer(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const secret = createInvitationSecret(new Date());
        const invitation = await createInvitation(database, request.params.tripId, access.userId, secret);
        return reply.code(201).send({
          invitation: {
            id: invitation.id,
            token: secret.token,
            expiresAt: invitation.expiresAt.toISOString(),
          },
        });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete(
    '/:tripId/invitations/:invitationId',
    { schema: { params: invitationParamsSchema, response: tripCommonResponses } },
    async (request, reply) => {
      try {
        const access = await requireOrganizer(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        if (!(await revokeInvitation(database, request.params.tripId, request.params.invitationId))) {
          return reply.code(404).send({ error: invitationNotFoundMessage });
        }
        return reply.code(204).send(null);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/invitations/preview',
    {
      config: { rateLimit: invitationAcceptRateLimit },
      schema: { body: acceptInvitationBodySchema, response: { 200: invitationPreviewSchema, ...tripCommonResponses } },
    },
    async (request, reply) => {
      try {
        const userId = await requireUserId(request, reply);
        if (userId === undefined) {
          return reply;
        }
        const invitation = await findUsableInvitation(database, request.body.token, new Date());
        if (invitation === null) {
          return reply.code(404).send({ error: invalidInvitationMessage });
        }
        const membership = await findMembership(database, invitation.tripId, userId);
        if (membership !== null && membership.excludedAt !== null) {
          return reply.code(403).send({ error: excludedMessage });
        }
        const alreadyMember = membership !== null && membership.leftAt === null;
        return reply.send({ invitation: { tripId: invitation.tripId, title: invitation.trip.title, alreadyMember } });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/invitations/accept',
    {
      config: { rateLimit: invitationAcceptRateLimit },
      schema: { body: acceptInvitationBodySchema, response: { 200: tripResponseSchema, ...tripCommonResponses } },
    },
    async (request, reply) => {
      try {
        const userId = await requireUserId(request, reply);
        if (userId === undefined) {
          return reply;
        }
        const invitation = await findUsableInvitation(database, request.body.token, new Date());
        if (invitation === null) {
          return reply.code(404).send({ error: invalidInvitationMessage });
        }
        const membership = await findMembership(database, invitation.tripId, userId);
        if (membership !== null && membership.excludedAt !== null) {
          return reply.code(403).send({ error: excludedMessage });
        }
        const role = await joinTrip(database, invitation.tripId, userId);
        const trip = await findTripRecord(database, invitation.tripId);
        if (trip === null) {
          return reply.code(404).send({ error: invalidInvitationMessage });
        }
        return reply.send({ trip: toTripSummary(trip, role) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );
};
