import type { FastifyInstance } from 'fastify';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export function registerOriginGuard(app: FastifyInstance, allowedOrigin: string): void {
  app.addHook('onRequest', async (request, reply) => {
    if (safeMethods.has(request.method) || isAllowedOrigin(request.headers.origin, allowedOrigin)) {
      return;
    }
    return reply.code(403).send({ error: 'Origine de la requête refusée.' });
  });
}

function isAllowedOrigin(origin: string | undefined, allowedOrigin: string): boolean {
  return origin === undefined || origin === allowedOrigin;
}
