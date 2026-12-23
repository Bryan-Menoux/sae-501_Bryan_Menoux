import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../../db.js';
import { isUniqueConstraintError, requireOrganizer, requireTripAccess, serverErrorBody } from '../shared/trip-access.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import { isChronological } from '../shared/trip-values.js';
import {
  accommodationBodySchema,
  accommodationParamsSchema,
  accommodationResponseSchema,
  activityBodySchema,
  activityParamsSchema,
  activityResponseSchema,
  itinerarySchema,
  segmentBodySchema,
  segmentParamsSchema,
  segmentResponseSchema,
  stopBodySchema,
  stopOrderBodySchema,
  stopParamsSchema,
  stopResponseSchema,
  transportBodySchema,
  transportParamsSchema,
  transportResponseSchema,
} from './itinerary.schemas.js';
import {
  areConsecutive,
  countTripStops,
  createAccommodation,
  createActivity,
  createSegment,
  createStop,
  createTransport,
  deleteAccommodation,
  deleteActivity,
  deleteSegment,
  deleteStop,
  deleteTransport,
  findBrokenSegmentIds,
  findItinerary,
  listStopIds,
  reorderStops,
  updateAccommodation,
  updateActivity,
  updateStop,
  updateTransport,
} from './itinerary-data.js';

type ItineraryRoutesOptions = {
  database: Database;
};

const stopNotFoundMessage = 'Étape introuvable.';
const segmentNotFoundMessage = 'Trajet introuvable.';
const transportNotFoundMessage = 'Moyen de transport introuvable.';
const activityNotFoundMessage = 'Activité introuvable.';
const accommodationNotFoundMessage = 'Hébergement introuvable.';
const sameStopMessage = 'Un trajet doit relier deux étapes différentes.';
const duplicateSegmentMessage = 'Ce trajet existe déjà.';
const notConsecutiveMessage = 'Un trajet relie deux étapes qui se suivent.';
const datesOrderMessage = 'La date de fin ne peut pas précéder la date de début.';
const incompleteOrderMessage = 'La liste doit contenir chaque étape du voyage une seule fois.';
const segmentRemovalMessage = 'Ce nouvel ordre supprime des trajets. Confirmez pour continuer.';

