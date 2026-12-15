export const sessionCookieName = 'sid';
export const sessionMaxAgeMs = 2 * 60 * 60 * 1000;

declare module 'fastify' {
  interface Session {
    userId?: string;
  }
}
