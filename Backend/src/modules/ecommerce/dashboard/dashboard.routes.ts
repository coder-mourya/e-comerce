import { FastifyInstance } from 'fastify';
import { getWebsiteDashboardStats } from './dashboard.service.js';

export async function dashboardRoutes(app: FastifyInstance) {
  app.addHook('preHandler', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.status(401).send({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Admin authentication required' },
      });
    }
  });

  // Get website-specific dashboard stats
  app.get('/stats', async (request, reply) => {
    const user = request.user as { websiteId?: string; role?: string };
    const query = request.query as { websiteId?: string };
    
    const targetWebsiteId = query.websiteId || user.websiteId;
    if (!targetWebsiteId) {
      return reply.code(400).send({
        success: false,
        error: { message: 'Website ID is required' },
      });
    }

    const stats = await getWebsiteDashboardStats(app, targetWebsiteId);
    return reply.send({
      success: true,
      data: stats,
    });
  });
}
