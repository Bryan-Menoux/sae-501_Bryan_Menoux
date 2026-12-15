import { Type } from 'typebox';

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

export const avatarImageSchema = Type.Unsafe<Uint8Array>({});

export const avatarUploadedSchema = Type.Object({
  hasAvatar: Type.Boolean(),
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
    preferredLanguage: Type.String(),
    hasAvatar: Type.Boolean(),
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
  preferredLanguage: Type.Union([Type.Literal('fr'), Type.Literal('en')]),
  preferenceIds: Type.Array(Type.String({ maxLength: preferenceIdMaxLength }), {
    maxItems: maxPreferenceCount,
    uniqueItems: true,
  }),
});
