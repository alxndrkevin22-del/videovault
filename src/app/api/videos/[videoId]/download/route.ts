import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getDefaultVideoSource, parseVideoSources } from "@/lib/video-sources";

export async function POST(
  request: Request,
  context: { params: Promise<{ videoId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const { videoId } = await context.params;
    const [video, entitlement] = await Promise.all([
      prisma.video.findUnique({ where: { id: videoId } }),
      prisma.entitlement.findUnique({
        where: {
          userId_videoId: {
            userId: user.id,
            videoId,
          },
        },
      }),
    ]);

    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    if (!entitlement) {
      return NextResponse.json(
        { error: "You have not purchased this video yet." },
        { status: 403 }
      );
    }

    const downloadCode = `DL-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const userAgent = request.headers.get("user-agent")?.slice(0, 200) || null;

    await prisma.playbackLog.create({
      data: {
        userId: user.id,
        videoId: video.id,
        ipAddress,
        userAgent,
        watermarkCode: downloadCode,
      },
    });

    const parsedSources = parseVideoSources(video.videoSources);
    const defaultSource = getDefaultVideoSource(parsedSources);
    const downloadUrl =
      defaultSource?.url ||
      (video.storageKey.startsWith("http://") ||
      video.storageKey.startsWith("https://")
        ? video.storageKey
        : null);
    const downloadResolution = defaultSource?.label || video.resolution;

    return NextResponse.json({
      filenameBase: `HAHAHA-${video.slug}-watermarked`,
      downloadSource: downloadUrl
        ? { label: downloadResolution, url: downloadUrl }
        : null,
      video: {
        id: video.id,
        title: video.title,
        subtitle: video.subtitle,
        resolution: downloadResolution,
      },
      watermark: {
        email: user.email,
        fullName: user.fullName,
        userId: user.id.slice(-8).toUpperCase(),
        code: downloadCode,
        issuedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error("Download authorization error:", err);
    return NextResponse.json(
      { error: "Unable to authorize watermarked download." },
      { status: 500 }
    );
  }
}
