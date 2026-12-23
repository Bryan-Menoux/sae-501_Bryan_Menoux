import { Type } from 'typebox';
import { dateTimeSchema, nullableStringSchema, requiredTextSchema, uuidSchema } from '../shared/trip-schemas.js';

export const groupKey = 'group';
const messageMaxLength = 2000;

const messageSchema = Type.Object({
  id: Type.String(),
  content: Type.String(),
  authorId: nullableStringSchema,
  authorName: nullableStringSchema,
  authorPhotoPath: nullableStringSchema,
  createdAt: Type.String(),
  updatedAt: nullableStringSchema,
});

export const conversationListSchema = Type.Object({
  conversations: Type.Array(
    Type.Object({
      key: Type.String(),
      name: nullableStringSchema,
      photoPath: nullableStringSchema,
      canWrite: Type.Boolean(),
      lastMessage: Type.Union([messageSchema, Type.Null()]),
      unreadCount: Type.Integer(),
    }),
  ),
});

export const messageListSchema = Type.Object({ messages: Type.Array(messageSchema), hasMore: Type.Boolean() });
export const messageResponseSchema = Type.Object({ message: messageSchema });
export const messageListQuerySchema = Type.Object({ before: Type.Optional(dateTimeSchema) });
export const messageBodySchema = Type.Object({ content: requiredTextSchema(messageMaxLength) });

export const tripMessageParamsSchema = Type.Object({ tripId: uuidSchema, messageId: uuidSchema });
export const tripConversationParamsSchema = Type.Object({
  tripId: uuidSchema,
  conversationKey: Type.Union([Type.Literal(groupKey), uuidSchema]),
});
