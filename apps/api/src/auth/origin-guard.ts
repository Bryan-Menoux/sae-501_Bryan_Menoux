import type { FastifyInstance, FastifyRequest } from 'fastify';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export function registerOriginGuard(app: FastifyInstance, allowedOrigin: string): void {
  app.addHook('onRequest', async (request, reply) => {
    if (isSafeRequest(request) || isAllowedOrigin(request.headers.origin, allowedOrigin)) {
      return;
    }
    return reply.code(403).send({ error: 'Origine de la requête refusée.' });
  });
}

function isSafeRequest({ method, headers }: FastifyRequest): boolean {
  return safeMethods.has(method) && headers.upgrade === undefined;
}

function isAllowedOrigin(origin: string | undefined, allowedOrigin: string): boolean {
  return origin === undefined || origin === allowedOrigin;
}
