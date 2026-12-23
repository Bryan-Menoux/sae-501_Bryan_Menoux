import type { Prisma } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import type { TaskCreateBody, TaskMode, TaskUpdateBody } from './planning.schemas.js';

const taskSelect = {
  id: true,
  title: true,
  isDone: true,
  isPerPerson: true,
  stopId: true,
  creatorId: true,
  privateOwnerId: true,
  createdAt: true,
  updatedAt: true,
  assignees: { select: { userId: true } },
  completions: { select: { userId: true } },
  trip: { select: { memberships: { where: { leftAt: null }, select: { userId: true } } } },
} as const;

type TaskRow = Prisma.TaskGetPayload<{ select: typeof taskSelect }>;
type TaskView = ReturnType<typeof toTaskView>;

function toTaskView(task: TaskRow) {
  const mode = toMode(task);
  const activeIds = task.trip.memberships.map((member) => member.userId);
  const assigneeIds = keepActive(task.assignees, activeIds);
  const concernsEveryone = mode === 'EACH' && task.assignees.length === 0;
  const concernedIds = concernsEveryone ? activeIds : assigneeIds;
  const doneIds = mode === 'EACH' ? keepActive(task.completions, concernedIds) : [];
  return {
    id: task.id,
    title: task.title,
    mode,
    isDone: mode === 'EACH' ? concernedIds.length > 0 && doneIds.length === concernedIds.length : task.isDone,
    stopId: task.stopId,
    creatorId: task.creatorId,
    assigneeIds,
    concernedIds,
    doneIds,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

function toMode(task: TaskRow): TaskMode {
  if (task.privateOwnerId !== null) {
    return 'PRIVATE';
  }
  return task.isPerPerson ? 'EACH' : 'GROUP';
}

function keepActive(people: { userId: string }[], activeIds: string[]): string[] {
  return people.map((person) => person.userId).filter((userId) => activeIds.includes(userId));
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
    select: taskSelect,
    orderBy: { createdAt: 'asc' },
  });
  return tasks.map(toTaskView);
}

export async function findVisibleTask(database: Database, tripId: string, userId: string, taskId: string): Promise<TaskView | null> {
  const task = await database.task.findFirst({
    where: { id: taskId, ...visibleTasksWhere(tripId, userId) },
    select: taskSelect,
  });
  return task === null ? null : toTaskView(task);
}

export async function createTask(database: Database, tripId: string, userId: string, body: TaskCreateBody) {
  const isPrivate = body.mode === 'PRIVATE';
  const assigneeIds = isPrivate ? [] : (body.assigneeIds ?? []);
  const task = await database.task.create({
    data: {
      tripId,
      title: body.title.trim(),
      stopId: body.stopId ?? null,
      creatorId: userId,
      isPerPerson: body.mode === 'EACH',
      privateOwnerId: isPrivate ? userId : null,
      assignees: { create: assigneeIds.map((assigneeId) => ({ userId: assigneeId })) },
    },
    select: taskSelect,
  });
  return toTaskView(task);
}

function changesContent({ title, stopId, mode, assigneeIds }: TaskUpdateBody): boolean {
  return [title, stopId, mode, assigneeIds].some((value) => value !== undefined);
}

export async function updateTask(database: Database, task: TaskView, userId: string, body: TaskUpdateBody) {
  const updated = await database.task.update({
    where: { id: task.id },
    data: {
      ...(changesContent(body) ? { updatedAt: new Date() } : {}),
      ...(body.title === undefined ? {} : { title: body.title.trim() }),
      ...(body.stopId === undefined ? {} : { stopId: body.stopId }),
      ...(body.isDone === undefined ? {} : toCompletionData(task, userId, body.isDone)),
      ...(task.mode === 'PRIVATE' ? {} : toSharingData(body)),
    },
    select: taskSelect,
  });
  return toTaskView(updated);
}

function toCompletionData(task: TaskView, userId: string, isDone: boolean) {
  if (task.mode !== 'EACH') {
    return { isDone };
  }
  return {
    completions: isDone
      ? { createMany: { data: [{ userId }], skipDuplicates: true } }
      : { deleteMany: { userId } },
  };
}

function toSharingData({ mode, assigneeIds }: TaskUpdateBody) {
  return {
    ...(mode === undefined ? {} : { isPerPerson: mode === 'EACH' }),
    ...(assigneeIds === undefined ? {} : { assignees: { deleteMany: {}, create: assigneeIds.map((userId) => ({ userId })) } }),
  };
}

export async function deleteVisibleTask(database: Database, tripId: string, userId: string, taskId: string) {
  const { count } = await database.task.deleteMany({
    where: { id: taskId, ...visibleTasksWhere(tripId, userId) },
  });
  return count > 0;
}
