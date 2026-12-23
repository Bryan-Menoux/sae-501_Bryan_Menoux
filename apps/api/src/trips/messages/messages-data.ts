import type { Prisma } from '../../../generated/prisma/client.js';
import type { Database } from '../../db.js';
import { toNullableIsoString } from '../shared/trip-values.js';
import { findActiveRole } from '../trip/member-data.js';
import { toImagePath } from '../trip/trip-data.js';
import { groupKey } from './messages.schemas.js';

const messagesPerPage = 50;
const neverRead = new Date(0);

const personSelect = { id: true, displayName: true, avatar: { select: { userId: true } } } satisfies Prisma.UserSelect;
const pairSelect = { id: true, firstUserId: true, secondUserId: true } satisfies Prisma.DirectConversationSelect;

const messageSelect = {
  id: true,
  content: true,
  authorId: true,
  createdAt: true,
  updatedAt: true,
  author: { select: personSelect },
  conversation: { select: pairSelect },
} satisfies Prisma.MessageSelect;

const startedConversationSelect = {
  ...pairSelect,
  firstUser: { select: personSelect },
  secondUser: { select: personSelect },
  messages: { select: messageSelect, orderBy: { createdAt: 'desc' }, take: 1 },
} satisfies Prisma.DirectConversationSelect;

type Person = Prisma.UserGetPayload<{ select: typeof personSelect }>;
type Pair = Prisma.DirectConversationGetPayload<{ select: typeof pairSelect }>;
export type MessageRow = Prisma.MessageGetPayload<{ select: typeof messageSelect }>;
type StartedConversation = Prisma.DirectConversationGetPayload<{ select: typeof startedConversationSelect }>;

export type Conversation = { kind: 'group' } | { kind: 'direct'; id: string | null; recipientId: string | null };

export function toMessageView(message: MessageRow) {
  return {
    id: message.id,
    content: message.content,
    authorId: message.authorId,
    authorName: message.author?.displayName ?? null,
    authorPhotoPath: toPhotoPath(message.author),
    createdAt: message.createdAt.toISOString(),
    updatedAt: toNullableIsoString(message.updatedAt),
  };
}

function toPhotoPath(person: Person | null): string | null {
  return person?.avatar ? `/profile/${person.id}/avatar` : null;
}

function toPair(userId: string, otherUserId: string) {
  return userId < otherUserId
    ? { firstUserId: userId, secondUserId: otherUserId }
    : { firstUserId: otherUserId, secondUserId: userId };
}

function withParticipant(userId: string): Prisma.DirectConversationWhereInput {
  return { OR: [{ firstUserId: userId }, { secondUserId: userId }] };
}

function withDeletedAccount(userId: string): Prisma.DirectConversationWhereInput {
  return {
    OR: [
      { firstUserId: userId, secondUserId: null },
      { firstUserId: null, secondUserId: userId },
    ],
  };
}

export async function findConversation(database: Database, tripId: string, userId: string, key: string): Promise<Conversation | null> {
  if (key === groupKey) {
    return { kind: 'group' };
  }
  if (key === userId) {
    return null;
  }
  const [started, role, orphan] = await Promise.all([
    database.directConversation.findUnique({
      where: { tripId_firstUserId_secondUserId: { tripId, ...toPair(userId, key) } },
      select: { id: true },
    }),
    findActiveRole(database, tripId, key),
    database.directConversation.findFirst({ where: { id: key, tripId, ...withDeletedAccount(userId) }, select: { id: true } }),
  ]);
  const id = started?.id ?? orphan?.id ?? null;
  return id === null && role === null ? null : { kind: 'direct', id, recipientId: role === null ? null : key };
}

