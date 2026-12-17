import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { extractYouTubeId, requireAdmin, slugify } from "@/lib/admin";
import {
  getDefaultVideoSource,
  normalizeVideoSources,
} from "@/lib/video-sources";

const videoSourceSchema = z.object({
  label: z.string().trim().min(1),
  url: z.string().trim().min(1),
  fileSizeMb: z.number().optional(),
  isDefault: z.boolean().optional(),
});

const createVideoSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  subtitle: z.string().trim().min(3, "Subtitle is required"),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  category: z.string().trim().min(2).default("Stand-Up Special"),
  priceIdr: z.coerce.number().int().min(1000, "Price must be at least Rp 1.000"),
  durationMin: z.coerce.number().int().min(1).max(600).default(75),
  fileSizeGb: z.coerce.number().min(0.001).max(500).default(45),
  resolution: z.string().trim().default("4K UHD · Special"),
  thumbnailUrl: z.string().trim().min(1, "Thumbnail URL is required"),
  storageKey: z.string().trim().optional(),
  videoSources: z.array(videoSourceSchema).optional(),
  subtitleUrl: z.string().trim().nullable().optional(),
  youtubeUrlOrId: z.string().trim().optional(),
  shortCode: z.string().trim().max(32).optional(),
  isPublished: z.boolean().default(true),
});

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin("catalog:edit");
    if (!admin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createVideoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid video fields" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const baseSlug = slugify(data.title) || `video-${Date.now()}`;
    const existingSlug = await prisma.video.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug
      ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
      : baseSlug;

    const rawShort = data.shortCode
      ? slugify(data.shortCode)
      : crypto.randomBytes(3).toString("hex");
    const existingShort = await prisma.video.findUnique({
      where: { shortCode: rawShort },
    });
    const shortCode = existingShort
      ? `${rawShort}-${crypto.randomBytes(1).toString("hex")}`
      : rawShort;

    const normalizedSources = data.videoSources
      ? normalizeVideoSources(data.videoSources)
      : [];
    const defaultSource = getDefaultVideoSource(normalizedSources);

    const video = await prisma.video.create({
      data: {
        slug,
        title: data.title,
        subtitle: data.subtitle,
        description: data.description,
        category: data.category,
        priceIdr: data.priceIdr,
        durationSec: data.durationMin * 60,
        fileSizeMb: defaultSource?.fileSizeMb
          ? Math.max(1, Math.round(defaultSource.fileSizeMb))
          : Math.max(1, Math.round(data.fileSizeGb * 1000)),
        resolution: defaultSource?.label || data.resolution,
        thumbnailUrl: data.thumbnailUrl,
        storageKey:
          defaultSource?.url || data.storageKey || `videos/${slug}.mp4`,
        videoSources:
          normalizedSources.length > 0
            ? JSON.stringify(normalizedSources)
            : null,
        subtitleUrl: data.subtitleUrl || null,
        youtubeId: extractYouTubeId(data.youtubeUrlOrId),
        shortCode,
        isPublished: data.isPublished,
      },
    });

    revalidatePath("/");
    return NextResponse.json({ video }, { status: 201 });
  } catch (err) {
    console.error("Admin create video error:", err);
    return NextResponse.json(
      { error: "Failed to create video product." },
      { status: 500 }
    );
  }
}
