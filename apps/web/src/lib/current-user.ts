import { apiBaseUrl } from "../scripts/api-client";

export type CurrentUser = { id: string; displayName: string; email: string };

const mePath = "/auth/me";
const unavailableMessage = "Impossible de vérifier la connexion.";

export async function getCurrentUser(request: Request): Promise<CurrentUser | null> {
  const response = await fetch(`${apiBaseUrl}${mePath}`, {
    headers: { cookie: request.headers.get("cookie") ?? "" },
  });
  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new Error(unavailableMessage);
  }
  const body: unknown = await response.json();
  if (!isCurrentUserBody(body)) {
    throw new Error(unavailableMessage);
  }
  return body.user;
}

function isCurrentUserBody(body: unknown): body is { user: CurrentUser } {
  return typeof body === "object" && body !== null && "user" in body && isCurrentUser(body.user);
}

function isCurrentUser(value: unknown): value is CurrentUser {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "displayName" in value &&
    typeof value.displayName === "string" &&
    "email" in value &&
    typeof value.email === "string"
  );
}
