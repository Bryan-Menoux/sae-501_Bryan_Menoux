import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { FastifyBaseLogger } from 'fastify';
import { errorSchema } from '../auth/auth.schemas.js';
import type { Database } from '../db.js';
import { profileSchema, publicProfileSchema, updateProfileBodySchema, userIdParamsSchema } from './profile.schemas.js';
import { countKnownPreferences, findProfile, findPublicProfile, saveProfile } from './profile-data.js';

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

export const profileRoutes: FastifyPluginAsyncTypebox<ProfileRoutesOptions> = async (app, { database }) => {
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

function serverErrorBody(log: FastifyBaseLogger, message: string, error: unknown): { error: string } {
  log.error(error);
  return { error: message };
}
