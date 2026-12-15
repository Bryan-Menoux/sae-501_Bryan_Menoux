import { apiBaseUrl } from "../scripts/api-client";
import { readSessionCookie } from "./current-user";

export type PreferenceOption = { id: string; category: string; label: string };

export type Profile = {
  user: { id: string; displayName: string; email: string; createdAt: string };
  preferences: { options: PreferenceOption[]; selectedIds: string[] };
};

const profilePath = "/profile";
const unavailableMessage = "Impossible de charger le profil.";

export async function getProfile(request: Request): Promise<Profile | null> {
  const response = await fetch(`${apiBaseUrl}${profilePath}`, {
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
