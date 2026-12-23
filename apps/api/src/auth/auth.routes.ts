import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { FastifyBaseLogger } from 'fastify';
import type { Database } from '../db.js';
import {
  currentUserSchema,
  errorSchema,
  loginBodySchema,
  messageSchema,
  registerBodySchema,
  userMessageSchema,
} from './auth.schemas.js';
import { LoginAttempts, attemptWindowMs, tooManyAttemptsMessage } from './login-attempts.js';
import { EmailAlreadyUsedError, createAccount, findAccountByEmail, findAccountById, normalizeEmail } from './user-accounts.js';
import { hashPassword, isWithinBcryptByteLimit, verifyPassword } from './password.js';
import { sessionCookieName } from './session.js';

type AuthRoutesOptions = {
  database: Database;
};

const displayNameRequiredMessage = 'Le nom affiché est obligatoire.';
const passwordTooLongMessage = 'Le mot de passe doit avoir au maximum 72 octets.';
const invalidCredentialsMessage = 'Email ou mot de passe incorrect.';
const notLoggedInMessage = 'Vous devez être connecté.';
const loginRateLimit = { max: 100, timeWindow: attemptWindowMs };
const registerRateLimit = { max: 30, timeWindow: attemptWindowMs };

export const authRoutes: FastifyPluginAsyncTypebox<AuthRoutesOptions> = async (app, { database }) => {
  const loginAttempts = new LoginAttempts();

  app.post(
    '/register',
    {
      config: { rateLimit: registerRateLimit },
      schema: {
        body: registerBodySchema,
        response: {
          201: userMessageSchema,
          400: errorSchema,
          409: errorSchema,
          429: errorSchema,
          500: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const { password } = request.body;
      const displayName = request.body.displayName.trim();
      if (displayName === '') {
        return reply.code(400).send({ error: displayNameRequiredMessage });
      }
      if (!isWithinBcryptByteLimit(password)) {
        return reply.code(400).send({ error: passwordTooLongMessage });
      }
      try {
        const user = await createAccount(database, {
          displayName,
          email: request.body.email,
          passwordHash: await hashPassword(password),
        });
        await request.session.regenerate();
        request.session.userId = user.id;
        return reply.code(201).send({ message: 'Compte créé.', user });
      } catch (error) {
        if (error instanceof EmailAlreadyUsedError) {
          return reply.code(409).send({ error: 'Cet email est déjà utilisé.' });
        }
        return reply.code(500).send(serverErrorBody(request.log, 'Impossible de créer le compte.', error));
      }
    },
  );

  app.post(
    '/login',
    {
      config: { rateLimit: loginRateLimit },
      schema: {
        body: loginBodySchema,
        response: {
          200: userMessageSchema,
          401: errorSchema,
          429: errorSchema,
          500: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const { password } = request.body;
      if (!isWithinBcryptByteLimit(password)) {
        return reply.code(401).send({ error: invalidCredentialsMessage });
      }
      const attemptKey = `${request.ip} ${normalizeEmail(request.body.email)}`;
      const remainingMs = loginAttempts.register(attemptKey);
      if (remainingMs > 0) {
        return reply.code(429).send({ error: tooManyAttemptsMessage(remainingMs) });
      }
      try {
        const account = await findAccountByEmail(database, request.body.email);
        if (account === null || !(await verifyPassword(password, account.passwordHash))) {
          return reply.code(401).send({ error: invalidCredentialsMessage });
        }
        loginAttempts.clear(attemptKey);
        await request.session.regenerate();
        request.session.userId = account.id;
        return reply.send({
          message: 'Connexion réussie.',
          user: { id: account.id, displayName: account.displayName, email: account.email },
        });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, 'Impossible de vérifier le compte.', error));
      }
    },
  );

  app.get(
    '/me',
    {
      schema: {
        response: {
          200: currentUserSchema,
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
        const user = await findAccountById(database, userId);
        if (user === null) {
          await request.session.destroy();
          return reply.code(401).send({ error: 'Ce compte n’existe plus. Reconnectez-vous.' });
        }
        return reply.send({ user });
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, 'Impossible de vérifier le compte.', error));
      }
    },
  );

  app.post(
    '/logout',
    {
      schema: {
        response: {
          200: messageSchema,
          401: errorSchema,
          500: errorSchema,
        },
      },
    },
    async (request, reply) => {
      if (request.session.userId === undefined) {
        return reply.code(401).send({ error: notLoggedInMessage });
      }
      try {
        await request.session.destroy();
      } catch (error) {
        return reply.code(500).send(serverErrorBody(request.log, 'Impossible de fermer la session.', error));
      }
      reply.clearCookie(sessionCookieName, { path: '/' });
      return reply.send({ message: 'Déconnexion réussie.' });
    },
  );
};

function serverErrorBody(log: FastifyBaseLogger, message: string, error: unknown): { error: string } {
  log.error(error);
  return { error: message };
}
