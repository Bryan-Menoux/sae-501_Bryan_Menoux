import { apiBaseUrl } from "./api-client";
const homePath = "/";
const loginPath = "/login";
const networkErrorMessage = "Impossible de joindre le serveur. Réessayez.";
const fallbackErrorMessage = "Une erreur est survenue. Réessayez.";

type Payload = Record<string, string>;
type SubmitResult = { ok: true } | { ok: false; message: string };

export function initLoginForm(): void {
  bindAuthForm("login-form", "/auth/login", () => window.location.assign(homePath));
}

export function initRegisterForm(): void {
  bindAuthForm("register-form", "/auth/register", () => window.location.assign(loginPath));
}

function bindAuthForm(formId: string, endpoint: string, onSuccess: () => void): void {
  const form = document.getElementById(formId);
  if (!(form instanceof HTMLFormElement)) {
    return;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) {
      return;
    }

    setErrorMessage(form, undefined);
    setBusy(form, true);
    const result = await postJson(endpoint, readPayload(form));

    if (result.ok) {
      onSuccess();
      return;
    }
    setErrorMessage(form, result.message);
    setBusy(form, false);
  });
}

function readPayload(form: HTMLFormElement): Payload {
  const payload: Payload = {};
  for (const [key, value] of new FormData(form)) {
    if (typeof value === "string") {
      payload[key] = value;
    }
  }
  return payload;
}

async function postJson(path: string, payload: Payload): Promise<SubmitResult> {
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (response.ok) {
      return { ok: true };
    }
    return { ok: false, message: await readErrorMessage(response) };
  } catch {
    return { ok: false, message: networkErrorMessage };
  }
}

async function readErrorMessage(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => undefined);
  return isErrorBody(body) ? body.error : fallbackErrorMessage;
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
