import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, ownedVideoIds: [] });
  }

  const entitlements = await prisma.entitlement.findMany({
    where: { userId: user.id },
    select: { videoId: true },
  });

  return NextResponse.json({
    user,
    ownedVideoIds: entitlements.map((e) => e.videoId),
  });
}
