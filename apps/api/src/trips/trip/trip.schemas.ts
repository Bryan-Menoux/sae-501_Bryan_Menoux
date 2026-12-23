import { Type, type Static } from 'typebox';
import {
  nullableDateTimeSchema,
  nullableStringSchema,
  nullableTextSchema,
  requiredTextSchema,
  tripRoleSchema,
  uuidSchema,
} from '../shared/trip-schemas.js';

const titleMaxLength = 150;
const descriptionMaxLength = 2000;
const invitationTokenMaxLength = 200;

export const tripSummarySchema = Type.Object({
  id: Type.String(),
  title: Type.String(),
  description: nullableStringSchema,
  departureAt: nullableStringSchema,
  createdAt: Type.String(),
  role: tripRoleSchema,
  avatarPath: Type.Union([Type.String(), Type.Null()]),
  bannerPath: Type.Union([Type.String(), Type.Null()]),
  stopNames: Type.Array(Type.String()),
  memberCount: Type.Integer(),
});

export const tripListQuerySchema = Type.Object({
  search: Type.Optional(Type.String({ maxLength: titleMaxLength })),
  page: Type.Optional(Type.Integer({ minimum: 1 })),
});

export const tripListSchema = Type.Object({
  trips: Type.Array(tripSummarySchema),
  page: Type.Integer(),
  pageCount: Type.Integer(),
  total: Type.Integer(),
});

export const tripResponseSchema = Type.Object({
  trip: tripSummarySchema,
});

export const tripDetailResponseSchema = Type.Object({
  trip: tripSummarySchema,
  unreadMessageCount: Type.Integer(),
});

export const tripBodySchema = Type.Object({
  title: requiredTextSchema(titleMaxLength),
  description: Type.Optional(nullableTextSchema(descriptionMaxLength)),
  departureAt: Type.Optional(nullableDateTimeSchema),
});

export type TripBody = Static<typeof tripBodySchema>;

export const memberColorSchema = Type.String({ pattern: '^([1-9]|#[0-9a-f]{6})$' });

export const memberListSchema = Type.Object({
  members: Type.Array(
    Type.Object({
      userId: Type.String(),
      displayName: Type.String(),
      hasAvatar: Type.Boolean(),
      role: tripRoleSchema,
      color: memberColorSchema,
      joinedAt: Type.String(),
    }),
  ),
});

export const tripMemberParamsSchema = Type.Object({
  tripId: uuidSchema,
  userId: uuidSchema,
});

export const invitationCreatedSchema = Type.Object({
  invitation: Type.Object({
    id: Type.String(),
    token: Type.String(),
    expiresAt: Type.String(),
  }),
});

export const invitationListSchema = Type.Object({
  invitations: Type.Array(
    Type.Object({
      id: Type.String(),
      expiresAt: Type.String(),
      createdAt: Type.String(),
    }),
  ),
});

export const invitationParamsSchema = Type.Object({
  tripId: uuidSchema,
  invitationId: uuidSchema,
});

export const acceptInvitationBodySchema = Type.Object({
  token: Type.String({ minLength: 1, maxLength: invitationTokenMaxLength }),
});

export const memberRoleBodySchema = Type.Object({
  role: Type.Union([Type.Literal('ADMIN'), Type.Literal('MEMBER')]),
});

export const memberColorBodySchema = Type.Object({ color: memberColorSchema });

export const ownerBodySchema = Type.Object({ userId: uuidSchema });

export const memberResponseSchema = Type.Object({
  member: Type.Object({ userId: Type.String(), role: tripRoleSchema }),
});

export const excludedListSchema = Type.Object({
  users: Type.Array(Type.Object({ userId: Type.String(), displayName: Type.String() })),
});

export const invitationPreviewSchema = Type.Object({
  invitation: Type.Object({ tripId: Type.String(), title: Type.String(), alreadyMember: Type.Boolean() }),
});
