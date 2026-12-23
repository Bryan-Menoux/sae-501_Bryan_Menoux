import { apiBaseUrl, isErrorBody } from "./api-client";
import { askConfirmation, showFailure } from "./dialogs";

const loginPath = "/login";
const networkErrorMessage = "Impossible de joindre le serveur. Réessayez.";
const fallbackErrorMessage = "Une erreur est survenue. Réessayez.";
const invalidFieldsMessage = "Vérifiez les champs saisis.";
const missingPlaceMessage = "Choisissez un lieu dans la liste ou sur la carte.";
const unauthorizedStatus = 401;
const idPlaceholder = ":id";

export type ApiResult<T = unknown> = { ok: true; data: T } | { ok: false; status: number; message: string };

export async function callApi<T = unknown>(path: string, method: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      credentials: "include",
      ...(body === undefined ? {} : toRequestBody(body)),
    });
    const data = await response.json().catch(() => undefined);
    if (response.ok) {
      return { ok: true, data };
    }
    if (response.status === unauthorizedStatus) {
      window.location.assign(loginPath);
    }
    return { ok: false, status: response.status, message: toMessage(data) };
  } catch {
    return { ok: false, status: 0, message: networkErrorMessage };
  }
}

function toRequestBody(body: unknown): RequestInit {
  if (body instanceof FormData) {
    return { body };
  }
  return { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } };
}

function toMessage(data: unknown): string {
  if (!isErrorBody(data)) {
    return fallbackErrorMessage;
  }
  return data.error === "Bad Request" ? invalidFieldsMessage : data.error;
}

export function initApiForms(): void {
  document.addEventListener("submit", (event) => {
    if (event.target instanceof HTMLFormElement && event.target.dataset.api !== undefined) {
      event.preventDefault();
      void submitForm(event.target);
    }
  });
  document.addEventListener("change", (event) => {
    const isField = event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement;
    const form = isField ? event.target.form : null;
    if (form?.dataset.autoSubmit !== undefined) {
      form.requestSubmit();
    }
  });
  document.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("button[data-action]") : null;
    if (button) {
      void runAction(button);
    }
  });
}

async function submitForm(form: HTMLFormElement): Promise<void> {
  if (form.querySelector<HTMLInputElement>('input[name="latitude"]')?.value === "") {
    showError(form, missingPlaceMessage);
    form.querySelector<HTMLInputElement>("[data-place-query]")?.focus();
    return;
  }
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!(await isConfirmed(form, button))) {
    return;
  }
  setBusy(button, true);
  showError(form, undefined);
  const parent = await createParent(form);
  const result = parent.ok ? await sendForm(form) : parent;
  if (result.ok) {
    finish(form.dataset.redirect?.replace(idPlaceholder, readCreatedId(result.data)));
    return;
  }
  setBusy(button, false);
  showError(form, result.message);
}

async function isConfirmed(source: HTMLElement, button: HTMLElement | null): Promise<boolean> {
  const { confirm: title, confirmDetail: detail, confirmAction, method } = source.dataset;
  if (title === undefined) {
    return true;
  }
  return askConfirmation({ title, detail, action: confirmAction ?? button?.textContent?.trim() ?? "Confirmer", isDestructive: method === "DELETE" });
}

function sendForm(form: HTMLFormElement): Promise<ApiResult> {
  const { api = "", method = "POST" } = form.dataset;
  const isCleared = form.querySelector<HTMLSelectElement>("select[data-delete-when-empty]")?.value === "";
  return isCleared ? callApi(api, "DELETE") : callApi(api, method, readBody(form));
}

async function createParent(form: HTMLFormElement): Promise<ApiResult> {
  const { api = "", parentApi, parentBody = "{}" } = form.dataset;
  if (parentApi === undefined) {
    return { ok: true, data: undefined };
  }
  const result = await callApi(parentApi, "POST", JSON.parse(parentBody));
  if (result.ok) {
    form.dataset.api = api.replace(idPlaceholder, readCreatedId(result.data));
    delete form.dataset.parentApi;
  }
  return result;
}

function readCreatedId(data: unknown): string {
  const [created] = typeof data === "object" && data !== null ? Object.values(data) : [];
  return typeof created === "object" && created !== null && "id" in created ? String(created.id) : "";
}

async function runAction(button: HTMLButtonElement): Promise<void> {
  const { action = "", method = "POST", body, redirect } = button.dataset;
  if (!(await isConfirmed(button, button))) {
    return;
  }
  setBusy(button, true);
  const result = await callApi(action, method, body === undefined ? undefined : JSON.parse(body));
  if (result.ok) {
    finish(redirect);
    return;
  }
  setBusy(button, false);
  showFailure(result.message);
}

export function finish(redirect?: string): void {
  if (redirect) {
    window.location.assign(redirect);
    return;
  }
  sessionStorage.setItem("reloadedAfterSaving", "");
  window.location.reload();
}

type Body = Record<string, unknown>;

function readBody(form: HTMLFormElement): Body {
  const body: Body = {};
  for (const field of form.elements) {
    const isField = field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement;
    const isUnchosenRadio = field instanceof HTMLInputElement && field.type === "radio" && !field.checked;
    if (isField && field.name !== "" && field.type !== "file" && !isUnchosenRadio) {
      addField(body, field);
    }
  }
  return body;
}

function addField(body: Body, field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): void {
  const { name, value, dataset } = field;
  const checked = field instanceof HTMLInputElement && field.checked;
  switch (dataset.type) {
    case "array": {
      const current = body[name];
      const values = Array.isArray(current) ? current : [];
      body[name] = checked ? [...values, value] : values;
      return;
    }
    case "boolean":
      body[name] = checked;
      return;
    case "number":
      body[name] = value === "" ? null : Number(value);
      return;
    case "datetime":
      body[name] = value === "" ? null : new Date(value).toISOString();
      return;
    case "nullable":
      body[name] = value === "" ? null : value;
      return;
    case "link": {
      const [key, id] = value.split(":");
      if (key && id) {
        body[key] = id;
      }
      return;
    }
    default:
      body[name] = value;
  }
}

export function setBusy(button: HTMLButtonElement | null, busy: boolean): void {
  if (button) {
    button.disabled = busy;
    button.setAttribute("aria-busy", String(busy));
  }
}

export function showError(form: HTMLFormElement, message: string | undefined): void {
  const container = form.querySelector<HTMLElement>("[data-form-error]");
  const text = form.querySelector<HTMLElement>("[data-form-error-text]");
  if (container && text) {
    text.textContent = message ?? "";
    container.hidden = message === undefined;
  }
}

export function fillLocalDates(): void {
  document.querySelectorAll<HTMLInputElement>("input[data-datetime]").forEach((input) => {
    const value = input.dataset.datetime;
    if (value) {
      const date = new Date(value);
      input.value = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }
  });
}
