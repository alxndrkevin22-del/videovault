import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * Public Product Feed API for external platforms (hahahacorp.com, Linktree, mobile apps).
 */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const videos = await prisma.video.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      shortCode: true,
      title: true,
      subtitle: true,
      description: true,
      category: true,
      priceIdr: true,
      durationSec: true,
      resolution: true,
      thumbnailUrl: true,
    },
  });

  return NextResponse.json(
    {
      platform: "HAHAHA Digital Vault",
      currency: "IDR",
      count: videos.length,
      products: videos.map((v) => ({
        ...v,
        shortUrl: `${origin}/v/${v.shortCode || v.slug}`,
        apiUrl: `${origin}/api/public/products/${v.shortCode || v.slug}`,
      })),
    },
    { headers: CORS_HEADERS }
  );
}
