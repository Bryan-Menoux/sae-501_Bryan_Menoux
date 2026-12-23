import sharp from 'sharp';
import type { Database } from '../db.js';

const imageQuality = 80;
const imageMimeType = 'image/webp';
const acceptedFormats = new Set(['jpeg', 'png', 'webp']);
const megabyte = 1024 * 1024;

type StoredImage = { content: Uint8Array; mimeType: string };
type ImageData = { content: Uint8Array<ArrayBuffer>; mimeType: string };

export type ProfileImageKind = {
  name: 'avatar' | 'banner';
  width: number;
  height: number;
  maxBytes: number;
  save: (database: Database, userId: string, image: ImageData) => Promise<unknown>;
  find: (database: Database, userId: string) => Promise<StoredImage | null>;
};

export class UnsupportedImageError extends Error {}

export const profileImageKinds: ProfileImageKind[] = [
  {
    name: 'avatar',
    width: 256,
    height: 256,
    maxBytes: 2 * megabyte,
    save: (database, userId, image) =>
      database.userAvatar.upsert({ where: { userId }, create: { userId, ...image }, update: image }),
    find: (database, userId) =>
      database.userAvatar.findUnique({ where: { userId }, select: { content: true, mimeType: true } }),
  },
  {
    name: 'banner',
    width: 1600,
    height: 600,
    maxBytes: 5 * megabyte,
    save: (database, userId, image) =>
      database.userBanner.upsert({ where: { userId }, create: { userId, ...image }, update: image }),
    find: (database, userId) =>
      database.userBanner.findUnique({ where: { userId }, select: { content: true, mimeType: true } }),
  },
];

export async function storeImage(database: Database, userId: string, kind: ProfileImageKind, input: Buffer): Promise<void> {
  const format = await detectFormat(input);
  if (!acceptedFormats.has(format)) {
    throw new UnsupportedImageError();
  }
  const optimized = await sharp(input)
    .rotate()
    .resize(kind.width, kind.height, { fit: 'cover' })
    .webp({ quality: imageQuality })
    .toBuffer();
  await kind.save(database, userId, { content: new Uint8Array(optimized), mimeType: imageMimeType });
}

async function detectFormat(input: Buffer): Promise<string> {
  try {
    const metadata = await sharp(input).metadata();
    return metadata.format ?? '';
  } catch {
    throw new UnsupportedImageError();
  }
}
