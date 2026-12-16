import { prisma } from "./prisma";

/**
 * Atomically marks an order as PAID and grants Entitlements for all items in the order.
 * Safe to call repeatedly (idempotent for webhook retries).
 */
export async function fulfillOrderByCode(orderCode: string) {
  const order = await prisma.order.findUnique({
    where: { orderCode },
    include: { items: true },
  });

  if (!order) {
    return null;
  }

  const updateOrder = prisma.order.update({
    where: { id: order.id },
    data: {
      status: "PAID",
      paidAt: order.paidAt ?? new Date(),
    },
    include: { items: { include: { video: true } } },
  });

  if (order.items.length === 0) {
    return updateOrder;
  }

  const [updatedOrder] = await prisma.$transaction([
    updateOrder,
    prisma.entitlement.createMany({
      data: order.items.map((item) => ({
        userId: order.userId,
        videoId: item.videoId,
        orderId: order.id,
      })),
      skipDuplicates: true,
    }),
  ]);

  return updatedOrder;
}
