import { apiBaseUrl } from "./api-client";

const profilePath = "/profile";
const loginPath = "/login";
const networkErrorMessage = "Impossible de joindre le serveur. Réessayez.";
const fallbackErrorMessage = "Une erreur est survenue. Réessayez.";
const unauthorizedStatus = 401;

type ProfilePayload = {
  displayName: string;
  bio: string;
  homeCountry: string;
  preferredLanguage: string;
  preferenceIds: string[];
};
type SaveResult = { ok: true } | { ok: false; status: number; message: string };

export function initProfileForm(): void {
  const form = document.getElementById("profile-form");
  if (!(form instanceof HTMLFormElement)) {
    return;
  }

  form.addEventListener("change", () => setText("[data-selected-count]", String(countSelected(form))));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) {
      return;
    }

    setBusy(form, true);
    setErrorMessage(form, undefined);
    setSaved(form, false);
    const result = await saveProfile(readPayload(form));

    if (result.ok) {
      showSavedProfile(form);
      setBusy(form, false);
      return;
    }
    if (result.status === unauthorizedStatus) {
      window.location.assign(loginPath);
      return;
    }
    setErrorMessage(form, result.message);
    setBusy(form, false);
  });
}

function showSavedProfile(form: HTMLFormElement): void {
  const displayName = String(new FormData(form).get("displayName") ?? "").trim();
  setSaved(form, true);
  setText("[data-profile-name]", displayName);
  setText("[data-profile-initial]", displayName.charAt(0).toUpperCase());
}

function countSelected(form: HTMLFormElement): number {
  return form.querySelectorAll<HTMLInputElement>('input[name="preferenceIds"]:checked').length;
}

function setText(selector: string, text: string): void {
  const element = document.querySelector<HTMLElement>(selector);
  if (element) {
    element.textContent = text;
  }
}

function readPayload(form: HTMLFormElement): ProfilePayload {
  const data = new FormData(form);
  return {
    displayName: String(data.get("displayName") ?? ""),
    bio: String(data.get("bio") ?? ""),
    homeCountry: String(data.get("homeCountry") ?? ""),
    preferredLanguage: String(data.get("preferredLanguage") ?? "fr"),
    preferenceIds: data.getAll("preferenceIds").map(String),
  };
}

async function saveProfile(payload: ProfilePayload): Promise<SaveResult> {
  try {
    const response = await fetch(`${apiBaseUrl}${profilePath}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (response.ok) {
      return { ok: true };
    }
    const body: unknown = await response.json().catch(() => undefined);
    return { ok: false, status: response.status, message: isErrorBody(body) ? body.error : fallbackErrorMessage };
  } catch {
    return { ok: false, status: 0, message: networkErrorMessage };
  }
}

function isErrorBody(body: unknown): body is { error: string } {
  return typeof body === "object" && body !== null && "error" in body && typeof body.error === "string";
}

function setBusy(form: HTMLFormElement, busy: boolean): void {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (button) {
    button.disabled = busy;
    button.setAttribute("aria-busy", String(busy));
  }
}

function setErrorMessage(form: HTMLFormElement, message: string | undefined): void {
  const container = form.querySelector<HTMLElement>("[data-form-error]");
  const text = form.querySelector<HTMLElement>("[data-form-error-text]");
  if (container && text) {
    text.textContent = message ?? "";
    container.hidden = message === undefined;
  }
}

function setSaved(form: HTMLFormElement, saved: boolean): void {
  const status = form.querySelector<HTMLElement>("[data-form-success]");
  if (status) {
    status.hidden = !saved;
  }
}