export async function listConversations(database: Database, tripId: string, userId: string) {
  const [group, memberships, started, unreadCounts] = await Promise.all([
    database.trip.findUniqueOrThrow({
      where: { id: tripId },
      select: {
        title: true,
        avatar: { select: { updatedAt: true } },
        messages: { where: { conversationId: null }, select: messageSelect, orderBy: { createdAt: 'desc' }, take: 1 },
      },
    }),
    database.tripMembership.findMany({
      where: { tripId, leftAt: null, userId: { not: userId } },
      select: { user: { select: personSelect } },
      orderBy: { joinedAt: 'asc' },
    }),
    database.directConversation.findMany({
      where: { tripId, ...withParticipant(userId), messages: { some: {} } },
      select: startedConversationSelect,
    }),
    countUnreadByConversation(database, tripId, userId),
  ]);

  const describe = (key: string, person: Person | null, canWrite: boolean, conversation?: StartedConversation) => ({
    key,
    name: person?.displayName ?? null,
    photoPath: toPhotoPath(person),
    canWrite,
    ...describeActivity(conversation?.messages, unreadCounts.get(conversation?.id ?? '')),
  });
  const startedByKey = new Map(started.map((conversation) => [otherPerson(conversation, userId)?.id ?? conversation.id, conversation]));
  const active = memberships.map(({ user }) => describe(user.id, user, true, startedByKey.get(user.id)));
  const activeKeys = new Set(active.map(({ key }) => key));
  const closed = [...startedByKey]
    .filter(([key]) => !activeKeys.has(key))
    .map(([key, conversation]) => describe(key, otherPerson(conversation, userId), false, conversation));

  return [
    {
      key: groupKey,
      name: group.title,
      photoPath: toImagePath(tripId, 'avatar', group.avatar),
      canWrite: true,
      ...describeActivity(group.messages, unreadCounts.get(groupKey)),
    },
    ...active.sort(byLatestMessage),
    ...closed.sort(byLatestMessage),
  ];
}

function otherPerson(conversation: StartedConversation, userId: string): Person | null {
  return conversation.firstUserId === userId ? conversation.secondUser : conversation.firstUser;
}

function describeActivity([lastMessage]: MessageRow[] = [], unreadCount = 0) {
  return { lastMessage: lastMessage ? toMessageView(lastMessage) : null, unreadCount };
}

type WithLastMessage = { lastMessage: { createdAt: string } | null };

function byLatestMessage(first: WithLastMessage, second: WithLastMessage): number {
  return (second.lastMessage?.createdAt ?? '').localeCompare(first.lastMessage?.createdAt ?? '');
}

export async function countUnreadMessages(database: Database, tripId: string, userId: string): Promise<number> {
  const counts = await countUnreadByConversation(database, tripId, userId);
  return [...counts.values()].reduce((total, count) => total + count, 0);
}

async function countUnreadByConversation(database: Database, tripId: string, userId: string): Promise<Map<string, number>> {
  const [membership, directs] = await Promise.all([
    database.tripMembership.findUniqueOrThrow({
      where: { tripId_userId: { tripId, userId } },
      select: { joinedAt: true, groupReadAt: true },
    }),
    database.directConversation.findMany({
      where: { tripId, ...withParticipant(userId) },
      select: { id: true, firstUserId: true, firstReadAt: true, secondReadAt: true },
    }),
  ]);
  const unreadGroup = { conversationId: null, createdAt: { gt: membership.groupReadAt ?? membership.joinedAt } };
  const unreadDirects = directs.map((direct) => {
    const readAt = direct.firstUserId === userId ? direct.firstReadAt : direct.secondReadAt;
    return { conversationId: direct.id, createdAt: { gt: readAt ?? neverRead } };
  });
  const counts = await database.message.groupBy({
    by: ['conversationId'],
    where: { tripId, AND: [writtenByOthers(userId), { OR: [unreadGroup, ...unreadDirects] }] },
    _count: true,
  });
  return new Map(counts.map(({ conversationId, _count }) => [conversationId ?? groupKey, _count]));
}

function writtenByOthers(userId: string): Prisma.MessageWhereInput {
  return { OR: [{ authorId: null }, { authorId: { not: userId } }] };
}

