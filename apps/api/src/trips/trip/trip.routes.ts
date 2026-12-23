import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../../db.js';
import { countUnreadMessages } from '../messages/messages-data.js';
import { requireOwner, requireTripAccess, requireUserId, serverErrorBody, tripNotFoundMessage } from '../shared/trip-access.js';
import {
  createTrip,
  deleteTripRecord,
  findTripRecord,
  listTripsForUser,
  toTripSummary,
  updateTripRecord,
} from './trip-data.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import { tripBodySchema, tripDetailResponseSchema, tripListQuerySchema, tripListSchema, tripResponseSchema } from './trip.schemas.js';

type TripRoutesOptions = {
  database: Database;
};

export const tripRoutes: FastifyPluginAsyncTypebox<TripRoutesOptions> = async (app, { database }) => {
  app.get('/', { schema: { querystring: tripListQuerySchema, response: { 200: tripListSchema, ...tripCommonResponses } } }, async (request, reply) => {
    try {
      const userId = await requireUserId(request, reply);
      if (userId === undefined) {
        return reply;
      }
      const { search = '', page = 1 } = request.query;
      return reply.send(await listTripsForUser(database, userId, search.trim(), page));
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.post(
    '/',
    { schema: { body: tripBodySchema, response: { 201: tripResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        const userId = await requireUserId(request, reply);
        if (userId === undefined) {
          return reply;
        }
        const body = { ...request.body, title: request.body.title.trim() };
        const trip = await createTrip(database, userId, body);
        return reply.code(201).send({ trip: toTripSummary(trip, 'OWNER') });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.get(
    '/:tripId',
    { schema: { params: tripIdParamsSchema, response: { 200: tripDetailResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId } = request.params;
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const [trip, unreadMessageCount] = await Promise.all([
          findTripRecord(database, tripId),
          countUnreadMessages(database, tripId, access.userId),
        ]);
        if (trip === null) {
          return reply.code(404).send({ error: tripNotFoundMessage });
        }
        return reply.send({ trip: toTripSummary(trip, access.role), unreadMessageCount });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId',
    {
      schema: {
        params: tripIdParamsSchema,
        body: tripBodySchema,
        response: { 200: tripResponseSchema, ...tripCommonResponses },
      },
    },
    async (request, reply) => {
      try {
        const access = await requireOwner(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const body = { ...request.body, title: request.body.title.trim() };
        const trip = await updateTripRecord(database, request.params.tripId, body);
        return reply.send({ trip: toTripSummary(trip, access.role) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId', { schema: { params: tripIdParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      const access = await requireOwner(database, request, reply);
      if (access === undefined) {
        return reply;
      }
      await deleteTripRecord(database, request.params.tripId);
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });
};
