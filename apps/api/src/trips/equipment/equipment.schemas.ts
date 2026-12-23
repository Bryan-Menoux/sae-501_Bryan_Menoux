import { Type, type Static } from 'typebox';
import {
  amountSchema,
  nullableAmountSchema,
  nullableStringSchema,
  nullableTextSchema,
  requiredTextSchema,
  uuidSchema,
} from '../shared/trip-schemas.js';

const nameMaxLength = 150;
const textMaxLength = 2000;
const maxStopCount = 50;

const equipmentStatusSchema = Type.Union([
  Type.Literal('TO_BUY'),
  Type.Literal('BOUGHT'),
  Type.Literal('ALREADY_OWNED'),
  Type.Literal('TO_RENT'),
  Type.Literal('RENTED'),
  Type.Literal('TO_PREPARE'),
  Type.Literal('READY'),
]);

const rentalStatusSchema = Type.Union([Type.Literal('PROPOSED'), Type.Literal('VALIDATED'), Type.Literal('REJECTED')]);

const suggestionFields = {
  id: Type.String(),
  name: Type.String(),
  description: nullableStringSchema,
  recommendedSolution: nullableStringSchema,
  location: nullableStringSchema,
  priceEur: nullableAmountSchema,
  isForGroup: Type.Boolean(),
  stopIds: Type.Array(Type.String()),
  createdAt: Type.String(),
  updatedAt: Type.String(),
};

const personalItemFields = {
  id: Type.String(),
  name: Type.String(),
  status: equipmentStatusSchema,
  notes: nullableStringSchema,
  removed: Type.Boolean(),
  createdAt: Type.String(),
  updatedAt: Type.String(),
};

const rentalProposalFields = {
  id: Type.String(),
  stopId: Type.String(),
  title: Type.String(),
  location: nullableStringSchema,
  description: nullableStringSchema,
  status: rentalStatusSchema,
  validatedSuggestionId: nullableStringSchema,
  authorId: nullableStringSchema,
  authorName: nullableStringSchema,
  createdAt: Type.String(),
  updatedAt: Type.String(),
};

export const suggestionSchema = Type.Object(suggestionFields);
export const suggestionListSchema = Type.Object({ suggestions: Type.Array(suggestionSchema) });
export const suggestionResponseSchema = Type.Object({ suggestion: suggestionSchema });

export const personalEquipmentListSchema = Type.Object({
  suggested: Type.Array(
    Type.Object({
      ...suggestionFields,
      status: Type.Union([equipmentStatusSchema, Type.Null()]),
      notes: nullableStringSchema,
      actualEur: nullableAmountSchema,
      holderId: nullableStringSchema,
      holderName: nullableStringSchema,
    }),
  ),
  items: Type.Array(Type.Object(personalItemFields)),
});

export const personalEquipmentResponseSchema = Type.Object({ item: Type.Object(personalItemFields) });

export const rentalProposalListSchema = Type.Object({ proposals: Type.Array(Type.Object(rentalProposalFields)) });
export const rentalProposalResponseSchema = Type.Object({ proposal: Type.Object(rentalProposalFields) });

export const suggestionBodySchema = Type.Object({
  name: requiredTextSchema(nameMaxLength),
  description: Type.Optional(nullableTextSchema(textMaxLength)),
  recommendedSolution: Type.Optional(nullableTextSchema(textMaxLength)),
  location: Type.Optional(nullableTextSchema(nameMaxLength)),
  priceEur: Type.Optional(nullableAmountSchema),
  isForGroup: Type.Optional(Type.Boolean()),
  stopIds: Type.Array(uuidSchema, { maxItems: maxStopCount, uniqueItems: true }),
});

export const choiceBodySchema = Type.Object({
  status: equipmentStatusSchema,
  notes: Type.Optional(nullableTextSchema(textMaxLength)),
  actualEur: Type.Optional(nullableAmountSchema),
});

export const personalEquipmentBodySchema = Type.Object({
  name: requiredTextSchema(nameMaxLength),
  status: equipmentStatusSchema,
  notes: Type.Optional(nullableTextSchema(textMaxLength)),
});

export const rentalProposalBodySchema = Type.Object({
  stopId: uuidSchema,
  title: requiredTextSchema(nameMaxLength),
  location: Type.Optional(nullableTextSchema(nameMaxLength)),
  description: Type.Optional(nullableTextSchema(textMaxLength)),
});

export const rentalDecisionBodySchema = Type.Object({
  status: Type.Union([Type.Literal('VALIDATED'), Type.Literal('REJECTED')]),
  priceEur: Type.Optional(amountSchema),
  isForGroup: Type.Optional(Type.Boolean()),
});

export const suggestionParamsSchema = Type.Object({ tripId: uuidSchema, suggestionId: uuidSchema });
export const personalEquipmentParamsSchema = Type.Object({ tripId: uuidSchema, equipmentId: uuidSchema });
export const rentalProposalParamsSchema = Type.Object({ tripId: uuidSchema, proposalId: uuidSchema });

export type SuggestionBody = Static<typeof suggestionBodySchema>;
export type ChoiceBody = Static<typeof choiceBodySchema>;
export type PersonalEquipmentBody = Static<typeof personalEquipmentBodySchema>;
export type RentalProposalBody = Static<typeof rentalProposalBodySchema>;
export type RentalDecisionBody = Static<typeof rentalDecisionBodySchema>;
