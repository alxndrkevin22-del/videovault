import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

const resetSchema = z.object({
  confirm: z.literal("RESET_STAGING"),
});

export async function POST(request: Request) {
  const admin = await requireAdmin("team:manage");
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Hanya Super Admin yang dapat melakukan reset staging." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Konfirmasi reset tidak valid." },
        { status: 400 }
      );
    }

    const deleted = await prisma.$transaction(async (tx) => {
      const logs = await tx.playbackLog.deleteMany({});
      const entitlements = await tx.entitlement.deleteMany({});
      const orderItems = await tx.orderItem.deleteMany({});
      const orders = await tx.order.deleteMany({});
      const codes = await tx.verificationCode.deleteMany({});
      await tx.promotion.updateMany({ data: { usageCount: 0 } });
      const members = await tx.user.deleteMany({
        where: {
          role: "MEMBER",
          email: { not: "member@videovault.demo" },
        },
      });
      await tx.user.updateMany({
        where: { email: "member@videovault.demo" },
        data: { isRevoked: false, emailVerified: true },
      });

      return {
        deletedPlaybackLogs: logs.count,
        deletedEntitlements: entitlements.count,
        deletedOrderItems: orderItems.count,
        deletedOrders: orders.count,
        deletedVerificationCodes: codes.count,
        deletedMembers: members.count,
      };
    });

    const [
      remainingOrders,
      remainingEntitlements,
      remainingLogs,
      remainingMembers,
      remainingAdmins,
      remainingVideos,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.entitlement.count(),
      prisma.playbackLog.count(),
      prisma.user.findMany({
        where: { role: "MEMBER" },
        select: { email: true, fullName: true, isRevoked: true },
      }),
      prisma.user.count({ where: { role: { not: "MEMBER" } } }),
      prisma.video.count(),
    ]);

    revalidatePath("/admin");

    return NextResponse.json({
      ok: true,
      ...deleted,
      remainingOrders,
      remainingEntitlements,
      remainingLogs,
      remainingMembers,
      remainingAdmins,
      remainingVideos,
    });
  } catch (err) {
    console.error("Reset staging error:", err);
    return NextResponse.json(
      { error: "Gagal mereset data staging." },
      { status: 500 }
    );
  }
}
