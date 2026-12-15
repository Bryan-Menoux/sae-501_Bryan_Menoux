import { apiBaseUrl } from "./api-client";

const loginPath = "/login";

export function initLogoutButton(): void {
  const button = document.querySelector<HTMLButtonElement>("[data-logout]");
  button?.addEventListener("click", async () => {
    await fetch(`${apiBaseUrl}/auth/logout`, { method: "POST", credentials: "include" });
    window.location.assign(loginPath);
  });
}
