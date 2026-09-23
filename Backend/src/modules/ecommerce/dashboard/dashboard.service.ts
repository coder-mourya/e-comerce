import { FastifyInstance } from 'fastify';

export async function getWebsiteDashboardStats(app: FastifyInstance, websiteId: string) {
  // 1. Total Revenue (Paid orders)
  const revenueAggregate = await app.prisma.websiteOrder.aggregate({
    where: {
      websiteId,
      paymentStatus: 'PAID',
    },
    _sum: {
      totalAmount: true,
    },
  });
  const totalRevenue = revenueAggregate._sum.totalAmount ? Number(revenueAggregate._sum.totalAmount) : 0;

  // 2. Total Orders
  const totalOrders = await app.prisma.websiteOrder.count({
    where: { websiteId },
  });

  // 3. Active Customers
  const activeCustomers = await app.prisma.websiteCustomer.count({
    where: { websiteId },
  });

  // 4. Pending Support Tickets (OPEN or IN_PROGRESS)
  const pendingSupportTickets = await app.prisma.websiteSupportTicket.count({
    where: {
      websiteId,
      status: { in: ['OPEN', 'IN_PROGRESS'] },
    },
  });

  // 5. Total Products
  const totalProducts = await app.prisma.websiteProduct.count({
    where: { websiteId },
  });

  // 6. Subadmins
  const totalSubadmins = await app.prisma.websiteSubadmin.count({
    where: { websiteId },
  });

  // 7. Low Stock Product Variants (inventory quantity <= 5)
  const lowStockCount = await app.prisma.websiteProductVariant.count({
    where: {
      product: { websiteId },
      inventory: {
        quantity: { lte: 5 },
      },
    },
  });

  // 8. Recent Orders Feed (Latest 5 orders)
  const recentOrders = await app.prisma.websiteOrder.findMany({
    where: { websiteId },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: {
      id: true,
      orderNumber: true,
      totalAmount: true,
      currency: true,
      status: true,
      paymentStatus: true,
      createdAt: true,
      customer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  });

  return {
    totalRevenue,
    totalOrders,
    activeCustomers,
    pendingSupportTickets,
    totalProducts,
    totalSubadmins,
    lowStockCount,
    recentOrders,
  };
}
