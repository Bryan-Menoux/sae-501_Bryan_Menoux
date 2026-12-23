import type { Prisma } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import type { AccommodationBody, ActivityBody, StopBody, TransportBody } from './itinerary.schemas.js';
import { decimalToNumber, toNullableDate, toNullableIsoString } from '../shared/trip-values.js';

const stopSelect = {
  id: true,
  position: true,
  name: true,
  arrivalAt: true,
  departureAt: true,
  latitude: true,
  longitude: true,
} as const;

const activitySelect = {
  id: true,
  title: true,
  location: true,
  startsAt: true,
  endsAt: true,
  bookingReference: true,
  description: true,
  latitude: true,
  longitude: true,
} as const;

const accommodationSelect = {
  id: true,
  name: true,
  address: true,
  checkInAt: true,
  checkOutAt: true,
  bookingReference: true,
  latitude: true,
  longitude: true,
} as const;

const transportSelect = {
  id: true,
  position: true,
  transportMode: true,
  departureAt: true,
  arrivalAt: true,
  notes: true,
} as const;

const segmentSelect = {
  id: true,
  fromStopId: true,
  toStopId: true,
  transports: { select: transportSelect, orderBy: { position: 'asc' } },
} as const;

type StopRow = Prisma.TripStopGetPayload<{ select: typeof stopSelect }>;
type ActivityRow = Prisma.ActivityGetPayload<{ select: typeof activitySelect }>;
type AccommodationRow = Prisma.AccommodationGetPayload<{ select: typeof accommodationSelect }>;
type TransportRow = Prisma.TransportSegmentGetPayload<{ select: typeof transportSelect }>;
type SegmentRow = Prisma.TripSegmentGetPayload<{ select: typeof segmentSelect }>;

function toStopView(stop: StopRow) {
  return {
    id: stop.id,
    position: stop.position,
    name: stop.name,
    arrivalAt: toNullableIsoString(stop.arrivalAt),
    departureAt: toNullableIsoString(stop.departureAt),
    latitude: decimalToNumber(stop.latitude),
    longitude: decimalToNumber(stop.longitude),
  };
}

function toActivityView(activity: ActivityRow) {
  return {
    id: activity.id,
    title: activity.title,
    location: activity.location,
    startsAt: toNullableIsoString(activity.startsAt),
    endsAt: toNullableIsoString(activity.endsAt),
    bookingReference: activity.bookingReference,
    description: activity.description,
    latitude: decimalToNumber(activity.latitude),
    longitude: decimalToNumber(activity.longitude),
  };
}

function toAccommodationView(accommodation: AccommodationRow) {
  return {
    id: accommodation.id,
    name: accommodation.name,
    address: accommodation.address,
    checkInAt: toNullableIsoString(accommodation.checkInAt),
    checkOutAt: toNullableIsoString(accommodation.checkOutAt),
    bookingReference: accommodation.bookingReference,
    latitude: decimalToNumber(accommodation.latitude),
    longitude: decimalToNumber(accommodation.longitude),
  };
}

function toTransportView(transport: TransportRow) {
  return {
    id: transport.id,
    position: transport.position,
    transportMode: transport.transportMode,
    departureAt: toNullableIsoString(transport.departureAt),
    arrivalAt: toNullableIsoString(transport.arrivalAt),
    notes: transport.notes,
  };
}

function toSegmentView(segment: SegmentRow) {
  return {
    id: segment.id,
    fromStopId: segment.fromStopId,
    toStopId: segment.toStopId,
    transports: segment.transports.map(toTransportView),
  };
}

export async function findItinerary(database: Database, tripId: string) {
  const [stops, segments] = await Promise.all([
    database.tripStop.findMany({
      where: { tripId },
      select: {
        ...stopSelect,
        activities: { select: activitySelect, orderBy: { startsAt: 'asc' } },
        accommodations: { select: accommodationSelect, orderBy: { checkInAt: 'asc' } },
      },
      orderBy: { position: 'asc' },
    }),
    database.tripSegment.findMany({ where: { tripId }, select: segmentSelect }),
  ]);
  return {
    stops: stops.map((stop) => ({
      ...toStopView(stop),
      activities: stop.activities.map(toActivityView),
      accommodations: stop.accommodations.map(toAccommodationView),
    })),
    segments: segments.map(toSegmentView),
  };
}

