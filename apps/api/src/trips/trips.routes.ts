import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../db.js';
import { tripRoutes } from './trip/trip.routes.js';

type TripsRoutesOptions = {
  database: Database;
};

export const tripsRoutes: FastifyPluginAsyncTypebox<TripsRoutesOptions> = async (app, { database }) => {
  await app.register(tripRoutes, { database });
};
