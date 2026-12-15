import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { FastifyBaseLogger } from 'fastify';
import { errorSchema } from '../auth/auth.schemas.js';
import type { Database } from '../db.js';
import multipart from '@fastify/multipart';
import {
  avatarImageSchema,
  avatarUploadedSchema,
  profileSchema,
  publicProfileSchema,
  updateProfileBodySchema,
  userIdParamsSchema,
} from './profile.schemas.js';
import { countKnownPreferences, findProfile, findPublicProfile, saveProfile } from './profile-data.js';
import { UnsupportedImageError, avatarMaxBytes, findAvatar, optimizeAvatar, saveAvatar } from './profile-avatar.js';

type ProfileRoutesOptions = {
  database: Database;
};

const notLoggedInMessage = 'Vous devez être connecté.';
const accountMissingMessage = 'Ce compte n’existe plus. Reconnectez-vous.';
const displayNameRequiredMessage = 'Le nom affiché est obligatoire.';
const unknownPreferenceMessage = 'Une préférence sélectionnée est inconnue.';
const loadErrorMessage = 'Impossible de charger le profil.';
const userNotFoundMessage = 'Utilisateur introuvable.';
const saveErrorMessage = 'Impossible d’enregistrer le profil.';
const avatarFormMessage = 'Envoyez l’image en multipart/form-data.';
const missingAvatarMessage = 'Aucune image envoyée.';
const unsupportedImageMessage = 'Format non pris en charge. Utilisez JPEG, PNG ou WebP.';
const avatarTooLargeMessage = 'L’image dépasse 2 Mo.';
const saveAvatarErrorMessage = 'Impossible d’enregistrer l’image.';
const avatarNotFoundMessage = 'Aucun avatar pour ce profil.';

export const profileRoutes: FastifyPluginAsyncTypebox<ProfileRoutesOptions> = async (app, { database }) => {
  await app.register(multipart, { limits: { fileSize: avatarMaxBytes, files: 1 } });

  app.put(
    '/avatar',
    {
      schema: {
        response: {
          200: avatarUploadedSchema,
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
        return reply.code(400).send({ error: avatarFormMessage });
      }
      try {
        const file = await request.file();
        if (file === undefined) {
          return reply.code(400).send({ error: missingAvatarMessage });
        }
        const content = await optimizeAvatar(await file.toBuffer());
        await saveAvatar(database, userId, content);
        return reply.send({ hasAvatar: true });
      } catch (error) {
        if (error instanceof UnsupportedImageError) {
          return reply.code(400).send({ error: unsupportedImageMessage });
        }
        if (isFileTooLargeError(error)) {
          return reply.code(413).send({ error: avatarTooLargeMessage });
        }
        return reply.code(500).send(serverErrorBody(request.log, saveAvatarErrorMessage, error));
      }
    },
  );

  app.get(
    '/:id/avatar',
    {
      schema: {
        params: userIdParamsSchema,
        response: {
          200: avatarImageSchema,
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
        const avatar = await findAvatar(database, request.params.id);
        if (avatar === null) {
          return reply.code(404).send({ error: avatarNotFoundMessage });
        }
        reply.header('Content-Type', avatar.mimeType).header('Cache-Control', 'private, no-cache');
        return reply.send(Buffer.from(avatar.content));
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, loadErrorMessage, error));
      }
    },
  );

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
      const { preferenceIds, preferredLanguage } = request.body;
      const bio = request.body.bio.trim() || null;
      const homeCountry = request.body.homeCountry.trim().toUpperCase() || null;
      try {
        const knownCount = await countKnownPreferences(database, preferenceIds);
        if (knownCount !== preferenceIds.length) {
          return reply.code(400).send({ error: unknownPreferenceMessage });
        }
        await saveProfile(database, userId, { displayName, bio, homeCountry, preferredLanguage, preferenceIds });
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
