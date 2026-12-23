import type { roleLabels } from "./format";
import { serverApiBaseUrl } from "../scripts/api-client";
import { readSessionCookie } from "./current-user";

export type TripRole = keyof typeof roleLabels;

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

export function canOrganize(trip: Trip): boolean {
  return trip.role !== "MEMBER";
}
