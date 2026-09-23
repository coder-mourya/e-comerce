import type { FastifyInstance } from 'fastify';
import { sendSuccess } from '../../common/responses/api-response.js';
import { healthRouteSchema } from '../../docs/route-schemas.js';

export async function healthRoutes(app: FastifyInstance) {
  app.get('/health', { schema: healthRouteSchema }, async (_request, reply) => {
    let database: 'connected' | 'disconnected';

    try {
      await app.prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'disconnected';
    }

    const status = database === 'connected' ? 'ok' : 'degraded';
    const statusCode = database === 'connected' ? 200 : 503;

    return sendSuccess(
      reply,
      {
        status,
        database,
        timestamp: new Date().toISOString(),
        version: '0.1.0',
      },
      statusCode,
    );
  });
}
