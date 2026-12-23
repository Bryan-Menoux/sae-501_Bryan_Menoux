import { serverApiBaseUrl } from "../scripts/api-client";

export type CurrentUser = { id: string; displayName: string; email: string };

const mePath = "/auth/me";
const sessionCookieName = "sid";
const unavailableMessage = "Impossible de vérifier la connexion.";

export async function getCurrentUser(request: Request): Promise<CurrentUser | null> {
  const response = await fetch(`${serverApiBaseUrl}${mePath}`, {
    headers: { cookie: readSessionCookie(request) },
  });
  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new Error(unavailableMessage);
  }
  const body: { user: CurrentUser } = await response.json();
  return body.user;
}

export function readSessionCookie(request: Request): string {
  const cookies = request.headers.get("cookie")?.split(";") ?? [];
  const sessionCookie = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(`${sessionCookieName}=`));
  return sessionCookie ?? "";
}
