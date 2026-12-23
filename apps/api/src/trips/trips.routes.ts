import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import type { Database } from '../db.js';
import { invitationRoutes } from './trip/invitation.routes.js';
import { memberRoutes } from './trip/member.routes.js';
import { imageRoutes } from './trip/image.routes.js';
import { itineraryRoutes } from './itinerary/itinerary.routes.js';
import { tripRoutes } from './trip/trip.routes.js';

type TripsRoutesOptions = {
  database: Database;
};

export const tripsRoutes: FastifyPluginAsyncTypebox<TripsRoutesOptions> = async (app, { database }) => {
  await app.register(tripRoutes, { database });
  await app.register(memberRoutes, { database });
  await app.register(invitationRoutes, { database });
  await app.register(imageRoutes, { database });
  await app.register(itineraryRoutes, { database });
};
