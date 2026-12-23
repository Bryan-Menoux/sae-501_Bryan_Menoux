import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../../db.js';
import { findPersonalBudgetId } from '../budget/budget-data.js';
import { countTripStops } from '../itinerary/itinerary-data.js';
import { requireOrganizer, requireTripAccess, serverErrorBody } from '../shared/trip-access.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import {
  createPersonalEquipment,
  createSuggestion,
  deleteChoice,
  deletePersonalEquipment,
  deleteSuggestion,
  findPersonalEquipment,
  findSuggestion,
  listSuggestions,
  saveChoice,
  updatePersonalEquipment,
  updateSuggestion,
} from './equipment-data.js';
import {
  choiceBodySchema,
  personalEquipmentBodySchema,
  personalEquipmentListSchema,
  personalEquipmentParamsSchema,
  personalEquipmentResponseSchema,
  suggestionBodySchema,
  suggestionListSchema,
  suggestionParamsSchema,
  suggestionResponseSchema,
} from './equipment.schemas.js';

type EquipmentRoutesOptions = {
  database: Database;
};

const unknownStopMessage = 'Une étape sélectionnée est introuvable dans ce voyage.';
const suggestionNotFoundMessage = 'Suggestion introuvable.';
const equipmentNotFoundMessage = 'Équipement introuvable.';
const budgetNotFoundMessage = 'Budget personnel introuvable.';

export const equipmentRoutes: FastifyPluginAsyncTypebox<EquipmentRoutesOptions> = async (app, { database }) => {
  app.get(
    '/:tripId/equipment/suggestions',
    { schema: { params: tripIdParamsSchema, response: { 200: suggestionListSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireTripAccess(database, request, reply)) === undefined) {
          return reply;
        }
        return reply.send({ suggestions: await listSuggestions(database, request.params.tripId) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/:tripId/equipment/suggestions',
    { schema: { params: tripIdParamsSchema, body: suggestionBodySchema, response: { 201: suggestionResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId } = request.params;
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        if ((await countTripStops(database, tripId, request.body.stopIds)) !== request.body.stopIds.length) {
          return reply.code(400).send({ error: unknownStopMessage });
        }
        return reply.code(201).send({ suggestion: await createSuggestion(database, tripId, request.body) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/equipment/suggestions/:suggestionId',
    { schema: { params: suggestionParamsSchema, body: suggestionBodySchema, response: { 200: suggestionResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId, suggestionId } = request.params;
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        const suggestion = await findSuggestion(database, tripId, suggestionId);
        if (suggestion === null) {
          return reply.code(404).send({ error: suggestionNotFoundMessage });
        }
        if ((await countTripStops(database, tripId, request.body.stopIds)) !== request.body.stopIds.length) {
          return reply.code(400).send({ error: unknownStopMessage });
        }
        return reply.send({ suggestion: await updateSuggestion(database, suggestion, request.body) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/equipment/suggestions/:suggestionId', { schema: { params: suggestionParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      if ((await requireOrganizer(database, request, reply)) === undefined) {
        return reply;
      }
      if (!(await deleteSuggestion(database, request.params.tripId, request.params.suggestionId))) {
        return reply.code(404).send({ error: suggestionNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.put(
    '/:tripId/equipment/suggestions/:suggestionId/choice',
    { schema: { params: suggestionParamsSchema, body: choiceBodySchema, response: tripCommonResponses } },
    async (request, reply) => {
      const { tripId, suggestionId } = request.params;
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const suggestion = await findSuggestion(database, tripId, suggestionId);
        const budgetId = await findPersonalBudgetId(database, tripId, access.userId);
        if (suggestion === null || budgetId === null) {
          return reply.code(404).send({ error: suggestion === null ? suggestionNotFoundMessage : budgetNotFoundMessage });
        }
        await saveChoice(database, tripId, budgetId, suggestion, request.body);
        return reply.code(204).send(null);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/equipment/suggestions/:suggestionId/choice', { schema: { params: suggestionParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      const access = await requireTripAccess(database, request, reply);
      if (access === undefined) {
        return reply;
      }
      const suggestion = await findSuggestion(database, request.params.tripId, request.params.suggestionId);
      if (suggestion === null) {
        return reply.code(404).send({ error: suggestionNotFoundMessage });
      }
      await deleteChoice(database, request.params.tripId, access.userId, suggestion);
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.get(
    '/:tripId/equipment/personal',
    { schema: { params: tripIdParamsSchema, response: { 200: personalEquipmentListSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        return reply.send(await findPersonalEquipment(database, request.params.tripId, access.userId));
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/:tripId/equipment/personal',
    { schema: { params: tripIdParamsSchema, body: personalEquipmentBodySchema, response: { 201: personalEquipmentResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const budgetId = await findPersonalBudgetId(database, request.params.tripId, access.userId);
        if (budgetId === null) {
          return reply.code(404).send({ error: budgetNotFoundMessage });
        }
        return reply.code(201).send({ item: await createPersonalEquipment(database, budgetId, request.body) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/equipment/personal/:equipmentId',
    { schema: { params: personalEquipmentParamsSchema, body: personalEquipmentBodySchema, response: { 200: personalEquipmentResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId, equipmentId } = request.params;
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const item = await updatePersonalEquipment(database, tripId, access.userId, equipmentId, request.body);
        if (item === null) {
          return reply.code(404).send({ error: equipmentNotFoundMessage });
        }
        return reply.send({ item });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/equipment/personal/:equipmentId', { schema: { params: personalEquipmentParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      const access = await requireTripAccess(database, request, reply);
      if (access === undefined) {
        return reply;
      }
      if (!(await deletePersonalEquipment(database, request.params.tripId, access.userId, request.params.equipmentId))) {
        return reply.code(404).send({ error: equipmentNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });
};
