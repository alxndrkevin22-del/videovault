import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const [videos, user] = await Promise.all([
    prisma.video.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        description: true,
        category: true,
        durationSec: true,
        fileSizeMb: true,
        resolution: true,
        priceIdr: true,
        thumbnailUrl: true,
      },
    }),
    getCurrentUser(),
  ]);

  let ownedSet = new Set<string>();
  if (user) {
    const entitlements = await prisma.entitlement.findMany({
      where: { userId: user.id },
      select: { videoId: true },
    });
    ownedSet = new Set(entitlements.map((e) => e.videoId));
  }

  return NextResponse.json({
    videos: videos.map((v) => ({
      ...v,
      owned: ownedSet.has(v.id),
    })),
  });
}
