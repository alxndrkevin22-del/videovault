import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { evaluateCheckoutDiscount } from "@/lib/promos";

const previewSchema = z.object({
  videoIds: z.array(z.string().min(1)).min(1),
  referralCode: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = previewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid selection" }, { status: 400 });
  }

  const [user, videos] = await Promise.all([
    getCurrentUser(),
    prisma.video.findMany({
      where: { id: { in: parsed.data.videoIds }, isPublished: true },
      select: { id: true, priceIdr: true },
    }),
  ]);

  if (videos.length === 0) {
    return NextResponse.json({ error: "No videos found" }, { status: 404 });
  }

  const pricing = await evaluateCheckoutDiscount({
    userId: user?.id ?? null,
    videos,
    referralCode: parsed.data.referralCode,
  });

  return NextResponse.json(pricing);
}
