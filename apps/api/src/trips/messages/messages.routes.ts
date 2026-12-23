import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { FastifyBaseLogger, FastifyReply } from 'fastify';
import type { Database } from '../../db.js';
import { requireTripAccess, serverErrorBody, type TripRequest } from '../shared/trip-access.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import { findActiveRole } from '../trip/member-data.js';
import { LiveConnections } from './live-connections.js';
import {
  createMessage,
  deleteOwnMessage,
  findConversation,
  findOwnMessage,
  listConversations,
  listMessages,
  listRecipients,
  markAsRead,
  toMessageView,
  updateOwnMessage,
  type Conversation,
  type MessageRow,
} from './messages-data.js';
import {
  conversationListSchema,
  messageBodySchema,
  messageListQuerySchema,
  messageListSchema,
  messageResponseSchema,
  tripConversationParamsSchema,
  tripMessageParamsSchema,
} from './messages.schemas.js';

type MessageRoutesOptions = {
  database: Database;
};

type ConversationRequest = TripRequest & {
  params: { conversationKey: string };
};

type ConversationAccess = {
  userId: string;
  conversation: Conversation;
};

const conversationNotFoundMessage = 'Discussion introuvable.';
const messageNotFoundMessage = 'Message introuvable.';
const recipientGoneMessage = 'Cette personne ne fait plus partie du voyage.';

export const messageRoutes: FastifyPluginAsyncTypebox<MessageRoutesOptions> = async (app, { database }) => {
  const live = new LiveConnections();
  app.addHook('onClose', () => live.stopChecking());

  async function requireConversation(request: ConversationRequest, reply: FastifyReply): Promise<ConversationAccess | undefined> {
    const access = await requireTripAccess(database, request, reply);
    if (access === undefined) {
      return undefined;
    }
    const { tripId, conversationKey } = request.params;
    const conversation = await findConversation(database, tripId, access.userId, conversationKey);
    if (conversation === null) {
      await reply.code(404).send({ error: conversationNotFoundMessage });
      return undefined;
    }
    return { userId: access.userId, conversation };
  }

  function announce(log: FastifyBaseLogger, tripId: string, { conversation }: MessageRow, change: object): void {
    listRecipients(database, tripId, conversation)
      .then((recipients) => recipients.forEach(({ userId, conversationKey }) => live.send(tripId, userId, { conversationKey, ...change })))
      .catch((error: unknown) => log.error(error));
  }

  app.get(
    '/:tripId/conversations',
    { schema: { params: tripIdParamsSchema, response: { 200: conversationListSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        return reply.send({ conversations: await listConversations(database, request.params.tripId, access.userId) });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.get(
    '/:tripId/conversations/:conversationKey/messages',
    {
      schema: {
        params: tripConversationParamsSchema,
        querystring: messageListQuerySchema,
        response: { 200: messageListSchema, ...tripCommonResponses },
      },
    },
    async (request, reply) => {
      try {
        const access = await requireConversation(request, reply);
        if (access === undefined) {
          return reply;
        }
        return reply.send(await listMessages(database, request.params.tripId, access.conversation, request.query.before));
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.post(
    '/:tripId/conversations/:conversationKey/messages',
    { schema: { params: tripConversationParamsSchema, body: messageBodySchema, response: { 201: messageResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId } = request.params;
      try {
        const access = await requireConversation(request, reply);
        if (access === undefined) {
          return reply;
        }
        const message = await createMessage(database, tripId, access.userId, access.conversation, request.body.content);
        if (message === null) {
          return reply.code(409).send({ error: recipientGoneMessage });
        }
        const view = toMessageView(message);
        announce(request.log, tripId, message, { message: view });
        return reply.code(201).send({ message: view });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/conversations/:conversationKey/read',
    { schema: { params: tripConversationParamsSchema, response: tripCommonResponses } },
    async (request, reply) => {
      try {
        const access = await requireConversation(request, reply);
        if (access === undefined) {
          return reply;
        }
        await markAsRead(database, request.params.tripId, access.userId, access.conversation);
        return reply.code(204).send(null);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.put(
    '/:tripId/messages/:messageId',
    { schema: { params: tripMessageParamsSchema, body: messageBodySchema, response: { 200: messageResponseSchema, ...tripCommonResponses } } },
    async (request, reply) => {
      const { tripId, messageId } = request.params;
      try {
        const access = await requireTripAccess(database, request, reply);
        if (access === undefined) {
          return reply;
        }
        const message = await updateOwnMessage(database, tripId, messageId, access.userId, request.body.content);
        if (message === null) {
          return reply.code(404).send({ error: messageNotFoundMessage });
        }
        const view = toMessageView(message);
        announce(request.log, tripId, message, { message: view });
        return reply.send({ message: view });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, error));
      }
    },
  );

  app.delete('/:tripId/messages/:messageId', { schema: { params: tripMessageParamsSchema, response: tripCommonResponses } }, async (request, reply) => {
    const { tripId, messageId } = request.params;
    try {
      const access = await requireTripAccess(database, request, reply);
      if (access === undefined) {
        return reply;
      }
      const message = await findOwnMessage(database, tripId, messageId, access.userId);
      if (message === null) {
        return reply.code(404).send({ error: messageNotFoundMessage });
      }
      await deleteOwnMessage(database, tripId, messageId, access.userId);
      announce(request.log, tripId, message, { deletedMessageId: messageId });
      return reply.code(204).send(null);
    } catch (error) {
      return reply.code(500).send(serverErrorBody(request.log, error));
    }
  });

  app.get(
    '/:tripId/live',
    {
      websocket: true,
      schema: { params: tripIdParamsSchema },
      preHandler: async (request, reply) => {
        try {
          if ((await requireTripAccess(database, request, reply)) === undefined) {
            return reply;
          }
        } catch (error) {
          return reply.code(500).send(serverErrorBody(request.log, error));
        }
      },
    },
    (socket, request) => {
      const { tripId } = request.params;
      const { userId } = request.session;
      if (userId === undefined) {
        socket.close();
        return;
      }
      live.add({
        tripId,
        userId,
        socket,
        isAllowed: async () => {
          await request.session.reload();
          return (await findActiveRole(database, tripId, userId)) !== null;
        },
      });
    },
  );
};
