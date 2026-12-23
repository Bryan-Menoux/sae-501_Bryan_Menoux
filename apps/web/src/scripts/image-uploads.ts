import { callApi, setBusy, type ApiResult } from "./api-forms";
import { apiBaseUrl } from "./api-client";
import { findImageCropper, type Crop, type ImageCropper, type ImageName } from "./image-cropper";

const unreadableImageMessage = "Impossible d’ouvrir cette image. Choisissez un fichier JPEG, PNG ou WebP.";
const uploadedMessage = "Image mise à jour.";
const imageNames: ImageName[] = ["avatar", "banner"];
const centeredCrop: Crop = { x: 0.5, y: 0.5, zoom: 1 };
const uploadMaxBytes = 10 * 1024 * 1024;
const reducedMaxSide = 3000;
const reducedType = "image/jpeg";
const reducedQuality = 0.9;

export function initImageUploads(): void {
  const cropper = findImageCropper();
  if (cropper) {
    imageNames.forEach((name) => initImageUpload(name, cropper));
  }
}

function initImageUpload(name: ImageName, cropper: ImageCropper): void {
  const input = document.getElementById(name);
  const recropButton = document.querySelector<HTMLButtonElement>(`[data-recrop="${name}"]`);
  if (!(input instanceof HTMLInputElement) || !recropButton) {
    return;
  }
  const { uploadUrl = "", imageUrl = "" } = input.dataset;

  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    input.disabled = true;
    await uploadImage(file, name, uploadUrl, imageUrl, cropper);
    input.value = "";
    input.disabled = false;
    recropButton.hidden = document.querySelector(`[data-${name}-frame] img`) === null;
  });
  recropButton.addEventListener("click", async () => {
    setBusy(recropButton, true);
    await recropImage(name, uploadUrl, imageUrl, cropper);
    setBusy(recropButton, false);
  });
}

async function uploadImage(file: File, name: ImageName, uploadUrl: string, imageUrl: string, cropper: ImageCropper): Promise<void> {
  const localUrl = URL.createObjectURL(file);
  const crop = await chooseCrop(cropper, name, localUrl, centeredCrop);
  URL.revokeObjectURL(localUrl);
  if (!crop) {
    return;
  }
  const body = new FormData();
  body.append(name, await reduceImage(file), name);
  const query = new URLSearchParams(Object.entries(crop).map(([key, value]) => [key, String(value)]));
  showResult(await callApi(`${uploadUrl}?${query}`, "PUT", body), name, imageUrl);
}

async function recropImage(name: ImageName, uploadUrl: string, imageUrl: string, cropper: ImageCropper): Promise<void> {
  const current = await callApi<Crop>(`${uploadUrl}/crop`, "GET");
  if (!current.ok) {
    setStatus(name, current.message);
    return;
  }
  const crop = await chooseCrop(cropper, name, `${apiBaseUrl}${uploadUrl}/original`, current.data);
  if (crop) {
    showResult(await callApi(uploadUrl, "PATCH", crop), name, imageUrl);
  }
}

async function chooseCrop(cropper: ImageCropper, name: ImageName, url: string, crop: Crop): Promise<Crop | null> {
  setStatus(name, undefined);
  try {
    return await cropper.choose(url, name, crop);
  } catch {
    setStatus(name, unreadableImageMessage);
    return null;
  }
}

async function reduceImage(file: File): Promise<Blob> {
  if (file.size <= uploadMaxBytes) {
    return file;
  }
  const image = await createImageBitmap(file);
  const scale = Math.min(1, reducedMaxSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? file), reducedType, reducedQuality));
}

function showResult(result: ApiResult, name: ImageName, imageUrl: string): void {
  if (result.ok) {
    showImage(name, `${imageUrl}?v=${Date.now()}`);
  }
  setStatus(name, result.ok ? uploadedMessage : result.message);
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
