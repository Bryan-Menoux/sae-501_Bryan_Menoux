import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import session from '@fastify/session';
import websocket from '@fastify/websocket';
import Fastify from 'fastify';
import {
  TypeBoxValidatorCompiler,
  registerAjvFormats,
  type TypeBoxTypeProvider,
} from '@fastify/type-provider-typebox';
import { authRoutes } from './auth/auth.routes.js';
import { tooManyAttemptsMessage } from './auth/login-attempts.js';
import { registerOriginGuard } from './auth/origin-guard.js';
import { DatabaseSessionStore, registerSessionPurge } from './auth/session-store.js';
import { sessionCookieName, sessionMaxAgeMs } from './auth/session.js';
import type { AppConfig } from './config.js';
import type { Database } from './db.js';
import { profileRoutes } from './profile/profile.routes.js';
import { tripsRoutes } from './trips/trips.routes.js';

const maxSocketPayloadBytes = 1024;

export async function buildApp(config: AppConfig, database: Database) {
  registerAjvFormats();
  const app = Fastify({ logger: true, trustProxy: config.isProduction }).withTypeProvider<TypeBoxTypeProvider>();
  app.setValidatorCompiler(TypeBoxValidatorCompiler);

  await app.register(websocket, { options: { maxPayload: maxSocketPayloadBytes } });
  await app.register(cors, {
    origin: config.webOrigin,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });
  const sessionStore = new DatabaseSessionStore(database);
  registerSessionPurge(app, sessionStore);
  await app.register(cookie);
  await app.register(rateLimit, {
    global: false,
    errorResponseBuilder: (_request, { statusCode, ttl }) => ({ statusCode, error: tooManyAttemptsMessage(ttl) }),
  });
  await app.register(session, {
    secret: config.sessionSecret,
    cookieName: sessionCookieName,
    store: sessionStore,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: config.isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: sessionMaxAgeMs,
    },
  });

  registerOriginGuard(app, config.webOrigin);

  app.get('/health', async () => ({ status: 'ok' }));
  await app.register(authRoutes, { prefix: '/auth', database });
  await app.register(profileRoutes, { prefix: '/profile', database });
  await app.register(tripsRoutes, { prefix: '/trips', database });

  return app;
}
