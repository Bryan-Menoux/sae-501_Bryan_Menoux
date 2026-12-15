import { Type } from 'typebox';

const displayNameMaxLength = 100;
const preferenceIdMaxLength = 100;
const maxPreferenceCount = 50;

const preferenceOptionSchema = Type.Object({
  id: Type.String(),
  category: Type.String(),
  label: Type.String(),
});

export const userIdParamsSchema = Type.Object({
  id: Type.String({ format: 'uuid' }),
});

export const publicProfileSchema = Type.Object({
  user: Type.Object({
    id: Type.String(),
    displayName: Type.String(),
    createdAt: Type.String(),
  }),
  preferences: Type.Array(preferenceOptionSchema),
});

export const profileSchema = Type.Object({
  user: Type.Object({
    id: Type.String(),
    displayName: Type.String(),
    email: Type.String(),
    createdAt: Type.String(),
  }),
  preferences: Type.Object({
    options: Type.Array(preferenceOptionSchema),
    selectedIds: Type.Array(Type.String()),
  }),
});

export const updateProfileBodySchema = Type.Object({
  displayName: Type.String({ maxLength: displayNameMaxLength }),
  preferenceIds: Type.Array(Type.String({ maxLength: preferenceIdMaxLength }), {
    maxItems: maxPreferenceCount,
    uniqueItems: true,
  }),
});
