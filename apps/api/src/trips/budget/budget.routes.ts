import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../../db.js';
import { requireOrganizer, requireTripAccess, requireUserId, serverErrorBody } from '../shared/trip-access.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import {
  budgetItemParamsSchema,
  categoryListSchema,
  paymentBodySchema,
  personalBudgetSchema,
  personalItemBodySchema,
  personalItemResponseSchema,
  personalSettingsBodySchema,
  sharedBudgetSchema,
  sharedItemBodySchema,
  sharedItemResponseSchema,
} from './budget.schemas.js';
import {
  categoryExists,
  createPersonalItem,
  deletePersonalItem,
  findPersonalBudget,
  findPersonalBudgetId,
  listBudgetCategories,
  savePersonalPayment,
  updatePersonalItem,
  updatePersonalSettings,
} from './budget-data.js';
import { countLinks, linksBelongToTrip, type BudgetLinks } from './budget-links.js';
import {
  createSharedItem,
  deleteSharedItem,
  findSharedBudget,
  findSharedBudgetId,
  hasValidParticipants,
  saveSharePayment,
  updateSharedItem,
} from './shared-budget-data.js';

type BudgetRoutesOptions = {
  database: Database;
};

const unknownCategoryMessage = 'Catégorie de budget inconnue.';
const unknownLinkMessage = 'Un élément lié est introuvable dans ce voyage.';
const tooManyLinksMessage = 'Une dépense personnelle ne peut être liée qu’à un seul élément.';
const invalidParticipantsMessage = 'Choisissez au moins deux personnes du voyage. Une dépense pour vous seul va dans « Mon budget ».';
const personalBudgetNotFoundMessage = 'Budget personnel introuvable.';
const personalItemNotFoundMessage = 'Dépense personnelle introuvable.';
const sharedBudgetNotFoundMessage = 'Budget commun introuvable.';
const sharedItemNotFoundMessage = 'Dépense commune introuvable.';