export function countTripStops(database: Database, tripId: string, stopIds: string[]): Promise<number> {
  return database.tripStop.count({ where: { tripId, id: { in: stopIds } } });
}

export async function findStopView(database: Database, tripId: string, stopId: string) {
  const stop = await database.tripStop.findFirst({ where: { id: stopId, tripId }, select: stopSelect });
  return stop === null ? null : toStopView(stop);
}

export async function createStop(database: Database, tripId: string, body: StopBody) {
  const position = await database.tripStop.count({ where: { tripId } });
  const stop = await database.tripStop.create({
    data: { tripId, position, ...toStopData(body) },
    select: stopSelect,
  });
  return toStopView(stop);
}

export async function updateStop(database: Database, tripId: string, stopId: string, body: StopBody) {
  const { count } = await database.tripStop.updateMany({ where: { id: stopId, tripId }, data: toStopData(body) });
  return count === 0 ? null : findStopView(database, tripId, stopId);
}

function toStopData(body: StopBody) {
  return {
    name: body.name.trim(),
    arrivalAt: toNullableDate(body.arrivalAt),
    departureAt: toNullableDate(body.departureAt),
    latitude: body.latitude,
    longitude: body.longitude,
  };
}

export async function deleteStop(database: Database, tripId: string, stopId: string): Promise<boolean> {
  const { count } = await database.tripStop.deleteMany({ where: { id: stopId, tripId } });
  if (count > 0) {
    await renumberStops(database, tripId);
  }
  return count > 0;
}

export async function listStopIds(database: Database, tripId: string): Promise<string[]> {
  const stops = await database.tripStop.findMany({ where: { tripId }, select: { id: true }, orderBy: { position: 'asc' } });
  return stops.map((stop) => stop.id);
}

export async function findBrokenSegmentIds(database: Database, tripId: string, stopIds: string[]): Promise<string[]> {
  const segments = await database.tripSegment.findMany({ where: { tripId }, select: { id: true, fromStopId: true, toStopId: true } });
  return segments
    .filter((segment) => !areConsecutive(stopIds, segment.fromStopId, segment.toStopId))
    .map((segment) => segment.id);
}

export function areConsecutive(stopIds: string[], fromStopId: string, toStopId: string): boolean {
  const from = stopIds.indexOf(fromStopId);
  return from !== -1 && stopIds[from + 1] === toStopId;
}

export async function reorderStops(database: Database, tripId: string, stopIds: string[], removedSegmentIds: string[]) {
  await database.$transaction([
    database.tripSegment.deleteMany({ where: { tripId, id: { in: removedSegmentIds } } }),
    ...stopIds.map((id, position) => database.tripStop.update({ where: { id }, data: { position } })),
  ]);
}

async function renumberStops(database: Database, tripId: string) {
  const stopIds = await listStopIds(database, tripId);
  await reorderStops(database, tripId, stopIds, []);
}

export async function createSegment(database: Database, tripId: string, fromStopId: string, toStopId: string) {
  const segment = await database.tripSegment.create({
    data: { tripId, fromStopId, toStopId },
    select: segmentSelect,
  });
  return toSegmentView(segment);
}

export async function deleteSegment(database: Database, tripId: string, segmentId: string): Promise<boolean> {
  const { count } = await database.tripSegment.deleteMany({ where: { id: segmentId, tripId } });
  return count > 0;
}

export async function createTransport(database: Database, tripId: string, segmentId: string, body: TransportBody) {
  const segment = await database.tripSegment.findFirst({ where: { id: segmentId, tripId }, select: { id: true } });
  if (segment === null) {
    return null;
  }
  const last = await database.transportSegment.aggregate({ where: { legId: segmentId }, _max: { position: true } });
  const transport = await database.transportSegment.create({
    data: {
      legId: segmentId,
      position: (last._max.position ?? -1) + 1,
      transportMode: body.transportMode,
      departureAt: toNullableDate(body.departureAt),
      arrivalAt: toNullableDate(body.arrivalAt),
      notes: body.notes ?? null,
    },
    select: transportSelect,
  });
  return toTransportView(transport);
}

