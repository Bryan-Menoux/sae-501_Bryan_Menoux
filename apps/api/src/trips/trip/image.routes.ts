import multipart from '@fastify/multipart';
import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { Type } from 'typebox';
import type { Database } from '../../db.js';
import { UnsupportedImageError, findOriginal, imageMaxBytes, recropImage, storeImage } from '../../profile/profile-images.js';
import { cropSchema, imageSchema, imageUploadedSchema } from '../../profile/profile.schemas.js';
import { requireOrganizer, requireTripAccess, serverErrorBody } from '../shared/trip-access.js';
import { tripCommonResponses, tripIdParamsSchema } from '../shared/trip-schemas.js';
import { tripImageKinds } from './trip-images.js';

type ImageRoutesOptions = {
  database: Database;
};

const imageFormMessage = 'Envoyez l’image en multipart/form-data.';
const missingImageMessage = 'Aucune image envoyée.';
const unsupportedImageMessage = 'Format non pris en charge. Utilisez JPEG, PNG ou WebP.';
const imageNotFoundMessage = 'Aucune image pour ce voyage.';
const fileTooLargeCode = 'FST_REQ_FILE_TOO_LARGE';
const versionedCache = 'private, max-age=31536000, immutable';
const unversionedCache = 'private, no-cache';
const versionQuerySchema = Type.Object({ v: Type.Optional(Type.String()) });

export const imageRoutes: FastifyPluginAsyncTypebox<ImageRoutesOptions> = async (app, { database }) => {
  await app.register(multipart, { limits: { files: 1 } });

  for (const kind of tripImageKinds) {
    app.put(
      `/:tripId/${kind.name}`,
      {
        schema: {
          params: tripIdParamsSchema,
          querystring: cropSchema,
          response: { 200: imageUploadedSchema, ...tripCommonResponses, 413: Type.Object({ error: Type.String() }) },
        },
      },
      async (request, reply) => {
        try {
          if ((await requireOrganizer(database, request, reply)) === undefined) {
            return reply;
          }
          if (!request.isMultipart()) {
            return reply.code(400).send({ error: imageFormMessage });
          }
          const file = await request.file({ limits: { fileSize: imageMaxBytes } });
          if (file === undefined) {
            return reply.code(400).send({ error: missingImageMessage });
          }
          await storeImage(database, request.params.tripId, kind, await file.toBuffer(), request.query);
          return reply.send({ uploaded: true });
        } catch (error) {
          if (error instanceof UnsupportedImageError) {
            return reply.code(400).send({ error: unsupportedImageMessage });
          }
          if (error instanceof Error && 'code' in error && error.code === fileTooLargeCode) {
            return reply.code(413).send({ error: `L’image dépasse ${imageMaxBytes / (1024 * 1024)} Mo.` });
          }
          return reply.code(500).send(serverErrorBody(request.log, error));
        }
      },
    );

    app.patch(
      `/:tripId/${kind.name}`,
      { schema: { params: tripIdParamsSchema, body: cropSchema, response: { 200: imageUploadedSchema, ...tripCommonResponses } } },
      async (request, reply) => {
        try {
          if ((await requireOrganizer(database, request, reply)) === undefined) {
            return reply;
          }
          if (!(await recropImage(database, request.params.tripId, kind, request.body))) {
            return reply.code(404).send({ error: imageNotFoundMessage });
          }
          return reply.send({ uploaded: true });
        } catch (error) {
          return reply.code(500).send(serverErrorBody(request.log, error));
        }
      },
    );

    app.get(
      `/:tripId/${kind.name}/original`,
      { schema: { params: tripIdParamsSchema, response: { 200: imageSchema, ...tripCommonResponses } } },
      async (request, reply) => {
        try {
          if ((await requireOrganizer(database, request, reply)) === undefined) {
            return reply;
          }
          const original = await findOriginal(database, request.params.tripId, kind);
          if (original === null) {
            return reply.code(404).send({ error: imageNotFoundMessage });
          }
          reply.header('Content-Type', original.mimeType).header('Cache-Control', 'private, no-store');
          return reply.send(original.content);
        } catch (error) {
          return reply.code(500).send(serverErrorBody(request.log, error));
        }
      },
    );

    app.get(
      `/:tripId/${kind.name}/crop`,
      { schema: { params: tripIdParamsSchema, response: { 200: cropSchema, ...tripCommonResponses } } },
      async (request, reply) => {
        try {
          if ((await requireOrganizer(database, request, reply)) === undefined) {
            return reply;
          }
          const original = await findOriginal(database, request.params.tripId, kind);
          return original === null ? reply.code(404).send({ error: imageNotFoundMessage }) : reply.send(original.crop);
        } catch (error) {
          return reply.code(500).send(serverErrorBody(request.log, error));
        }
      },
    );

    app.get(
      `/:tripId/${kind.name}`,
      { schema: { params: tripIdParamsSchema, querystring: versionQuerySchema, response: { 200: imageSchema, ...tripCommonResponses } } },
      async (request, reply) => {
        try {
          if ((await requireTripAccess(database, request, reply)) === undefined) {
            return reply;
          }
          const image = await kind.find(database, request.params.tripId);
          if (image === null) {
            return reply.code(404).send({ error: imageNotFoundMessage });
          }
          const cache = request.query.v === undefined ? unversionedCache : versionedCache;
          reply.header('Content-Type', image.mimeType).header('Cache-Control', cache);
          return reply.send(Buffer.from(image.content));
        } catch (error) {
          return reply.code(500).send(serverErrorBody(request.log, error));
        }
      },
    );
  }
};
