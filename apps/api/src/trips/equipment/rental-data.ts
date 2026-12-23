import type { Prisma } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import type { RentalDecisionBody, RentalProposalBody } from './equipment.schemas.js';

const proposalSelect = {
  id: true,
  stopId: true,
  title: true,
  location: true,
  description: true,
  status: true,
  validatedSuggestionId: true,
  authorId: true,
  createdAt: true,
  updatedAt: true,
  author: { select: { displayName: true } },
} as const;

type ProposalRow = Prisma.RentalProposalGetPayload<{ select: typeof proposalSelect }>;

function toProposalView({ author, createdAt, updatedAt, ...proposal }: ProposalRow) {
  return { ...proposal, authorName: author?.displayName ?? null, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() };
}

function toProposalData(body: RentalProposalBody) {
  return {
    stopId: body.stopId,
    title: body.title.trim(),
    location: body.location?.trim() || null,
    description: body.description?.trim() || null,
  };
}

export async function listRentalProposals(database: Database, tripId: string) {
  const proposals = await database.rentalProposal.findMany({
    where: { tripId },
    select: proposalSelect,
    orderBy: { createdAt: 'asc' },
  });
  return proposals.map(toProposalView);
}

export function findRentalProposal(database: Database, tripId: string, proposalId: string) {
  return database.rentalProposal.findFirst({ where: { id: proposalId, tripId }, select: proposalSelect });
}

export async function createRentalProposal(database: Database, tripId: string, authorId: string, body: RentalProposalBody) {
  const proposal = await database.rentalProposal.create({
    data: { tripId, authorId, status: 'PROPOSED', ...toProposalData(body) },
    select: proposalSelect,
  });
  return toProposalView(proposal);
}

export async function updateRentalProposal(database: Database, proposalId: string, body: RentalProposalBody) {
  const proposal = await database.rentalProposal.update({
    where: { id: proposalId },
    data: { ...toProposalData(body), updatedAt: new Date() },
    select: proposalSelect,
  });
  return toProposalView(proposal);
}

export async function decideRentalProposal(database: Database, tripId: string, proposal: ProposalRow, decision: RentalDecisionBody) {
  return database.$transaction(async (transaction) => {
    const { count } = await transaction.rentalProposal.updateMany({
      where: { id: proposal.id, status: 'PROPOSED' },
      data: { status: decision.status },
    });
    if (count === 0) {
      return null;
    }
    if (decision.status === 'REJECTED') {
      return toProposalView({ ...proposal, status: decision.status });
    }
    const suggestion = await transaction.equipmentSuggestion.create({
      data: {
        tripId,
        name: proposal.title,
        description: proposal.description,
        location: proposal.location,
        priceEur: decision.priceEur ?? null,
        isForGroup: decision.isForGroup ?? false,
        stops: { create: { stopId: proposal.stopId } },
      },
      select: { id: true },
    });
    const accepted = await transaction.rentalProposal.update({
      where: { id: proposal.id },
      data: { validatedSuggestionId: suggestion.id },
      select: proposalSelect,
    });
    return toProposalView(accepted);
  });
}

export async function deleteRentalProposal(database: Database, proposalId: string): Promise<void> {
  await database.rentalProposal.delete({ where: { id: proposalId } });
}
