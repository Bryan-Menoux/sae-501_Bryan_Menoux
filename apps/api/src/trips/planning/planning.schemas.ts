import { Type, type Static } from 'typebox';
import { nullableStringSchema, requiredTextSchema, uuidSchema } from '../shared/trip-schemas.js';

const titleMaxLength = 200;
const maxAssigneeCount = 50;

const sharedModes = [Type.Literal('GROUP'), Type.Literal('EACH')] as const;
const taskModeSchema = Type.Union([...sharedModes, Type.Literal('PRIVATE')]);

export const taskSchema = Type.Object({
  id: Type.String(),
  title: Type.String(),
  mode: taskModeSchema,
  isDone: Type.Boolean(),
  stopId: nullableStringSchema,
  creatorId: nullableStringSchema,
  assigneeIds: Type.Array(Type.String()),
  concernedIds: Type.Array(Type.String()),
  doneIds: Type.Array(Type.String()),
  createdAt: Type.String(),
  updatedAt: Type.String(),
});

export const taskListSchema = Type.Object({ tasks: Type.Array(taskSchema) });
export const taskResponseSchema = Type.Object({ task: taskSchema });

const assigneeIdsSchema = Type.Array(uuidSchema, { maxItems: maxAssigneeCount, uniqueItems: true });

export const taskCreateBodySchema = Type.Object({
  title: requiredTextSchema(titleMaxLength),
  stopId: Type.Optional(Type.Union([uuidSchema, Type.Null()])),
  assigneeIds: Type.Optional(assigneeIdsSchema),
  mode: Type.Optional(taskModeSchema),
});

export const taskUpdateBodySchema = Type.Object({
  title: Type.Optional(requiredTextSchema(titleMaxLength)),
  isDone: Type.Optional(Type.Boolean()),
  mode: Type.Optional(Type.Union([...sharedModes])),
  stopId: Type.Optional(Type.Union([uuidSchema, Type.Null()])),
  assigneeIds: Type.Optional(assigneeIdsSchema),
});

export const tripTaskParamsSchema = Type.Object({ tripId: uuidSchema, taskId: uuidSchema });

export type TaskMode = Static<typeof taskModeSchema>;
export type TaskCreateBody = Static<typeof taskCreateBodySchema>;
export type TaskUpdateBody = Static<typeof taskUpdateBodySchema>;
