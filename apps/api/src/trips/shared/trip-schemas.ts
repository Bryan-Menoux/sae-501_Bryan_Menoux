import { Type } from 'typebox';
import { errorSchema } from '../../auth/auth.schemas.js';

const maxAmountEur = 9999999999.99;

export const uuidSchema = Type.String({ format: 'uuid' });
export const tripRoleSchema = Type.Union([Type.Literal('OWNER'), Type.Literal('ADMIN'), Type.Literal('MEMBER')]);
export const dateTimeSchema = Type.String({ format: 'date-time' });
export const nullableStringSchema = Type.Union([Type.String(), Type.Null()]);
export const nullableDateTimeSchema = Type.Union([dateTimeSchema, Type.Null()]);
export const latitudeSchema = Type.Number({ minimum: -90, maximum: 90 });
export const longitudeSchema = Type.Number({ minimum: -180, maximum: 180 });
export const amountSchema = Type.Number({ minimum: 0, maximum: maxAmountEur });
export const nullableAmountSchema = Type.Union([amountSchema, Type.Null()]);

export function requiredTextSchema(maxLength: number) {
  return Type.String({ maxLength, pattern: '\\S' });
}

export function nullableTextSchema(maxLength: number) {
  return Type.Union([Type.String({ maxLength }), Type.Null()]);
}

export const tripIdParamsSchema = Type.Object({ tripId: uuidSchema });

export const tripCommonResponses = {
  204: Type.Null(),
  400: errorSchema,
  401: errorSchema,
  403: errorSchema,
  404: errorSchema,
  409: errorSchema,
  500: errorSchema,
};
