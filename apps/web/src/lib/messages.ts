import { formatDay } from "./format";

export type Message = {
  id: string;
  content: string;
  authorId: string | null;
  authorName: string | null;
  authorPhotoPath: string | null;
  createdAt: string;
  updatedAt: string | null;
};

export type MessagePage = { messages: Message[]; hasMore: boolean };

export type Conversation = {
  key: string;
  name: string | null;
  photoPath: string | null;
  canWrite: boolean;
  lastMessage: Message | null;
  unreadCount: number;
};

export const groupKey = "group";
export const deletedAccountName = "Compte supprimé";
const groupingDelayMs = 5 * 60 * 1000;

type SentMessage = Pick<Message, "authorId" | "createdAt">;

export function describePlacement(message: SentMessage, previous?: SentMessage, next?: SentMessage) {
  return {
    "message-day-start": previous === undefined || !isSameDay(previous, message),
    "message-group-start": previous === undefined || !belongTogether(previous, message),
    "message-group-end": next === undefined || !belongTogether(message, next),
  };
}

function belongTogether(first: SentMessage, second: SentMessage): boolean {
  const delay = Date.parse(second.createdAt) - Date.parse(first.createdAt);
  return first.authorId === second.authorId && delay <= groupingDelayMs && isSameDay(first, second);
}

function isSameDay(first: SentMessage, second: SentMessage): boolean {
  return formatDay(first.createdAt) === formatDay(second.createdAt);
}

export function describeLastMessage({ key, lastMessage }: Conversation, userId: string): string {
  if (lastMessage === null) {
    return "Aucun message";
  }
  const { authorId, authorName, content } = lastMessage;
  if (authorId === userId) {
    return `Vous : ${content}`;
  }
  return key === groupKey ? `${authorName?.split(" ")[0] ?? deletedAccountName} : ${content}` : content;
}
