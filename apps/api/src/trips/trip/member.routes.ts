import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../../db.js';
import { isOrganizer, requireOrganizer, requireOwner, requireTripAccess, serverErrorBody } from '../shared/trip-access.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import { changeColor } from './member-colors.js';
import {
  allowExcludedUser,
  changeRole,
  excludeMember,
  findActiveRole,
  leaveTrip,
  listActiveMembers,
  listExcludedUsers,
  transferOwnership,
} from './member-data.js';
import {
  excludedListSchema,
  memberColorBodySchema,
  memberListSchema,
  memberResponseSchema,
  memberRoleBodySchema,
  ownerBodySchema,
  tripMemberParamsSchema,
} from './trip.schemas.js';

type MemberRoutesOptions = {
  database: Database;
};

const memberNotFoundMessage = 'Membre introuvable.';
const ownerCannotLeaveMessage = 'Transférez la propriété avant de quitter le voyage.';
const ownerRoleLockedMessage = 'Le rôle du propriétaire ne change que par un transfert.';
const colorTakenMessage = 'Cette couleur est déjà prise par une autre personne du voyage.';
const colorTooLightMessage = 'Cette couleur est trop claire pour être bien visible. Choisissez-en une plus foncée.';
const cannotExcludeMessage = 'Vous ne pouvez pas retirer cette personne.';

export const memberRoutes: FastifyPluginAsyncTypebox<MemberRoutesOptions> = async (app, { database }) => {
  app.get(
    '/:tripId/members',
    { schema: { params: tripIdParamsSchema, response: { 200: memberListSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireTripAccess(database, request, reply)) === undefined) {
          return reply;
        }
        return reply.send({ members: await listActiveMembers(database, request.params.tripId) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.patch(
    '/:tripId/members/:userId',
    { schema: { params: tripMemberParamsSchema, body: memberRoleBodySchema, response: { 200: memberResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId, userId } = request.params;
      try {
        if ((await requireOwner(database, request, reply)) === undefined) {
          return reply;
        }
        const role = await findActiveRole(database, tripId, userId);
        if (role === null) {
          return reply.code(404).send({ error: memberNotFoundMessage });
        }
        if (role === 'OWNER') {
          return reply.code(409).send({ error: ownerRoleLockedMessage });
        }
        await changeRole(database, tripId, userId, request.body.role);
        return reply.send({ member: { userId, role: request.body.role } });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/members/:userId', { schema: { params: tripMemberParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    const { tripId, userId } = request.params;
    try {
      const access = await requireOrganizer(database, request, reply);
      if (access === undefined) {
        return reply;
      }
      const role = await findActiveRole(database, tripId, userId);
      if (role === null) {
        return reply.code(404).send({ error: memberNotFoundMessage });
      }
      const allowed = role !== 'OWNER' && userId !== access.userId && (access.role === 'OWNER' || !isOrganizer(role));
      if (!allowed) {
        return reply.code(403).send({ error: cannotExcludeMessage });
      }
      await excludeMember(database, tripId, userId);
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.delete('/:tripId/membership', { schema: { params: tripIdParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      const access = await requireTripAccess(database, request, reply);
      if (access === undefined) {
        return reply;
      }
      if (access.role === 'OWNER') {
        return reply.code(409).send({ error: ownerCannotLeaveMessage });
      }
      await leaveTrip(database, request.params.tripId, access.userId);
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.put(
    '/:tripId/membership/color',
    { schema: { params: tripIdParamsSchema, body: memberColorBodySchema, response: tripCommonResponses } },
    async (request, reply) => {
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const change = await changeColor(database, request.params.tripId, access.userId, request.body.color);
        if (change === 'tooLight') {
          return reply.code(400).send({ error: colorTooLightMessage });
        }
        if (change === 'taken') {
          return reply.code(409).send({ error: colorTakenMessage });
        }
        return reply.code(204).send(null);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/owner',
    { schema: { params: tripIdParamsSchema, body: ownerBodySchema, response: { 200: memberResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId } = request.params;
      const { userId } = request.body;
      try {
        const access = await requireOwner(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        if (userId === access.userId || (await findActiveRole(database, tripId, userId)) === null) {
          return reply.code(404).send({ error: memberNotFoundMessage });
        }
        await transferOwnership(database, tripId, access.userId, userId);
        return reply.send({ member: { userId, role: 'OWNER' as const } });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.get(
    '/:tripId/exclusions',
    { schema: { params: tripIdParamsSchema, response: { 200: excludedListSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        return reply.send({ users: await listExcludedUsers(database, request.params.tripId) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/exclusions/:userId', { schema: { params: tripMemberParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      if ((await requireOrganizer(database, request, reply)) === undefined) {
        return reply;
      }
      if (!(await allowExcludedUser(database, request.params.tripId, request.params.userId))) {
        return reply.code(404).send({ error: memberNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });
};
