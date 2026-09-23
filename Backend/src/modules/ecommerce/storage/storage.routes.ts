import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { handleRouteError, sendSuccess } from '../../../common/responses/api-response.js';
import { authenticate } from '../../../common/middleware/auth.js';
import { AppError } from '../../../common/errors/app-error.js';
import { storageService } from '../../../services/storage/index.js';
import {
  uploadStorageImageSchema,
  deleteStorageImageSchema,
} from '../../../docs/website-admin-schemas.js';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export async function storageRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  // Upload image to object storage (MinIO)
  app.post(
    '/upload',
    { schema: uploadStorageImageSchema },
    async (request, reply) => {
      try {
        const data = await request.file();
        if (!data) {
          throw new AppError('BAD_REQUEST', 'No file uploaded. Please send a multipart file field.', 400);
        }

        if (!ALLOWED_MIME_TYPES.includes(data.mimetype.toLowerCase())) {
          throw new AppError(
            'VALIDATION_ERROR',
            `Invalid file type '${data.mimetype}'. Only JPG, PNG, and WEBP image files are allowed.`,
            400
          );
        }

        // Get folder/prefix from form field or query string
        let folder = 'products';
        if (data.fields?.folder) {
          const folderField = data.fields.folder;
          folder = typeof folderField === 'string' ? folderField : (folderField as any).value || 'products';
        } else if ((request.query as any)?.folder) {
          folder = (request.query as any).folder;
        }

        const buffer = await data.toBuffer();
        if (!buffer || buffer.length === 0) {
          throw new AppError('BAD_REQUEST', 'Uploaded file is empty (0 bytes).', 400);
        }

        const result = await storageService.upload(buffer, data.mimetype, {
          folder,
          originalFilename: data.filename,
        });

        return sendSuccess(reply, result, 201);
      } catch (error) {
        return handleRouteError(reply, error);
      }
    }
  );

  // Delete image from object storage (MinIO)
  const handleDeleteImage = async (request: any, reply: any) => {
    try {
      const deleteSchema = z.object({
        key: z.string().min(1, 'Object key is required'),
      });

      const body = deleteSchema.parse(request.body);
      await storageService.delete(body.key);

      return sendSuccess(reply, { deleted: true, key: body.key });
    } catch (error) {
      return handleRouteError(reply, error);
    }
  };

  app.delete('/images', { schema: deleteStorageImageSchema }, handleDeleteImage);
  app.post('/images/delete', { schema: deleteStorageImageSchema }, handleDeleteImage);
}
