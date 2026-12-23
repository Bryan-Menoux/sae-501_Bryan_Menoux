import sharp from 'sharp';
import type { Database } from '../db.js';

const imageQuality = 80;
const originalQuality = 85;
const originalMaxSide = 3000;
const imageMimeType = 'image/webp';
const acceptedFormats = new Set(['jpeg', 'png', 'webp']);
const megabyte = 1024 * 1024;

export const imageMaxBytes = 10 * megabyte;
export const maxCropZoom = 5;
export const defaultCrop: Crop = { x: 0.5, y: 0.5, zoom: 1 };

export type Crop = { x: number; y: number; zoom: number };
type Size = { width: number; height: number };
type StoredImage = { content: Uint8Array; mimeType: string };
type CropColumns = { cropX: number | null; cropY: number | null; cropZoom: number | null };
type StoredSource = StoredImage & CropColumns & { original: Uint8Array | null };
type ImageData = { content: Uint8Array<ArrayBuffer>; mimeType: string; original: Uint8Array<ArrayBuffer>; cropX: number; cropY: number; cropZoom: number };

export type ProfileImageKind = Size & {
  name: 'avatar' | 'banner';
  save: (database: Database, ownerId: string, image: ImageData) => Promise<unknown>;
  find: (database: Database, ownerId: string) => Promise<StoredImage | null>;
  findSource: (database: Database, ownerId: string) => Promise<StoredSource | null>;
};

export const imageSelect = { content: true, mimeType: true } as const;
export const imageSourceSelect = { ...imageSelect, original: true, cropX: true, cropY: true, cropZoom: true } as const;

export class UnsupportedImageError extends Error {}

export const profileImageKinds: ProfileImageKind[] = [
  {
    name: 'avatar',
    width: 256,
    height: 256,
    save: (database, userId, image) =>
      database.userAvatar.upsert({ where: { userId }, create: { userId, ...image }, update: image }),
    find: (database, userId) => database.userAvatar.findUnique({ where: { userId }, select: imageSelect }),
    findSource: (database, userId) => database.userAvatar.findUnique({ where: { userId }, select: imageSourceSelect }),
  },
  {
    name: 'banner',
    width: 1600,
    height: 600,
    save: (database, userId, image) =>
      database.userBanner.upsert({ where: { userId }, create: { userId, ...image }, update: image }),
    find: (database, userId) => database.userBanner.findUnique({ where: { userId }, select: imageSelect }),
    findSource: (database, userId) => database.userBanner.findUnique({ where: { userId }, select: imageSourceSelect }),
  },
];

export async function storeImage(database: Database, ownerId: string, kind: ProfileImageKind, input: Buffer, crop: Crop): Promise<void> {
  const format = await detectFormat(input);
  if (!acceptedFormats.has(format)) {
    throw new UnsupportedImageError();
  }
  const original = await sharp(input)
    .rotate()
    .resize(originalMaxSide, originalMaxSide, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: originalQuality })
    .toBuffer();
  await saveCrop(database, ownerId, kind, original, crop);
}

export async function findOriginal(database: Database, ownerId: string, kind: ProfileImageKind) {
  const source = await kind.findSource(database, ownerId);
  if (source === null) {
    return null;
  }
  return {
    content: Buffer.from(source.original ?? source.content),
    mimeType: source.mimeType,
    crop: { x: source.cropX ?? defaultCrop.x, y: source.cropY ?? defaultCrop.y, zoom: source.cropZoom ?? defaultCrop.zoom },
  };
}

export async function recropImage(database: Database, ownerId: string, kind: ProfileImageKind, crop: Crop): Promise<boolean> {
  const original = await findOriginal(database, ownerId, kind);
  if (original === null) {
    return false;
  }
  await saveCrop(database, ownerId, kind, original.content, crop);
  return true;
}

async function saveCrop(database: Database, ownerId: string, kind: ProfileImageKind, original: Buffer, crop: Crop): Promise<void> {
  const { width, height } = await sharp(original).metadata();
  const content = await sharp(original)
    .extract(toCropArea({ width, height }, kind, crop))
    .resize(kind.width, kind.height, { fit: 'cover' })
    .webp({ quality: imageQuality })
    .toBuffer();
  await kind.save(database, ownerId, {
    content: new Uint8Array(content),
    mimeType: imageMimeType,
    original: new Uint8Array(original),
    cropX: crop.x,
    cropY: crop.y,
    cropZoom: crop.zoom,
  });
}

function toCropArea(image: Size, output: Size, crop: Crop) {
  const ratio = output.width / output.height;
  const visibleWidth = Math.min(image.width, image.height * ratio) / crop.zoom;
  const width = toLength(visibleWidth, image.width);
  const height = toLength(visibleWidth / ratio, image.height);
  return {
    left: toOffset(crop.x * image.width - width / 2, image.width - width),
    top: toOffset(crop.y * image.height - height / 2, image.height - height),
    width,
    height,
  };
}

function toLength(length: number, max: number): number {
  return Math.min(Math.max(Math.round(length), 1), max);
}

function toOffset(offset: number, max: number): number {
  return Math.min(Math.max(Math.round(offset), 0), max);
}

async function detectFormat(input: Buffer): Promise<string> {
  try {
    const metadata = await sharp(input).metadata();
    return metadata.format ?? '';
  } catch {
    throw new UnsupportedImageError();
  }
}
