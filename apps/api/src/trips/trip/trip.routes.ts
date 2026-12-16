import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../../db.js';
import { requireTripAccess, requireUserId, serverErrorBody, tripNotFoundMessage } from '../shared/trip-access.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import { createTrip, findTripRecord, listTripsForUser, toTripSummary } from './trip-data.js';
import { tripBodySchema, tripListSchema, tripResponseSchema } from './trip.schemas.js';

type TripRoutesOptions = {
  database: Database;
};

const emptyTitleMessage = 'Le titre du voyage est obligatoire.';

export const tripRoutes: FastifyPluginAsyncTypebox<TripRoutesOptions> = async (app, { database }) => {
  app.get('/', { schema: { response: { 200: tripListSchema, ...tripCommonResponses } } }, async (request, reply) => {
    try {
      const userId = await requireUserId(request, reply);
      if (userId === undefined) {
        return reply;
      }
      return reply.send({ trips: await listTripsForUser(database, userId) });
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
        if (body.title === '') {
          return reply.code(400).send({ error: emptyTitleMessage });
        }
        const trip = await createTrip(database, userId, body);
        return reply.code(201).send({ trip: toTripSummary(trip, 'OWNER') });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.get(
    '/:tripId',
    { schema: { params: tripIdParamsSchema, response: { 200: tripResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const trip = await findTripRecord(database, request.params.tripId);
        if (trip === null) {
          return reply.code(404).send({ error: tripNotFoundMessage });
        }
        return reply.send({ trip: toTripSummary(trip, access.role) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );
};
