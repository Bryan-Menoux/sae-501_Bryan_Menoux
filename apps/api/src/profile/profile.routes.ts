import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { FastifyBaseLogger } from 'fastify';
import { errorSchema } from '../auth/auth.schemas.js';
import { verifyPassword } from '../auth/password.js';
import { sessionCookieName } from '../auth/session.js';
import type { Database } from '../db.js';
import { deleteUnreadableConversations } from '../trips/messages/messages-data.js';
import { Type } from 'typebox';
import multipart from '@fastify/multipart';
import {
  cropSchema,
  deleteAccountBodySchema,
  imageSchema,
  imageUploadedSchema,
  profileSchema,
  publicProfileSchema,
  updateProfileBodySchema,
  userIdParamsSchema,
} from './profile.schemas.js';
import { countKnownPreferences, findProfile, findPublicProfile, saveProfile } from './profile-data.js';
import { UnsupportedImageError, findOriginal, imageMaxBytes, profileImageKinds, recropImage, storeImage } from './profile-images.js';

type ProfileRoutesOptions = {
  database: Database;
};

const notLoggedInMessage = 'Vous devez être connecté.';
const accountMissingMessage = 'Ce compte n’existe plus. Reconnectez-vous.';
const displayNameRequiredMessage = 'Le nom affiché est obligatoire.';
const unknownPreferenceMessage = 'Une préférence sélectionnée est inconnue.';
const deleteAccountRateLimit = { max: 10, timeWindow: '15 minutes' };
const wrongPasswordMessage = 'Mot de passe incorrect.';
const ownedTripsMessage = 'Transférez ou supprimez d’abord les voyages dont vous êtes propriétaire.';
const deleteErrorMessage = 'Impossible de supprimer le compte.';
const loadErrorMessage = 'Impossible de charger le profil.';
const userNotFoundMessage = 'Utilisateur introuvable.';
const saveErrorMessage = 'Impossible d’enregistrer le profil.';
const imageFormMessage = 'Envoyez l’image en multipart/form-data.';
const missingImageMessage = 'Aucune image envoyée.';
const unsupportedImageMessage = 'Format non pris en charge. Utilisez JPEG, PNG ou WebP.';
const imageTooLargeMessage = `L’image dépasse ${imageMaxBytes / (1024 * 1024)} Mo.`;
const saveImageErrorMessage = 'Impossible d’enregistrer l’image.';
const imageNotFoundMessage = 'Aucune image pour ce profil.';

