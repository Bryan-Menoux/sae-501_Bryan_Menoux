import type { Prisma } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import type { TaskCreateBody, TaskUpdateBody } from './planning.schemas.js';

function taskSelect(tripId: string) {
  return {
    id: true,
    title: true,
    isDone: true,
    stopId: true,
    creatorId: true,
    privateOwnerId: true,
    createdAt: true,
    assignees: {
      where: { user: { memberships: { some: { tripId, leftAt: null } } } },
      select: { userId: true },
    },
  } as const;
}

type TaskRow = Prisma.TaskGetPayload<{ select: ReturnType<typeof taskSelect> }>;

function toTaskView(task: TaskRow) {
  return {
    id: task.id,
    title: task.title,
    isDone: task.isDone,
    stopId: task.stopId,
    isPrivate: task.privateOwnerId !== null,
    creatorId: task.creatorId,
    assigneeIds: task.assignees.map((assignee) => assignee.userId),
    createdAt: task.createdAt.toISOString(),
  };
}

function visibleTasksWhere(tripId: string, userId: string) {
  return {
    tripId,
    OR: [{ privateOwnerId: null }, { privateOwnerId: userId }],
  };
}

export async function allAreActiveMembers(database: Database, tripId: string, userIds: string[]): Promise<boolean> {
  const uniqueUserIds = [...new Set(userIds)];
  const count = await database.tripMembership.count({
    where: { tripId, userId: { in: uniqueUserIds }, leftAt: null },
  });
  return count === uniqueUserIds.length;
}

export async function listVisibleTasks(database: Database, tripId: string, userId: string) {
  const tasks = await database.task.findMany({
    where: visibleTasksWhere(tripId, userId),
    select: taskSelect(tripId),
    orderBy: { createdAt: 'asc' },
  });
  return tasks.map(toTaskView);
}

export async function findVisibleTask(database: Database, tripId: string, userId: string, taskId: string) {
  const task = await database.task.findFirst({
    where: { id: taskId, ...visibleTasksWhere(tripId, userId) },
    select: { id: true, privateOwnerId: true },
  });
  return task === null ? null : { id: task.id, isPrivate: task.privateOwnerId !== null };
}

export async function createTask(database: Database, tripId: string, userId: string, body: TaskCreateBody) {
  const task = await database.task.create({
    data: {
      tripId,
      title: body.title.trim(),
      stopId: body.stopId ?? null,
      creatorId: userId,
      privateOwnerId: body.isPrivate === true ? userId : null,
      assignees: { create: (body.assigneeIds ?? []).map((assigneeId) => ({ userId: assigneeId })) },
    },
    select: taskSelect(tripId),
  });
  return toTaskView(task);
}

export async function updateTask(database: Database, tripId: string, taskId: string, body: TaskUpdateBody) {
  const task = await database.task.update({
    where: { id: taskId },
    data: {
      ...(body.title === undefined ? {} : { title: body.title.trim() }),
      ...(body.isDone === undefined ? {} : { isDone: body.isDone }),
      ...(body.stopId === undefined ? {} : { stopId: body.stopId }),
      ...(body.assigneeIds === undefined
        ? {}
        : { assignees: { deleteMany: {}, create: body.assigneeIds.map((userId) => ({ userId })) } }),
    },
    select: taskSelect(tripId),
  });
  return toTaskView(task);
}

export async function deleteVisibleTask(database: Database, tripId: string, userId: string, taskId: string) {
  const { count } = await database.task.deleteMany({
    where: { id: taskId, ...visibleTasksWhere(tripId, userId) },
  });
  return count > 0;
}
