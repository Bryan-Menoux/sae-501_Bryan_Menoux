import { createHash } from 'node:crypto';
import type { SessionStore } from '@fastify/session';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { Prisma } from '../../generated/prisma/client.js';
import type { Database } from '../db.js';
import { sessionMaxAgeMs } from './session.js';

type FastifySession = FastifyRequest['session'];
type SessionDone = (error?: Error | null) => void;
type SessionLoad = (error: Error | null, session?: FastifySession) => void;

const generationPath = ['__fastifySessionMetadata', 'generation'];
const notFoundMessage = 'The session does not exist or has changed';
const purgeIntervalMs = 60 * 60 * 1000;

export class DatabaseSessionStore implements SessionStore {
  constructor(private readonly database: Database) {}

  set(sessionId: string, session: FastifySession, callback: SessionDone): void {
    promiseToCallback(this.writeSession(sessionId, session), callback);
  }

  get(sessionId: string, callback: SessionLoad): void {
    this.database.session
      .findFirst({
        where: { tokenHash: hashSessionId(sessionId), expiresAt: { gt: new Date() } },
        select: { data: true },
      })
      .then(
        (row) => callback(null, row !== null && isSessionData(row.data) ? row.data : undefined),
        (error: unknown) => callback(toError(error)),
      );
  }

  compareAndSet(sessionId: string, expectedGeneration: string, session: FastifySession, callback: SessionDone): void {
    promiseToCallback(this.replaceGeneration(sessionId, expectedGeneration, session), callback);
  }

  destroy(sessionId: string, callback: SessionDone): void {
    promiseToCallback(this.database.session.deleteMany({ where: { tokenHash: hashSessionId(sessionId) } }), callback);
  }

  async purgeExpired(): Promise<void> {
    await this.database.session.deleteMany({ where: { expiresAt: { lte: new Date() } } });
  }

  private async writeSession(sessionId: string, session: FastifySession): Promise<void> {
    const userId = session.userId;
    if (userId === undefined) {
      return;
    }
    const tokenHash = hashSessionId(sessionId);
    const data = toJsonObject(session);
    const expiresAt = sessionExpiresAt(session);
    await this.database.session.upsert({
      where: { tokenHash },
      create: { userId, tokenHash, data, expiresAt },
      update: { userId, data, expiresAt },
    });
  }

  private async replaceGeneration(sessionId: string, expectedGeneration: string, session: FastifySession): Promise<void> {
    const tokenHash = hashSessionId(sessionId);
    const { count } = await this.database.session.updateMany({
      where: { tokenHash, data: { path: generationPath, equals: expectedGeneration } },
      data: { data: toJsonObject(session), expiresAt: sessionExpiresAt(session) },
    });
    if (count > 0) {
      return;
    }
    const existing = await this.database.session.findUnique({ where: { tokenHash }, select: { id: true } });
    if (existing !== null || session.userId === undefined) {
      throw notFoundError();
    }
    await this.writeSession(sessionId, session);
  }
}

export function registerSessionPurge(app: FastifyInstance, store: DatabaseSessionStore): void {
  const purge = (): void => {
    store.purgeExpired().catch((error: unknown) => app.log.error(error));
  };
  purge();
  const timer = setInterval(purge, purgeIntervalMs);
  timer.unref();
  app.addHook('onClose', () => {
    clearInterval(timer);
  });
}

function promiseToCallback(operation: Promise<unknown>, callback: SessionDone): void {
  operation.then(() => callback(null), (error: unknown) => callback(toError(error)));
}

function hashSessionId(sessionId: string): string {
  return createHash('sha256').update(sessionId).digest('hex');
}

function sessionExpiresAt(session: FastifySession): Date {
  return session.cookie.expires ?? new Date(Date.now() + sessionMaxAgeMs);
}

function toJsonObject(session: FastifySession): Prisma.InputJsonObject {
  const parsed: unknown = JSON.parse(JSON.stringify(session));
  if (!isJsonObject(parsed)) {
    throw new Error('A session must serialize to a JSON object.');
  }
  return parsed;
}

function isJsonObject(value: unknown): value is Prisma.InputJsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSessionData(value: unknown): value is FastifySession {
  return isJsonObject(value);
}

function notFoundError(): Error {
  return Object.assign(new Error(notFoundMessage), { code: 'ENOENT' });
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error('Session store operation failed.');
}
