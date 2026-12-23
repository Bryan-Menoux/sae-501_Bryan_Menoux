import { Type } from 'typebox';
import { errorSchema } from '../../auth/auth.schemas.js';

export const uuidSchema = Type.String({ format: 'uuid' });
export const tripRoleSchema = Type.Union([Type.Literal('OWNER'), Type.Literal('ADMIN'), Type.Literal('MEMBER')]);
export const dateTimeSchema = Type.String({ format: 'date-time' });
export const nullableStringSchema = Type.Union([Type.String(), Type.Null()]);
export const nullableDateTimeSchema = Type.Union([dateTimeSchema, Type.Null()]);

export function nullableTextSchema(maxLength: number) {
  return Type.Union([Type.String({ maxLength }), Type.Null()]);
}

export const tripIdParamsSchema = Type.Object({ tripId: uuidSchema });

export const tripCommonResponses = {
  400: errorSchema,
  401: errorSchema,
  404: errorSchema,
  500: errorSchema,
};
