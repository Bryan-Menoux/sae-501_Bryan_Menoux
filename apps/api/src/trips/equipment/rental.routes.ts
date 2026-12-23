import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../../db.js';
import { countTripStops } from '../itinerary/itinerary-data.js';
import { isOrganizer, requireOrganizer, requireTripAccess, serverErrorBody } from '../shared/trip-access.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import {
  rentalDecisionBodySchema,
  rentalProposalBodySchema,
  rentalProposalListSchema,
  rentalProposalParamsSchema,
  rentalProposalResponseSchema,
} from './equipment.schemas.js';
import {
  createRentalProposal,
  decideRentalProposal,
  deleteRentalProposal,
  findRentalProposal,
  listRentalProposals,
  updateRentalProposal,
} from './rental-data.js';

type RentalRoutesOptions = {
  database: Database;
};

const unknownStopMessage = 'Une étape sélectionnée est introuvable dans ce voyage.';
const proposalNotFoundMessage = 'Proposition de location introuvable.';
const editForbiddenMessage = 'Seul son auteur peut modifier cette proposition.';
const deleteForbiddenMessage = 'Vous ne pouvez pas supprimer cette proposition.';
const alreadyDecidedMessage = 'Cette proposition a déjà été traitée.';

export const rentalRoutes: FastifyPluginAsyncTypebox<RentalRoutesOptions> = async (app, { database }) => {
  app.get(
    '/:tripId/rental-proposals',
    { schema: { params: tripIdParamsSchema, response: { 200: rentalProposalListSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        if ((await requireTripAccess(database, request, reply)) === undefined) {
          return reply;
        }
        return reply.send({ proposals: await listRentalProposals(database, request.params.tripId) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/:tripId/rental-proposals',
    { schema: { params: tripIdParamsSchema, body: rentalProposalBodySchema, response: { 201: rentalProposalResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId } = request.params;
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        if ((await countTripStops(database, tripId, [request.body.stopId])) !== 1) {
          return reply.code(400).send({ error: unknownStopMessage });
        }
        return reply.code(201).send({ proposal: await createRentalProposal(database, tripId, access.userId, request.body) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/rental-proposals/:proposalId',
    { schema: { params: rentalProposalParamsSchema, body: rentalProposalBodySchema, response: { 200: rentalProposalResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId, proposalId } = request.params;
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const proposal = await findRentalProposal(database, tripId, proposalId);
        if (proposal === null) {
          return reply.code(404).send({ error: proposalNotFoundMessage });
        }
        if (proposal.authorId !== access.userId) {
          return reply.code(403).send({ error: editForbiddenMessage });
        }
        if (proposal.status !== 'PROPOSED') {
          return reply.code(409).send({ error: alreadyDecidedMessage });
        }
        if ((await countTripStops(database, tripId, [request.body.stopId])) !== 1) {
          return reply.code(400).send({ error: unknownStopMessage });
        }
        return reply.send({ proposal: await updateRentalProposal(database, proposalId, request.body) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.patch(
    '/:tripId/rental-proposals/:proposalId/decision',
    { schema: { params: rentalProposalParamsSchema, body: rentalDecisionBodySchema, response: { 200: rentalProposalResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId, proposalId } = request.params;
      try {
        if ((await requireOrganizer(database, request, reply)) === undefined) {
          return reply;
        }
        const proposal = await findRentalProposal(database, tripId, proposalId);
        if (proposal === null) {
          return reply.code(404).send({ error: proposalNotFoundMessage });
        }
        const decided = await decideRentalProposal(database, tripId, proposal, request.body);
        if (decided === null) {
          return reply.code(409).send({ error: alreadyDecidedMessage });
        }
        return reply.send({ proposal: decided });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/rental-proposals/:proposalId', { schema: { params: rentalProposalParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    const { tripId, proposalId } = request.params;
    try {
      const access = await requireTripAccess(database, request, reply);
      if (access === undefined) {
        return reply;
      }
      const proposal = await findRentalProposal(database, tripId, proposalId);
      if (proposal === null) {
        return reply.code(404).send({ error: proposalNotFoundMessage });
      }
      const ownsPending = proposal.authorId === access.userId && proposal.status === 'PROPOSED';
      if (!ownsPending && !isOrganizer(access.role)) {
        return reply.code(403).send({ error: deleteForbiddenMessage });
      }
      await deleteRentalProposal(database, proposalId);
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });
};
