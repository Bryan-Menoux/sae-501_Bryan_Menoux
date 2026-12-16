import { apiBaseUrl, isErrorBody } from "./api-client";

const avatarPath = "/profile/avatar";
const loginPath = "/login";
const networkErrorMessage = "Impossible de joindre le serveur. Réessayez.";
const fallbackErrorMessage = "Impossible d’envoyer la photo. Réessayez.";
const unauthorizedStatus = 401;
const uploadedMessage = "Photo mise à jour.";

type UploadResult = { ok: true } | { ok: false; status: number; message: string };

export function initProfileAvatar(): void {
  const input = document.getElementById("avatar");
  if (!(input instanceof HTMLInputElement)) {
    return;
  }

  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    input.disabled = true;
    setStatus(undefined);
    const result = await uploadAvatar(file);
    input.disabled = false;
    input.value = "";

    if (result.ok) {
      showAvatar(`${apiBaseUrl}/profile/${input.dataset.userId ?? ""}/avatar?v=${Date.now()}`);
      setStatus(uploadedMessage);
      return;
    }
    if (result.status === unauthorizedStatus) {
      window.location.assign(loginPath);
      return;
    }
    setStatus(result.message);
  });
}

async function uploadAvatar(file: File): Promise<UploadResult> {
  const body = new FormData();
  body.append("avatar", file);
  try {
    const response = await fetch(`${apiBaseUrl}${avatarPath}`, {
      method: "PUT",
      credentials: "include",
      body,
    });
    if (response.ok) {
      return { ok: true };
    }
    const data: unknown = await response.json().catch(() => undefined);
    return { ok: false, status: response.status, message: isErrorBody(data) ? data.error : fallbackErrorMessage };
  } catch {
    return { ok: false, status: 0, message: networkErrorMessage };
  }
}

function showAvatar(url: string): void {
  document.querySelectorAll<HTMLElement>("[data-avatar-frame]").forEach((frame) => {
    const image = document.createElement("img");
    image.src = url;
    image.alt = "";
    image.className = "size-full object-cover";
    frame.replaceChildren(image);
  });
}

function setStatus(message: string | undefined): void {
  const status = document.querySelector<HTMLElement>("[data-avatar-status]");
  if (status) {
    status.textContent = message ?? "";
    status.hidden = message === undefined;
  }
}
