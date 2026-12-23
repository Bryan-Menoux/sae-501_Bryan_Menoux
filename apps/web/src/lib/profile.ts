import { serverApiBaseUrl } from "../scripts/api-client";
import { readSessionCookie } from "./current-user";

export type PreferenceOption = { id: string; category: string; label: string };

export type Profile = {
  user: {
    id: string;
    displayName: string;
    email: string;
    createdAt: string;
    bio: string | null;
    homeCountry: string | null;
    hasAvatar: boolean;
    hasBanner: boolean;
  };
  preferences: { options: PreferenceOption[]; selectedIds: string[] };
};

export type PublicProfile = {
  user: {
    id: string;
    displayName: string;
    createdAt: string;
    bio: string | null;
    homeCountry: string | null;
    hasAvatar: boolean;
    hasBanner: boolean;
  };
  preferences: PreferenceOption[];
};

const profilePath = "/profile";
const unavailableMessage = "Impossible de charger le profil.";
const notFoundStatuses = new Set([400, 404]);

export async function getProfile(request: Request): Promise<Profile | null> {
  const response = await fetch(`${serverApiBaseUrl}${profilePath}`, {
    headers: { cookie: readSessionCookie(request) },
  });
  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new Error(unavailableMessage);
  }
  const body: Profile = await response.json();
  return body;
}

export async function getUserProfile(request: Request, userId: string): Promise<PublicProfile | null> {
  const response = await fetch(`${serverApiBaseUrl}${profilePath}/${encodeURIComponent(userId)}`, {
    headers: { cookie: readSessionCookie(request) },
  });
  if (notFoundStatuses.has(response.status)) {
    return null;
  }
  if (!response.ok) {
    throw new Error(unavailableMessage);
  }
  const body: PublicProfile = await response.json();
  return body;
}