export async function updateTransport(database: Database, tripId: string, transportId: string, body: TransportBody) {
  const { count } = await database.transportSegment.updateMany({
    where: { id: transportId, leg: { tripId } },
    data: {
      transportMode: body.transportMode,
      departureAt: toNullableDate(body.departureAt),
      arrivalAt: toNullableDate(body.arrivalAt),
      notes: body.notes ?? null,
    },
  });
  if (count === 0) {
    return null;
  }
  const transport = await database.transportSegment.findFirst({
    where: { id: transportId, leg: { tripId } },
    select: transportSelect,
  });
  return transport === null ? null : toTransportView(transport);
}

export async function deleteTransport(database: Database, tripId: string, transportId: string): Promise<boolean> {
  const { count } = await database.transportSegment.deleteMany({ where: { id: transportId, leg: { tripId } } });
  return count > 0;
}

export async function createActivity(database: Database, stopId: string, body: ActivityBody) {
  const activity = await database.activity.create({
    data: {
      stopId,
      title: body.title.trim(),
      location: body.location ?? null,
      startsAt: toNullableDate(body.startsAt),
      endsAt: toNullableDate(body.endsAt),
      bookingReference: body.bookingReference ?? null,
      description: body.description ?? null,
      latitude: body.latitude,
      longitude: body.longitude,
    },
    select: activitySelect,
  });
  return toActivityView(activity);
}

export async function updateActivity(database: Database, tripId: string, activityId: string, body: ActivityBody) {
  const { count } = await database.activity.updateMany({
    where: { id: activityId, stop: { tripId } },
    data: {
      title: body.title.trim(),
      location: body.location ?? null,
      startsAt: toNullableDate(body.startsAt),
      endsAt: toNullableDate(body.endsAt),
      bookingReference: body.bookingReference ?? null,
      description: body.description ?? null,
      latitude: body.latitude,
      longitude: body.longitude,
    },
  });
  if (count === 0) {
    return null;
  }
  const activity = await database.activity.findFirst({
    where: { id: activityId, stop: { tripId } },
    select: activitySelect,
  });
  return activity === null ? null : toActivityView(activity);
}

export async function deleteActivity(database: Database, tripId: string, activityId: string): Promise<boolean> {
  const { count } = await database.activity.deleteMany({ where: { id: activityId, stop: { tripId } } });
  return count > 0;
}

export async function createAccommodation(database: Database, stopId: string, body: AccommodationBody) {
  const accommodation = await database.accommodation.create({
    data: {
      stopId,
      name: body.name.trim(),
      address: body.address ?? null,
      checkInAt: toNullableDate(body.checkInAt),
      checkOutAt: toNullableDate(body.checkOutAt),
      bookingReference: body.bookingReference ?? null,
      latitude: body.latitude,
      longitude: body.longitude,
    },
    select: accommodationSelect,
  });
  return toAccommodationView(accommodation);
}

export async function updateAccommodation(
  database: Database,
  tripId: string,
  accommodationId: string,
  body: AccommodationBody,
) {
  const { count } = await database.accommodation.updateMany({
    where: { id: accommodationId, stop: { tripId } },
    data: {
      name: body.name.trim(),
      address: body.address ?? null,
      checkInAt: toNullableDate(body.checkInAt),
      checkOutAt: toNullableDate(body.checkOutAt),
      bookingReference: body.bookingReference ?? null,
      latitude: body.latitude,
      longitude: body.longitude,
    },
  });
  if (count === 0) {
    return null;
  }
  const accommodation = await database.accommodation.findFirst({
    where: { id: accommodationId, stop: { tripId } },
    select: accommodationSelect,
  });
  return accommodation === null ? null : toAccommodationView(accommodation);
}

export async function deleteAccommodation(database: Database, tripId: string, accommodationId: string): Promise<boolean> {
  const { count } = await database.accommodation.deleteMany({
    where: { id: accommodationId, stop: { tripId } },
  });
  return count > 0;
}
