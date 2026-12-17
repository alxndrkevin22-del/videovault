import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createPaymentSession } from "@/lib/payments";
import { evaluateCheckoutDiscount } from "@/lib/promos";

const checkoutSchema = z.object({
  videoIds: z.array(z.string().min(1)).min(1, "Select at least one video"),
  referralCode: z.string().trim().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in before proceeding to checkout." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid selection" },
        { status: 400 }
      );
    }

    const uniqueIds = Array.from(new Set(parsed.data.videoIds));

    const [videos, existingEntitlements] = await Promise.all([
      prisma.video.findMany({
        where: { id: { in: uniqueIds }, isPublished: true },
      }),
      prisma.entitlement.findMany({
        where: { userId: user.id, videoId: { in: uniqueIds } },
        select: { videoId: true },
      }),
    ]);

    const ownedIds = new Set(existingEntitlements.map((e) => e.videoId));
    const purchasable = videos.filter((v) => !ownedIds.has(v.id));

    if (purchasable.length === 0) {
      return NextResponse.json(
        { error: "You already own all selected videos." },
        { status: 400 }
      );
    }

    const pricing = await evaluateCheckoutDiscount({
      userId: user.id,
      videos: purchasable.map((v) => ({ id: v.id, priceIdr: v.priceIdr })),
      referralCode: parsed.data.referralCode,
    });
    const totalIdr = pricing.finalTotalIdr;
    const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    const orderCode = `VV-${Date.now().toString().slice(-6)}-${randomSuffix}`;

    const discountMultiplier = (100 - pricing.discountPercent) / 100;

    const order = await prisma.order.create({
      data: {
        orderCode,
        userId: user.id,
        totalIdr,
        status: "PENDING",
        items: {
          create: purchasable.map((v) => ({
            videoId: v.id,
            priceIdr: Math.round(v.priceIdr * discountMultiplier),
          })),
        },
      },
    });

    if (pricing.appliedPromoIds.length > 0) {
      await prisma.promotion.updateMany({
        where: { id: { in: pricing.appliedPromoIds } },
        data: { usageCount: { increment: 1 } },
      });
    }

    const session = await createPaymentSession({
      orderId: order.id,
      orderCode: order.orderCode,
      amountIdr: totalIdr,
      customer: {
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
      },
      items: purchasable.map((v) => ({
        id: v.id,
        title: v.title,
        priceIdr: v.priceIdr,
      })),
    });

    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentProvider: session.provider,
        providerRef: session.providerRef,
        paymentUrl: session.paymentUrl,
      },
    });

    return NextResponse.json({
      orderCode: order.orderCode,
      paymentUrl: session.paymentUrl,
      provider: session.provider,
      totalIdr,
    });
  } catch (err) {
    console.error("Checkout error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to initialize checkout session.",
      },
      { status: 500 }
    );
  }
}