export const budgetRoutes: FastifyPluginAsyncTypebox<BudgetRoutesOptions> = async (app, { database }) => {
  app.get('/budget-categories', { schema: { response: { 200: categoryListSchema, ...tripCommonResponses } } }, async (request, reply) => {
    try {
      if ((await requireUserId(request, reply)) === undefined) {
        return reply;
      }
      return reply.send({ categories: await listBudgetCategories(database) });
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.get(
    '/:tripId/budget/personal',
    { schema: { params: tripIdParamsSchema, response: { 200: personalBudgetSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const budget = await findPersonalBudget(database, request.params.tripId, access.userId);
        if (budget === null) {
          return reply.code(404).send({ error: personalBudgetNotFoundMessage });
        }
        return reply.send(budget);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.patch(
    '/:tripId/budget/personal',
    { schema: { params: tripIdParamsSchema, body: personalSettingsBodySchema, response: { 200: personalBudgetSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        await updatePersonalSettings(database, request.params.tripId, access.userId, request.body.showLocalCurrency);
        const budget = await findPersonalBudget(database, request.params.tripId, access.userId);
        if (budget === null) {
          return reply.code(404).send({ error: personalBudgetNotFoundMessage });
        }
        return reply.send(budget);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/:tripId/budget/personal/items',
    { schema: { params: tripIdParamsSchema, body: personalItemBodySchema, response: { 201: personalItemResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId } = request.params;
      const body = request.body;
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        if (countLinks(body) > 1) {
          return reply.code(400).send({ error: tooManyLinksMessage });
        }
        const referenceError = await findReferenceError(database, tripId, access.userId, body);
        if (referenceError !== null) {
          return reply.code(400).send({ error: referenceError });
        }
        const budgetId = await findPersonalBudgetId(database, tripId, access.userId);
        if (budgetId === null) {
          return reply.code(404).send({ error: personalBudgetNotFoundMessage });
        }
        return reply.code(201).send({ item: await createPersonalItem(database, budgetId, body) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/budget/personal/items/:itemId',
    { schema: { params: budgetItemParamsSchema, body: personalItemBodySchema, response: { 200: personalItemResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId, itemId } = request.params;
      const body = request.body;
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        if (countLinks(body) > 1) {
          return reply.code(400).send({ error: tooManyLinksMessage });
        }
        const referenceError = await findReferenceError(database, tripId, access.userId, body);
        if (referenceError !== null) {
          return reply.code(400).send({ error: referenceError });
        }
        const item = await updatePersonalItem(database, tripId, access.userId, itemId, body);
        if (item === null) {
          return reply.code(404).send({ error: personalItemNotFoundMessage });
        }
        return reply.send({ item });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/budget/personal/items/:itemId', { schema: { params: budgetItemParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      const access = await requireTripAccess(database, request, reply);
      if (access === undefined) {
        return reply;
      }
      if (!(await deletePersonalItem(database, request.params.tripId, access.userId, request.params.itemId))) {
        return reply.code(404).send({ error: personalItemNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.get(
    '/:tripId/budget/shared',
    { schema: { params: tripIdParamsSchema, response: { 200: sharedBudgetSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireTripAccess(database, request, reply)) === undefined) {
          return reply;
        }
        const budget = await findSharedBudget(database, request.params.tripId);
        if (budget === null) {
          return reply.code(404).send({ error: sharedBudgetNotFoundMessage });
        }
        return reply.send(budget);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/:tripId/budget/shared/items',
    { schema: { params: tripIdParamsSchema, body: sharedItemBodySchema, response: { 201: sharedItemResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId } = request.params;
      const body = request.body;
      try {
        const access = await requireOrganizer(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const referenceError = await findReferenceError(database, tripId, access.userId, body);
        if (referenceError !== null) {
          return reply.code(400).send({ error: referenceError });
        }
        if (!(await hasValidParticipants(database, tripId, body))) {
          return reply.code(400).send({ error: invalidParticipantsMessage });
        }
        const sharedBudgetId = await findSharedBudgetId(database, tripId);
        if (sharedBudgetId === null) {
          return reply.code(404).send({ error: sharedBudgetNotFoundMessage });
        }
        return reply.code(201).send({ item: await createSharedItem(database, tripId, sharedBudgetId, body) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/budget/shared/items/:itemId',
    { schema: { params: budgetItemParamsSchema, body: sharedItemBodySchema, response: { 200: sharedItemResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId, itemId } = request.params;
      const body = request.body;
      try {
        const access = await requireOrganizer(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const referenceError = await findReferenceError(database, tripId, access.userId, body);
        if (referenceError !== null) {
          return reply.code(400).send({ error: referenceError });
        }
        if (!(await hasValidParticipants(database, tripId, body))) {
          return reply.code(400).send({ error: invalidParticipantsMessage });
        }
        const item = await updateSharedItem(database, tripId, itemId, body);
        if (item === null) {
          return reply.code(404).send({ error: sharedItemNotFoundMessage });
        }
        return reply.send({ item });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/budget/shared/items/:itemId', { schema: { params: budgetItemParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    try {
      if ((await requireOrganizer(database, request, reply)) === undefined) {
        return reply;
      }
      if (!(await deleteSharedItem(database, request.params.tripId, request.params.itemId))) {
        return reply.code(404).send({ error: sharedItemNotFoundMessage });
      }
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  const payments = [
    { path: '/:tripId/budget/personal/items/:itemId/payment', save: savePersonalPayment, notFoundMessage: personalItemNotFoundMessage },
    { path: '/:tripId/budget/shared/items/:itemId/payment', save: saveSharePayment, notFoundMessage: sharedItemNotFoundMessage },
  ];
  for (const { path, save, notFoundMessage } of payments) {
    app.put(path, { schema: { params: budgetItemParamsSchema, body: paymentBodySchema, response: tripCommonResponses } }, async (request, reply) => {
      const { tripId, itemId } = request.params;
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        if (!(await save(database, tripId, access.userId, itemId, request.body.paidEur))) {
          return reply.code(404).send({ error: notFoundMessage });
        }
        return reply.code(204).send(null);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    });

    app.delete(path, { schema: { params: budgetItemParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
      const { tripId, itemId } = request.params;
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        if (!(await save(database, tripId, access.userId, itemId, null))) {
          return reply.code(404).send({ error: notFoundMessage });
        }
        return reply.code(204).send(null);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    });
  }
};

async function findReferenceError(
  database: Database,
  tripId: string,
  userId: string,
  item: BudgetLinks & { categoryId: string },
): Promise<string | null> {
  if (!(await categoryExists(database, item.categoryId))) {
    return unknownCategoryMessage;
  }
  return (await linksBelongToTrip(database, tripId, userId, item)) ? null : unknownLinkMessage;
}
