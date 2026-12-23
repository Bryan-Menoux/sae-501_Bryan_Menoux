import { Type } from 'typebox';
import { maxCropZoom } from './profile-images.js';

const displayNameMaxLength = 100;
const bioMaxLength = 280;
const preferenceIdMaxLength = 100;
const maxPreferenceCount = 50;
const countryCodePattern = '^([A-Za-z]{2})?$';

const preferenceOptionSchema = Type.Object({
  id: Type.String(),
  category: Type.String(),
  label: Type.String(),
});

const nullableString = Type.Union([Type.String(), Type.Null()]);

export const imageSchema = Type.Unsafe<Uint8Array>({});

export const cropSchema = Type.Object({
  x: Type.Number({ minimum: 0, maximum: 1 }),
  y: Type.Number({ minimum: 0, maximum: 1 }),
  zoom: Type.Number({ minimum: 1, maximum: maxCropZoom }),
});

export const imageUploadedSchema = Type.Object({
  uploaded: Type.Boolean(),
});

export const userIdParamsSchema = Type.Object({
  id: Type.String({ format: 'uuid' }),
});

export const publicProfileSchema = Type.Object({
  user: Type.Object({
    id: Type.String(),
    displayName: Type.String(),
    createdAt: Type.String(),
    bio: nullableString,
    homeCountry: nullableString,
    hasAvatar: Type.Boolean(),
    hasBanner: Type.Boolean(),
  }),
  preferences: Type.Array(preferenceOptionSchema),
});

export const profileSchema = Type.Object({
  user: Type.Object({
    id: Type.String(),
    displayName: Type.String(),
    email: Type.String(),
    createdAt: Type.String(),
    bio: nullableString,
    homeCountry: nullableString,
    hasAvatar: Type.Boolean(),
    hasBanner: Type.Boolean(),
  }),
  preferences: Type.Object({
    options: Type.Array(preferenceOptionSchema),
    selectedIds: Type.Array(Type.String()),
  }),
});

export const updateProfileBodySchema = Type.Object({
  displayName: Type.String({ maxLength: displayNameMaxLength }),
  bio: Type.String({ maxLength: bioMaxLength }),
  homeCountry: Type.String({ pattern: countryCodePattern }),
  preferenceIds: Type.Array(Type.String({ maxLength: preferenceIdMaxLength }), {
    maxItems: maxPreferenceCount,
    uniqueItems: true,
  }),
});

export const deleteAccountBodySchema = Type.Object({ password: Type.String({ minLength: 1 }) });
