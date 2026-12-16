import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getExternalApiKey } from "@/lib/admin";

const grantSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  shortCode: z.string().trim().min(1),
  externalOrderRef: z.string().trim().optional(),
});

/**
 * External Platform Fulfillment Endpoint.
 * Lets third-party platforms (Goers, Lynk.id, Tokopedia, etc.) grant access to a video
 * by sending `x-api-key` + `{ email, shortCode }`.
 */
export async function POST(request: Request) {
  const providedKey = request.headers.get("x-api-key");
  if (!providedKey || providedKey !== getExternalApiKey()) {
    return NextResponse.json({ error: "Invalid x-api-key" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = grantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 }
    );
  }

  const { email, shortCode, externalOrderRef } = parsed.data;
  const [user, video] = await Promise.all([
    prisma.user.findUnique({ where: { email } }),
    prisma.video.findFirst({
      where: { OR: [{ shortCode }, { slug: shortCode }, { id: shortCode }] },
    }),
  ]);

  if (!user) {
    return NextResponse.json(
      { error: `No registered member found for ${email}. Ask buyer to sign up first.` },
      { status: 404 }
    );
  }
  if (!video) {
    return NextResponse.json(
      { error: `Product '${shortCode}' not found.` },
      { status: 404 }
    );
  }

  const orderCode =
    externalOrderRef || `EXT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const order = await prisma.order.create({
    data: {
      orderCode,
      userId: user.id,
      totalIdr: video.priceIdr,
      status: "PAID",
      paymentProvider: "external_api",
      paidAt: new Date(),
      items: {
        create: [{ videoId: video.id, priceIdr: video.priceIdr }],
      },
    },
  });

  await prisma.entitlement.upsert({
    where: { userId_videoId: { userId: user.id, videoId: video.id } },
    update: {},
    create: {
      userId: user.id,
      videoId: video.id,
      orderId: order.id,
    },
  });

  return NextResponse.json({
    ok: true,
    orderCode: order.orderCode,
    grantedTo: user.email,
    videoTitle: video.title,
  });
}
