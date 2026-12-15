import { Type } from 'typebox';

const emailMaxLength = 254;
const registerPasswordMinLength = 8;

const emailSchema = Type.String({ format: 'email', maxLength: emailMaxLength });

export const registerBodySchema = Type.Object({
  displayName: Type.String({ minLength: 1 }),
  email: emailSchema,
  password: Type.String({ minLength: registerPasswordMinLength }),
});

export const loginBodySchema = Type.Object({
  email: emailSchema,
  password: Type.String({ minLength: 1 }),
});

const publicUserSchema = Type.Object({
  id: Type.String(),
  displayName: Type.String(),
  email: Type.String(),
});

export const errorSchema = Type.Object({
  error: Type.String(),
});

export const messageSchema = Type.Object({
  message: Type.String(),
});

export const userMessageSchema = Type.Object({
  message: Type.String(),
  user: publicUserSchema,
});

export const currentUserSchema = Type.Object({
  user: publicUserSchema,
});
