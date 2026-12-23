import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../../db.js';
import { requireTripAccess, serverErrorBody } from '../shared/trip-access.js';
import { countTripStops } from '../itinerary/itinerary-data.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import {
  taskCreateBodySchema,
  taskListSchema,
  taskResponseSchema,
  taskUpdateBodySchema,
  tripTaskParamsSchema,
} from './planning.schemas.js';
import {
  allAreActiveMembers,
  createTask,
  deleteVisibleTask,
  findVisibleTask,
  listVisibleTasks,
  updateTask,
} from './planning-data.js';

type PlanningRoutesOptions = {
  database: Database;
};

const stopNotFoundMessage = 'Étape introuvable.';
const taskNotFoundMessage = 'Tâche introuvable.';
const assigneesNotMembersMessage = 'Un assigné doit être membre du voyage.';
const privateTaskAssigneesMessage = 'Une tâche privée ne peut pas être assignée à d’autres membres.';

export const planningRoutes: FastifyPluginAsyncTypebox<PlanningRoutesOptions> = async (app, { database }) => {
  app.get(
    '/:tripId/tasks',
    { schema: { params: tripIdParamsSchema, response: { 200: taskListSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        return reply.send({ tasks: await listVisibleTasks(database, request.params.tripId, access.userId) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/:tripId/tasks',
    { schema: { params: tripIdParamsSchema, body: taskCreateBodySchema, response: { 201: taskResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId } = request.params;
      const body = { ...request.body, assigneeIds: request.body.assigneeIds ?? [] };
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        if (body.isPrivate === true && body.assigneeIds.length > 0) {
          return reply.code(400).send({ error: privateTaskAssigneesMessage });
        }
        if (body.stopId && (await countTripStops(database, tripId, [body.stopId])) !== 1) {
          return reply.code(404).send({ error: stopNotFoundMessage });
        }
        if (!(await allAreActiveMembers(database, tripId, body.assigneeIds))) {
          return reply.code(400).send({ error: assigneesNotMembersMessage });
        }
        const task = await createTask(database, tripId, access.userId, body);
        return reply.code(201).send({ task });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.patch(
    '/:tripId/tasks/:taskId',
    { schema: { params: tripTaskParamsSchema, body: taskUpdateBodySchema, response: { 200: taskResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId, taskId } = request.params;
      const body = request.body;
      const assigneeIds = body.assigneeIds ?? [];
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const existing = await findVisibleTask(database, tripId, access.userId, taskId);
        if (existing === null) {
          return reply.code(404).send({ error: taskNotFoundMessage });
        }
        if (existing.isPrivate && assigneeIds.length > 0) {
          return reply.code(400).send({ error: privateTaskAssigneesMessage });
        }
        if (body.stopId && (await countTripStops(database, tripId, [body.stopId])) !== 1) {
          return reply.code(404).send({ error: stopNotFoundMessage });
        }
        if (!(await allAreActiveMembers(database, tripId, assigneeIds))) {
          return reply.code(400).send({ error: assigneesNotMembersMessage });
        }
        return reply.send({ task: await updateTask(database, tripId, taskId, body) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/tasks/:taskId', { schema: { params: tripTaskParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      const access = await requireTripAccess(database, request, reply);
      if (access === undefined) {
        return reply;
      }
      if (!(await deleteVisibleTask(database, request.params.tripId, access.userId, request.params.taskId))) {
        return reply.code(404).send({ error: taskNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });
};