export async function markAsRead(database: Database, tripId: string, userId: string, conversation: Conversation): Promise<void> {
  const now = new Date();
  if (conversation.kind === 'group') {
    await database.tripMembership.update({ where: { tripId_userId: { tripId, userId } }, data: { groupReadAt: now } });
    return;
  }
  if (conversation.id !== null) {
    await database.$transaction([
      database.directConversation.updateMany({ where: { id: conversation.id, firstUserId: userId }, data: { firstReadAt: now } }),
      database.directConversation.updateMany({ where: { id: conversation.id, secondUserId: userId }, data: { secondReadAt: now } }),
    ]);
  }
}

export async function listMessages(database: Database, tripId: string, conversation: Conversation, before: string | undefined) {
  if (conversation.kind === 'direct' && conversation.id === null) {
    return { messages: [], hasMore: false };
  }
  const latestFirst = await database.message.findMany({
    where: {
      tripId,
      conversationId: conversation.kind === 'group' ? null : conversation.id,
      ...(before === undefined ? {} : { createdAt: { lt: new Date(before) } }),
    },
    select: messageSelect,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: messagesPerPage + 1,
  });
  return {
    messages: latestFirst.slice(0, messagesPerPage).reverse().map(toMessageView),
    hasMore: latestFirst.length > messagesPerPage,
  };
}

export async function createMessage(
  database: Database,
  tripId: string,
  authorId: string,
  conversation: Conversation,
  content: string,
): Promise<MessageRow | null> {
  const message = { tripId, authorId, content: content.trim() };
  if (conversation.kind === 'group') {
    return database.message.create({ data: message, select: messageSelect });
  }
  if (conversation.recipientId === null) {
    return null;
  }
  const conversationId = await openConversation(database, tripId, authorId, conversation.recipientId);
  return database.message.create({ data: { ...message, conversationId }, select: messageSelect });
}

async function openConversation(database: Database, tripId: string, userId: string, otherUserId: string): Promise<string> {
  const pair = { tripId, ...toPair(userId, otherUserId) };
  await database.directConversation.createMany({ data: pair, skipDuplicates: true });
  const { id } = await database.directConversation.findUniqueOrThrow({
    where: { tripId_firstUserId_secondUserId: pair },
    select: { id: true },
  });
  return id;
}

export function findOwnMessage(database: Database, tripId: string, messageId: string, authorId: string): Promise<MessageRow | null> {
  return database.message.findFirst({ where: { id: messageId, tripId, authorId }, select: messageSelect });
}

export async function updateOwnMessage(
  database: Database,
  tripId: string,
  messageId: string,
  authorId: string,
  content: string,
): Promise<MessageRow | null> {
  await database.message.updateMany({
    where: { id: messageId, tripId, authorId },
    data: { content: content.trim(), updatedAt: new Date() },
  });
  return findOwnMessage(database, tripId, messageId, authorId);
}

export async function deleteOwnMessage(database: Database, tripId: string, messageId: string, authorId: string): Promise<void> {
  await database.message.deleteMany({ where: { id: messageId, tripId, authorId } });
}

export async function listRecipients(database: Database, tripId: string, pair: Pair | null) {
  const memberships = await database.tripMembership.findMany({
    where: { tripId, leftAt: null, ...(pair && { OR: [{ userId: pair.firstUserId ?? '' }, { userId: pair.secondUserId ?? '' }] }) },
    select: { userId: true },
  });
  return memberships.map(({ userId }) => ({ userId, conversationKey: pair === null ? groupKey : otherUserKey(pair, userId) }));
}

function otherUserKey(pair: Pair, userId: string): string {
  return (pair.firstUserId === userId ? pair.secondUserId : pair.firstUserId) ?? pair.id;
}

export function deleteUnreadableConversations(database: Database, userId: string) {
  return database.directConversation.deleteMany({ where: withDeletedAccount(userId) });
}
