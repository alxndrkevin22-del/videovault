import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const origin = new URL(request.url).origin;

  const video = await prisma.video.findFirst({
    where: {
      isPublished: true,
      OR: [{ shortCode: code }, { slug: code }],
    },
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

  if (!video) {
    return NextResponse.json(
      { error: "Product not found" },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  return NextResponse.json(
    {
      product: {
        ...video,
        shortUrl: `${origin}/v/${video.shortCode || video.slug}`,
      },
    },
    { headers: CORS_HEADERS }
  );
}
