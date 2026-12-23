import { apiBaseUrl, isErrorBody } from "./api-client";

const loginPath = "/login";
const networkErrorMessage = "Impossible de joindre le serveur. Réessayez.";
const fallbackErrorMessage = "Impossible d’envoyer l’image. Réessayez.";
const unauthorizedStatus = 401;
const uploadedMessage = "Image mise à jour.";
const imageNames = ["avatar", "banner"] as const;

type ImageName = (typeof imageNames)[number];
type UploadResult = { ok: true } | { ok: false; status: number; message: string };

export function initImageUploads(): void {
  imageNames.forEach(initImageUpload);
}

function initImageUpload(name: ImageName): void {
  const input = document.getElementById(name);
  if (!(input instanceof HTMLInputElement)) {
    return;
  }

  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    input.disabled = true;
    setStatus(name, undefined);
    const result = await uploadImage(input.dataset.uploadUrl ?? "", name, file);
    input.disabled = false;
    input.value = "";

    if (result.ok) {
      showImage(name, `${input.dataset.imageUrl}?v=${Date.now()}`);
      setStatus(name, uploadedMessage);
      return;
    }
    if (result.status === unauthorizedStatus) {
      window.location.assign(loginPath);
      return;
    }
    setStatus(name, result.message);
  });
}

async function uploadImage(path: string, name: ImageName, file: File): Promise<UploadResult> {
  const body = new FormData();
  body.append(name, file);
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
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

function showImage(name: ImageName, url: string): void {
  document.querySelectorAll<HTMLElement>(`[data-${name}-frame]`).forEach((frame) => {
    const image = document.createElement("img");
    image.src = url;
    image.alt = "";
    image.className = "size-full object-cover";
    frame.replaceChildren(image);
  });
}

function setStatus(name: ImageName, message: string | undefined): void {
  const status = document.querySelector<HTMLElement>(`[data-${name}-status]`);
  if (status) {
    status.textContent = message ?? "";
    status.hidden = message === undefined;
  }
}
