import { Type, type Static } from 'typebox';
import {
  latitudeSchema,
  longitudeSchema,
  nullableDateTimeSchema,
  nullableStringSchema,
  nullableTextSchema,
  requiredTextSchema,
  uuidSchema,
} from '../shared/trip-schemas.js';

const transportModeSchema = Type.Union([
  Type.Literal('PLANE'),
  Type.Literal('BUS'),
  Type.Literal('TRAIN'),
  Type.Literal('FERRY'),
  Type.Literal('TAXI'),
  Type.Literal('VEHICLE'),
  Type.Literal('WALK'),
]);

const stopFields = {
  id: Type.String(),
  position: Type.Integer(),
  name: Type.String(),
  arrivalAt: nullableStringSchema,
  departureAt: nullableStringSchema,
  latitude: latitudeSchema,
  longitude: longitudeSchema,
};

const activityFields = {
  id: Type.String(),
  title: Type.String(),
  location: nullableStringSchema,
  startsAt: nullableStringSchema,
  endsAt: nullableStringSchema,
  bookingReference: nullableStringSchema,
  description: nullableStringSchema,
  latitude: latitudeSchema,
  longitude: longitudeSchema,
};

const accommodationFields = {
  id: Type.String(),
  name: Type.String(),
  address: nullableStringSchema,
  checkInAt: nullableStringSchema,
  checkOutAt: nullableStringSchema,
  bookingReference: nullableStringSchema,
  latitude: latitudeSchema,
  longitude: longitudeSchema,
};

const transportFields = {
  id: Type.String(),
  position: Type.Integer(),
  transportMode: transportModeSchema,
  departureAt: nullableStringSchema,
  arrivalAt: nullableStringSchema,
  notes: nullableStringSchema,
};

export const stopSchema = Type.Object(stopFields);
export const activitySchema = Type.Object(activityFields);
export const accommodationSchema = Type.Object(accommodationFields);
export const transportSchema = Type.Object(transportFields);

export const segmentSchema = Type.Object({
  id: Type.String(),
  fromStopId: Type.String(),
  toStopId: Type.String(),
  transports: Type.Array(transportSchema),
});

export const itinerarySchema = Type.Object({
  stops: Type.Array(
    Type.Object({
      ...stopFields,
      activities: Type.Array(activitySchema),
      accommodations: Type.Array(accommodationSchema),
    }),
  ),
  segments: Type.Array(segmentSchema),
});

export const stopResponseSchema = Type.Object({ stop: stopSchema });
export const segmentResponseSchema = Type.Object({ segment: segmentSchema });
export const transportResponseSchema = Type.Object({ transport: transportSchema });
export const activityResponseSchema = Type.Object({ activity: activitySchema });
export const accommodationResponseSchema = Type.Object({ accommodation: accommodationSchema });

const nameMaxLength = 150;

export const stopBodySchema = Type.Object({
  name: requiredTextSchema(nameMaxLength),
  arrivalAt: Type.Optional(nullableDateTimeSchema),
  departureAt: Type.Optional(nullableDateTimeSchema),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
});

export const stopOrderBodySchema = Type.Object({
  stopIds: Type.Array(uuidSchema, { uniqueItems: true }),
  removeSegments: Type.Optional(Type.Boolean()),
});

export const segmentBodySchema = Type.Object({
  fromStopId: uuidSchema,
  toStopId: uuidSchema,
});

export const transportBodySchema = Type.Object({
  transportMode: transportModeSchema,
  departureAt: Type.Optional(nullableDateTimeSchema),
  arrivalAt: Type.Optional(nullableDateTimeSchema),
  notes: Type.Optional(nullableTextSchema(1000)),
});

export const activityBodySchema = Type.Object({
  title: requiredTextSchema(nameMaxLength),
  location: Type.Optional(nullableTextSchema(nameMaxLength)),
  startsAt: Type.Optional(nullableDateTimeSchema),
  endsAt: Type.Optional(nullableDateTimeSchema),
  bookingReference: Type.Optional(nullableTextSchema(100)),
  description: Type.Optional(nullableTextSchema(2000)),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
});

export const accommodationBodySchema = Type.Object({
  name: requiredTextSchema(nameMaxLength),
  address: Type.Optional(nullableTextSchema(255)),
  checkInAt: Type.Optional(nullableDateTimeSchema),
  checkOutAt: Type.Optional(nullableDateTimeSchema),
  bookingReference: Type.Optional(nullableTextSchema(100)),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
});

export const stopParamsSchema = Type.Object({ tripId: uuidSchema, stopId: uuidSchema });
export const segmentParamsSchema = Type.Object({ tripId: uuidSchema, segmentId: uuidSchema });
export const transportParamsSchema = Type.Object({ tripId: uuidSchema, transportId: uuidSchema });
export const activityParamsSchema = Type.Object({ tripId: uuidSchema, activityId: uuidSchema });
export const accommodationParamsSchema = Type.Object({ tripId: uuidSchema, accommodationId: uuidSchema });

export type StopBody = Static<typeof stopBodySchema>;
export type SegmentBody = Static<typeof segmentBodySchema>;
export type TransportBody = Static<typeof transportBodySchema>;
export type ActivityBody = Static<typeof activityBodySchema>;
export type AccommodationBody = Static<typeof accommodationBodySchema>;
