import { apiBaseUrl, isErrorBody } from "./api-client";
import { findImageCropper, type ImageCropper, type ImageName } from "./image-cropper";

const loginPath = "/login";
const networkErrorMessage = "Impossible de joindre le serveur. Réessayez.";
const fallbackErrorMessage = "Impossible d’envoyer l’image. Réessayez.";
const unauthorizedStatus = 401;
const unreadableImageMessage = "Impossible d’ouvrir cette image. Choisissez un fichier JPEG, PNG ou WebP.";
const uploadedMessage = "Image mise à jour.";
const imageNames: ImageName[] = ["avatar", "banner"];

type UploadResult = { ok: true } | { ok: false; status: number; message: string };

export function initImageUploads(): void {
  const cropper = findImageCropper();
  if (cropper) {
    imageNames.forEach((name) => initImageUpload(name, cropper));
  }
}

function initImageUpload(name: ImageName, cropper: ImageCropper): void {
  const input = document.getElementById(name);
  if (!(input instanceof HTMLInputElement)) {
    return;
  }

  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    setStatus(name, undefined);
    const image = await cropper.crop(file, name).catch(() => undefined);
    input.value = "";
    if (!image) {
      setStatus(name, image === undefined ? unreadableImageMessage : undefined);
      return;
    }

    input.disabled = true;
    const result = await uploadImage(input.dataset.uploadUrl ?? "", name, image);
    input.disabled = false;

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

async function uploadImage(path: string, name: ImageName, image: Blob): Promise<UploadResult> {
  const body = new FormData();
  body.append(name, image, name);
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
