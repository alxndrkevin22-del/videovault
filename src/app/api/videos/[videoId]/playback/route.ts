import { NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateSignedVideoUrl } from "@/lib/storage";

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

    const watermarkCode = `VV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const userAgent = request.headers.get("user-agent")?.slice(0, 200) || null;

    await prisma.playbackLog.create({
      data: {
        userId: user.id,
        videoId: video.id,
        ipAddress,
        userAgent,
        watermarkCode,
      },
    });

    const watermarkPayload = {
      email: user.email,
      fullName: user.fullName,
      userId: user.id.slice(-8).toUpperCase(),
      code: watermarkCode,
      issuedAt: new Date().toISOString(),
    };

    const videoPayload = {
      id: video.id,
      title: video.title,
      subtitle: video.subtitle,
      resolution: video.resolution,
      durationSec: video.durationSec,
    };

    if (
      video.storageKey.startsWith("https://") ||
      video.storageKey.startsWith("http://")
    ) {
      return NextResponse.json({
        streamUrl: video.storageKey,
        youtubeId: null,
        demoStream: false,
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
        driver: "blob",
        video: videoPayload,
        watermark: watermarkPayload,
      });
    }

    const signed = await generateSignedVideoUrl({
      videoId: video.id,
      storageKey: video.storageKey,
      userId: user.id,
    });

    // Check if local file exists when using local driver; if not, tell player it can render the synthesized preview stream
    let hasPhysicalLocalFile = true;
    if (signed.driver === "local") {
      const storageRoot = path.join(process.cwd(), "storage");
      const exactPath = path.join(storageRoot, video.storageKey);
      const fallbackSample = path.join(storageRoot, "sample.mp4");
      hasPhysicalLocalFile =
        fs.existsSync(exactPath) || fs.existsSync(fallbackSample);
    }

    return NextResponse.json({
      streamUrl: hasPhysicalLocalFile ? signed.url : null,
      youtubeId: !hasPhysicalLocalFile ? video.youtubeId : null,
      demoStream: !hasPhysicalLocalFile && !video.youtubeId,
      expiresAt: signed.expiresAt,
      driver: signed.driver,
      video: videoPayload,
      watermark: watermarkPayload,
    });
  } catch (err) {
    console.error("Playback session error:", err);
    return NextResponse.json(
      { error: "Unable to create secure playback session." },
      { status: 500 }
    );
  }
}