export const profileRoutes: FastifyPluginAsyncTypebox<ProfileRoutesOptions> = async (app, { database }) => {
  await app.register(multipart, { limits: { files: 1 } });

  for (const kind of profileImageKinds) {
    app.put(
      `/${kind.name}`,
      {
        schema: {
          querystring: cropSchema,
          response: {
            200: imageUploadedSchema,
            400: errorSchema,
            401: errorSchema,
            413: errorSchema,
            500: errorSchema,
          },
        },
      },
      async (request, reply) => {
        const userId = request.session.userId;
        if (userId === undefined) {
          return reply.code(401).send({ error: notLoggedInMessage });
        }
        if (!request.isMultipart()) {
          return reply.code(400).send({ error: imageFormMessage });
        }
        try {
          const file = await request.file({ limits: { fileSize: imageMaxBytes } });
          if (file === undefined) {
            return reply.code(400).send({ error: missingImageMessage });
          }
          await storeImage(database, userId, kind, await file.toBuffer(), request.query);
          return reply.send({ uploaded: true });
        } catch (error) {
          if (error instanceof UnsupportedImageError) {
            return reply.code(400).send({ error: unsupportedImageMessage });
          }
          if (isFileTooLargeError(error)) {
            return reply.code(413).send({ error: imageTooLargeMessage });
          }
          return reply.code(500).send(serverErrorBody(request.log, saveImageErrorMessage, error));
        }
      },
    );

    app.patch(
      `/${kind.name}`,
      {
        schema: {
          body: cropSchema,
          response: { 200: imageUploadedSchema, 401: errorSchema, 404: errorSchema, 500: errorSchema },
        },
      },
      async (request, reply) => {
        const userId = request.session.userId;
        if (userId === undefined) {
          return reply.code(401).send({ error: notLoggedInMessage });
        }
        try {
          if (!(await recropImage(database, userId, kind, request.body))) {
            return reply.code(404).send({ error: imageNotFoundMessage });
          }
          return reply.send({ uploaded: true });
        } catch (error) {
          return reply.code(500).send(serverErrorBody(request.log, saveImageErrorMessage, error));
        }
      },
    );

    app.get(
      `/${kind.name}/original`,
      { schema: { response: { 200: imageSchema, 401: errorSchema, 404: errorSchema, 500: errorSchema } } },
      async (request, reply) => {
        const userId = request.session.userId;
        if (userId === undefined) {
          return reply.code(401).send({ error: notLoggedInMessage });
        }
        try {
          const original = await findOriginal(database, userId, kind);
          if (original === null) {
            return reply.code(404).send({ error: imageNotFoundMessage });
          }
          reply.header('Content-Type', original.mimeType).header('Cache-Control', 'private, no-store');
          return reply.send(original.content);
        } catch (error) {
          return reply.code(500).send(serverErrorBody(request.log, loadErrorMessage, error));
        }
      },
    );

    app.get(
      `/${kind.name}/crop`,
      { schema: { response: { 200: cropSchema, 401: errorSchema, 404: errorSchema, 500: errorSchema } } },
      async (request, reply) => {
        const userId = request.session.userId;
        if (userId === undefined) {
          return reply.code(401).send({ error: notLoggedInMessage });
        }
        try {
          const original = await findOriginal(database, userId, kind);
          return original === null ? reply.code(404).send({ error: imageNotFoundMessage }) : reply.send(original.crop);
        } catch (error) {
          return reply.code(500).send(serverErrorBody(request.log, loadErrorMessage, error));
        }
      },
    );

    app.get(
      `/:id/${kind.name}`,
      {
        schema: {
          params: userIdParamsSchema,
          response: {
            200: imageSchema,
            401: errorSchema,
            404: errorSchema,
            500: errorSchema,
          },
        },
      },
      async (request, reply) => {
        if (request.session.userId === undefined) {
          return reply.code(401).send({ error: notLoggedInMessage });
        }
        try {
          const image = await kind.find(database, request.params.id);
          if (image === null) {
            return reply.code(404).send({ error: imageNotFoundMessage });
          }
          reply.header('Content-Type', image.mimeType).header('Cache-Control', 'private, no-cache');
          return reply.send(Buffer.from(image.content));
        } catch (error) {
          return reply.code(500).send(serverErrorBody(request.log, loadErrorMessage, error));
        }
      },
    );
  }

  app.get(
    '/',
    {
      schema: {
        response: {
          200: profileSchema,
          401: errorSchema,
          500: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = request.session.userId;
      if (userId === undefined) {
        return reply.code(401).send({ error: notLoggedInMessage });
      }
      try {
        const profile = await findProfile(database, userId);
        if (profile === null) {
          await request.session.destroy();
          return reply.code(401).send({ error: accountMissingMessage });
        }
        return reply.send(profile);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, loadErrorMessage, error));
      }
    },
  );

  app.get(
    '/:id',
    {
      schema: {
        params: userIdParamsSchema,
        response: {
          200: publicProfileSchema,
          401: errorSchema,
          404: errorSchema,
          500: errorSchema,
        },
      },
    },
    async (request, reply) => {
      if (request.session.userId === undefined) {
        return reply.code(401).send({ error: notLoggedInMessage });
      }
      try {
        const profile = await findPublicProfile(database, request.params.id);
        if (profile === null) {
          return reply.code(404).send({ error: userNotFoundMessage });
        }
        return reply.send(profile);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, loadErrorMessage, error));
      }
    },
  );

  app.delete(
    '/',
    {
      config: { rateLimit: deleteAccountRateLimit },
      schema: {
        body: deleteAccountBodySchema,
        response: { 204: Type.Null(), 401: errorSchema, 403: errorSchema, 409: errorSchema, 500: errorSchema },
      },
    },
    async (request, reply) => {
      const userId = request.session.userId;
      if (userId === undefined) {
        return reply.code(401).send({ error: notLoggedInMessage });
      }
      try {
        const account = await database.user.findUnique({
          where: { id: userId },
          select: { passwordHash: true, _count: { select: { ownedTrips: true } } },
        });
        if (account === null || !(await verifyPassword(request.body.password, account.passwordHash))) {
          return reply.code(403).send({ error: wrongPasswordMessage });
        }
        if (account._count.ownedTrips > 0) {
          return reply.code(409).send({ error: ownedTripsMessage });
        }
        await database.$transaction([deleteUnreadableConversations(database, userId), database.user.delete({ where: { id: userId } })]);
        await request.session.destroy();
        reply.clearCookie(sessionCookieName, { path: '/' });
        return reply.code(204).send(null);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, deleteErrorMessage, error));
      }
    },
  );

  app.put(
    '/',
    {
      schema: {
        body: updateProfileBodySchema,
        response: {
          200: profileSchema,
          400: errorSchema,
          401: errorSchema,
          500: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = request.session.userId;
      if (userId === undefined) {
        return reply.code(401).send({ error: notLoggedInMessage });
      }
      const displayName = request.body.displayName.trim();
      if (displayName === '') {
        return reply.code(400).send({ error: displayNameRequiredMessage });
      }
      const { preferenceIds } = request.body;
      const bio = request.body.bio.trim() || null;
      const homeCountry = request.body.homeCountry.trim().toUpperCase() || null;
      try {
        const knownCount = await countKnownPreferences(database, preferenceIds);
        if (knownCount !== preferenceIds.length) {
          return reply.code(400).send({ error: unknownPreferenceMessage });
        }
        await saveProfile(database, userId, { displayName, bio, homeCountry, preferenceIds });
        const profile = await findProfile(database, userId);
        if (profile === null) {
          await request.session.destroy();
          return reply.code(401).send({ error: accountMissingMessage });
        }
        return reply.send(profile);
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, saveErrorMessage, error));
      }
    },
  );
};

function isFileTooLargeError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'FST_REQ_FILE_TOO_LARGE';
}

function serverErrorBody(log: FastifyBaseLogger, message: string, error: unknown): { error: string } {
  log.error(error);
  return { error: message };
}
