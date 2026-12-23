import type { proposalLabels, roleLabels, statusLabels, transportLabels } from "./format";
import { serverApiBaseUrl } from "../scripts/api-client";
import { readSessionCookie } from "./current-user";
import { paginate } from "./lists";

export type TripRole = keyof typeof roleLabels;
export type TransportMode = keyof typeof transportLabels;
export type EquipmentStatus = keyof typeof statusLabels;

export type Trip = {
  id: string;
  title: string;
  description: string | null;
  departureAt: string | null;
  createdAt: string;
  role: TripRole;
  avatarPath: string | null;
  bannerPath: string | null;
  stopNames: string[];
  memberCount: number;
};

export type TripPage = { trips: Trip[]; page: number; pageCount: number; total: number };

export type Member = { userId: string; displayName: string; hasAvatar: boolean; role: TripRole; color: string; joinedAt: string };
export type Place = { latitude: number; longitude: number };

export type Activity = Place & {
  id: string;
  title: string;
  location: string | null;
  startsAt: string | null;
  endsAt: string | null;
  bookingReference: string | null;
  description: string | null;
};

export type Accommodation = Place & {
  id: string;
  name: string;
  address: string | null;
  checkInAt: string | null;
  checkOutAt: string | null;
  bookingReference: string | null;
};

export type Stop = Place & {
  id: string;
  position: number;
  name: string;
  arrivalAt: string | null;
  departureAt: string | null;
  activities: Activity[];
  accommodations: Accommodation[];
};

export type Transport = {
  id: string;
  position: number;
  transportMode: TransportMode;
  departureAt: string | null;
  arrivalAt: string | null;
  notes: string | null;
};

export type Segment = { id: string; fromStopId: string; toStopId: string; transports: Transport[] };
export type Itinerary = { stops: Stop[]; segments: Segment[] };

export type Task = {
  id: string;
  title: string;
  isDone: boolean;
  stopId: string | null;
  isPrivate: boolean;
  assigneeIds: string[];
};

export type Suggestion = {
  id: string;
  name: string;
  description: string | null;
  recommendedSolution: string | null;
  location: string | null;
  pricePerPersonEur: number | null;
  stopIds: string[];
};

export type PersonalEquipment = {
  suggested: (Suggestion & { status: EquipmentStatus | null; notes: string | null; actualEur: number | null })[];
  items: { id: string; name: string; status: EquipmentStatus; notes: string | null; removed: boolean }[];
};

export type RentalProposal = {
  id: string;
  stopId: string;
  title: string;
  location: string | null;
  description: string | null;
  status: keyof typeof proposalLabels;
  authorId: string | null;
  authorName: string | null;
};

const unavailableMessage = "Impossible de charger le voyage.";
const absentStatuses = new Set([400, 401, 404]);

export async function fetchFromApi<T>(request: Request, path: string): Promise<T | null> {
  const response = await fetch(`${serverApiBaseUrl}${path}`, { headers: { cookie: readSessionCookie(request) } });
  if (absentStatuses.has(response.status)) {
    return null;
  }
  if (!response.ok) {
    throw new Error(unavailableMessage);
  }
  const body: T = await response.json();
  return body;
}

export async function requireFromApi<T>(request: Request, path: string): Promise<T> {
  const body = await fetchFromApi<T>(request, path);
  if (body === null) {
    throw new Error(unavailableMessage);
  }
  return body;
}

export async function findTrip(request: Request, tripId: string): Promise<Trip | null> {
  const body = await fetchFromApi<{ trip: Trip }>(request, `/trips/${encodeURIComponent(tripId)}`);
  return body && body.trip;
}

const stopsPerPage = 5;

export function findStopPage(index: number): number {
  return Math.floor(index / stopsPerPage) + 1;
}

export function paginateStops<T>(stops: T[], requestedPage: number) {
  return paginate(stops, requestedPage, stopsPerPage);
}

export function toItineraryUrl(tripId: string, page: number): string {
  return `/trips/${tripId}?page=${page}#etapes`;
}

export function canOrganize(trip: Trip): boolean {
  return trip.role !== "MEMBER";
}

export type MapPoint = Place & { name: string; kind: "stop" | "activity" | "accommodation" };

export function toMapPoints(stops: Stop[]): MapPoint[] {
  return stops.flatMap((stop) => [
    { name: stop.name, latitude: stop.latitude, longitude: stop.longitude, kind: "stop" as const },
    ...stop.activities.map((activity) => ({ name: activity.title, latitude: activity.latitude, longitude: activity.longitude, kind: "activity" as const })),
    ...stop.accommodations.map((item) => ({ name: item.name, latitude: item.latitude, longitude: item.longitude, kind: "accommodation" as const })),
  ]);
}
