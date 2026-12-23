import type { ProfileImageKind } from '../../profile/profile-images.js';

const megabyte = 1024 * 1024;

export const tripImageKinds: ProfileImageKind[] = [
  {
    name: 'avatar',
    width: 512,
    height: 512,
    maxBytes: 2 * megabyte,
    save: (database, tripId, image) =>
      database.tripAvatar.upsert({ where: { tripId }, create: { tripId, ...image }, update: image }),
    find: (database, tripId) => database.tripAvatar.findUnique({ where: { tripId }, select: { content: true, mimeType: true } }),
  },
  {
    name: 'banner',
    width: 1600,
    height: 600,
    maxBytes: 5 * megabyte,
    save: (database, tripId, image) =>
      database.tripBanner.upsert({ where: { tripId }, create: { tripId, ...image }, update: image }),
    find: (database, tripId) => database.tripBanner.findUnique({ where: { tripId }, select: { content: true, mimeType: true } }),
  },
];
