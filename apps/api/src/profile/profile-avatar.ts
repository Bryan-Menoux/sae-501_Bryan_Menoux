import sharp from 'sharp';
import type { Database } from '../db.js';

export const avatarMaxBytes = 2 * 1024 * 1024;

const avatarSizePx = 256;
const avatarQuality = 80;
const avatarMimeType = 'image/webp';
const acceptedFormats = new Set(['jpeg', 'png', 'webp']);

export class UnsupportedImageError extends Error {}

export async function optimizeAvatar(input: Buffer): Promise<Buffer> {
  const format = await detectFormat(input);
  if (!acceptedFormats.has(format)) {
    throw new UnsupportedImageError();
  }
  return sharp(input)
    .rotate()
    .resize(avatarSizePx, avatarSizePx, { fit: 'cover' })
    .webp({ quality: avatarQuality })
    .toBuffer();
}

export async function saveAvatar(database: Database, userId: string, image: Buffer): Promise<void> {
  const content = new Uint8Array(image);
  await database.userAvatar.upsert({
    where: { userId },
    create: { userId, content, mimeType: avatarMimeType },
    update: { content, mimeType: avatarMimeType },
  });
}

export function findAvatar(database: Database, userId: string): Promise<{ content: Uint8Array; mimeType: string } | null> {
  return database.userAvatar.findUnique({
    where: { userId },
    select: { content: true, mimeType: true },
  });
}

async function detectFormat(input: Buffer): Promise<string> {
  try {
    const metadata = await sharp(input).metadata();
    return metadata.format ?? '';
  } catch {
    throw new UnsupportedImageError();
  }
}
