export const apiBaseUrl = import.meta.env.PUBLIC_API_URL ?? "/api";
export const serverApiBaseUrl = import.meta.env.PUBLIC_API_URL ?? "http://localhost:3000";

export function isErrorBody(body: unknown): body is { error: string } {
  return typeof body === "object" && body !== null && "error" in body && typeof body.error === "string";
}
