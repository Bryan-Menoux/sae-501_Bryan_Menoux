import { Type, type Static } from 'typebox';
import { nullableDateTimeSchema, nullableStringSchema, nullableTextSchema, tripRoleSchema } from '../shared/trip-schemas.js';

const titleMaxLength = 150;
const descriptionMaxLength = 2000;

export const tripSummarySchema = Type.Object({
  id: Type.String(),
  title: Type.String(),
  description: nullableStringSchema,
  departureAt: nullableStringSchema,
  createdAt: Type.String(),
  role: tripRoleSchema,
});

export const tripListSchema = Type.Object({
  trips: Type.Array(tripSummarySchema),
});

export const tripResponseSchema = Type.Object({
  trip: tripSummarySchema,
});

export const tripBodySchema = Type.Object({
  title: Type.String({ maxLength: titleMaxLength }),
  description: Type.Optional(nullableTextSchema(descriptionMaxLength)),
  departureAt: Type.Optional(nullableDateTimeSchema),
});

export type TripBody = Static<typeof tripBodySchema>;
