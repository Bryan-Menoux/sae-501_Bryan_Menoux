import { imageSelect, imageSourceSelect, type ProfileImageKind } from '../../profile/profile-images.js';

export const tripImageKinds: ProfileImageKind[] = [
  {
    name: 'avatar',
    width: 512,
    height: 512,
    save: (database, tripId, image) =>
      database.tripAvatar.upsert({ where: { tripId }, create: { tripId, ...image }, update: image }),
    find: (database, tripId) => database.tripAvatar.findUnique({ where: { tripId }, select: imageSelect }),
    findSource: (database, tripId) => database.tripAvatar.findUnique({ where: { tripId }, select: imageSourceSelect }),
  },
  {
    name: 'banner',
    width: 1600,
    height: 600,
    save: (database, tripId, image) =>
      database.tripBanner.upsert({ where: { tripId }, create: { tripId, ...image }, update: image }),
    find: (database, tripId) => database.tripBanner.findUnique({ where: { tripId }, select: imageSelect }),
    findSource: (database, tripId) => database.tripBanner.findUnique({ where: { tripId }, select: imageSourceSelect }),
  },
];
