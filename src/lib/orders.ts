import { prisma } from "./prisma";

/**
 * Atomically marks an order as PAID and grants Entitlements for all items in the order.
 * Safe to call repeatedly (idempotent for webhook retries).
 */
export async function fulfillOrderByCode(orderCode: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { orderCode },
      include: { items: true },
    });

    if (!order) {
      return null;
    }

    if (order.status !== "PAID") {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
        },
      });
    }

    for (const item of order.items) {
      await tx.entitlement.upsert({
        where: {
          userId_videoId: {
            userId: order.userId,
            videoId: item.videoId,
          },
        },
        update: {},
        create: {
          userId: order.userId,
          videoId: item.videoId,
          orderId: order.id,
        },
      });
    }

    return tx.order.findUnique({
      where: { id: order.id },
      include: { items: { include: { video: true } } },
    });
  });
}