export const itineraryRoutes: FastifyPluginAsyncTypebox<ItineraryRoutesOptions> = async (app, { database }) => {
  app.get(
    '/:tripId/itinerary',
    { schema: { params: tripIdParamsSchema, response: { 200: itinerarySchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireTripAccess(database, request, reply)) === undefined) {
          return reply;
        }
        return reply.send(await findItinerary(database, request.params.tripId));
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/:tripId/stops',
    { schema: { params: tripIdParamsSchema, body: stopBodySchema, response: { 201: stopResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        if (!isChronological(request.body.arrivalAt, request.body.departureAt)) {
          return reply.code(400).send({ error: datesOrderMessage });
        }
        const stop = await createStop(database, request.params.tripId, request.body);
        return reply.code(201).send({ stop });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/stops/order',
    { schema: { params: tripIdParamsSchema, body: stopOrderBodySchema, response: { 200: itinerarySchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId } = request.params;
      const { stopIds, removeSegments } = request.body;
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        const current = await listStopIds(database, tripId);
        if (current.length !== stopIds.length || !current.every((id) => stopIds.includes(id))) {
          return reply.code(400).send({ error: incompleteOrderMessage });
        }
        const brokenSegmentIds = await findBrokenSegmentIds(database, tripId, stopIds);
        if (brokenSegmentIds.length > 0 && removeSegments !== true) {
          return reply.code(409).send({ error: segmentRemovalMessage });
        }
        await reorderStops(database, tripId, stopIds, brokenSegmentIds);
        return reply.send(await findItinerary(database, tripId));
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/stops/:stopId',
    { schema: { params: stopParamsSchema, body: stopBodySchema, response: { 200: stopResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        if (!isChronological(request.body.arrivalAt, request.body.departureAt)) {
          return reply.code(400).send({ error: datesOrderMessage });
        }
        const stop = await updateStop(database, request.params.tripId, request.params.stopId, request.body);
        if (stop === null) {
          return reply.code(404).send({ error: stopNotFoundMessage });
        }
        return reply.send({ stop });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/stops/:stopId', { schema: { params: stopParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      if ((await requireOrganizer(database, request, reply)) === undefined) {
        return reply;
      }
      if (!(await deleteStop(database, request.params.tripId, request.params.stopId))) {
        return reply.code(404).send({ error: stopNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.post(
    '/:tripId/segments',
    { schema: { params: tripIdParamsSchema, body: segmentBodySchema, response: { 201: segmentResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId } = request.params;
      const { fromStopId, toStopId } = request.body;
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        if (fromStopId === toStopId) {
          return reply.code(400).send({ error: sameStopMessage });
        }
        const stopIds = await listStopIds(database, tripId);
        if (!stopIds.includes(fromStopId) || !stopIds.includes(toStopId)) {
          return reply.code(404).send({ error: stopNotFoundMessage });
        }
        if (!areConsecutive(stopIds, fromStopId, toStopId)) {
          return reply.code(400).send({ error: notConsecutiveMessage });
        }
        const segment = await createSegment(database, tripId, fromStopId, toStopId);
        return reply.code(201).send({ segment });
      } catch (error) {
        if (isUniqueConstraintError(error)) {
          return reply.code(409).send({ error: duplicateSegmentMessage });
        }
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/segments/:segmentId', { schema: { params: segmentParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      if ((await requireOrganizer(database, request, reply)) === undefined) {
        return reply;
      }
      if (!(await deleteSegment(database, request.params.tripId, request.params.segmentId))) {
        return reply.code(404).send({ error: segmentNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.post(
    '/:tripId/segments/:segmentId/transports',
    { schema: { params: segmentParamsSchema, body: transportBodySchema, response: { 201: transportResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        if (!isChronological(request.body.departureAt, request.body.arrivalAt)) {
          return reply.code(400).send({ error: datesOrderMessage });
        }
        const transport = await createTransport(database, request.params.tripId, request.params.segmentId, request.body);
        if (transport === null) {
          return reply.code(404).send({ error: segmentNotFoundMessage });
        }
        return reply.code(201).send({ transport });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/transports/:transportId',
    { schema: { params: transportParamsSchema, body: transportBodySchema, response: { 200: transportResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        if (!isChronological(request.body.departureAt, request.body.arrivalAt)) {
          return reply.code(400).send({ error: datesOrderMessage });
        }
        const transport = await updateTransport(database, request.params.tripId, request.params.transportId, request.body);
        if (transport === null) {
          return reply.code(404).send({ error: transportNotFoundMessage });
        }
        return reply.send({ transport });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/transports/:transportId', { schema: { params: transportParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      if ((await requireOrganizer(database, request, reply)) === undefined) {
        return reply;
      }
      if (!(await deleteTransport(database, request.params.tripId, request.params.transportId))) {
        return reply.code(404).send({ error: transportNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.post(
    '/:tripId/stops/:stopId/activities',
    { schema: { params: stopParamsSchema, body: activityBodySchema, response: { 201: activityResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        if (!isChronological(request.body.startsAt, request.body.endsAt)) {
          return reply.code(400).send({ error: datesOrderMessage });
        }
        if ((await countTripStops(database, request.params.tripId, [request.params.stopId])) !== 1) {
          return reply.code(404).send({ error: stopNotFoundMessage });
        }
        const activity = await createActivity(database, request.params.stopId, request.body);
        return reply.code(201).send({ activity });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/activities/:activityId',
    { schema: { params: activityParamsSchema, body: activityBodySchema, response: { 200: activityResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        if (!isChronological(request.body.startsAt, request.body.endsAt)) {
          return reply.code(400).send({ error: datesOrderMessage });
        }
        const activity = await updateActivity(database, request.params.tripId, request.params.activityId, request.body);
        if (activity === null) {
          return reply.code(404).send({ error: activityNotFoundMessage });
        }
        return reply.send({ activity });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/activities/:activityId', { schema: { params: activityParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      if ((await requireOrganizer(database, request, reply)) === undefined) {
        return reply;
      }
      if (!(await deleteActivity(database, request.params.tripId, request.params.activityId))) {
        return reply.code(404).send({ error: activityNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.post(
    '/:tripId/stops/:stopId/accommodations',
    { schema: { params: stopParamsSchema, body: accommodationBodySchema, response: { 201: accommodationResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        if (!isChronological(request.body.checkInAt, request.body.checkOutAt)) {
          return reply.code(400).send({ error: datesOrderMessage });
        }
        if ((await countTripStops(database, request.params.tripId, [request.params.stopId])) !== 1) {
          return reply.code(404).send({ error: stopNotFoundMessage });
        }
        const accommodation = await createAccommodation(database, request.params.stopId, request.body);
        return reply.code(201).send({ accommodation });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/accommodations/:accommodationId',
    { schema: { params: accommodationParamsSchema, body: accommodationBodySchema, response: { 200: accommodationResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        if (!isChronological(request.body.checkInAt, request.body.checkOutAt)) {
          return reply.code(400).send({ error: datesOrderMessage });
        }
        const accommodation = await updateAccommodation(database, request.params.tripId, request.params.accommodationId, request.body);
        if (accommodation === null) {
          return reply.code(404).send({ error: accommodationNotFoundMessage });
        }
        return reply.send({ accommodation });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/accommodations/:accommodationId', { schema: { params: accommodationParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      if ((await requireOrganizer(database, request, reply)) === undefined) {
        return reply;
      }
      if (!(await deleteAccommodation(database, request.params.tripId, request.params.accommodationId))) {
        return reply.code(404).send({ error: accommodationNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });
};
