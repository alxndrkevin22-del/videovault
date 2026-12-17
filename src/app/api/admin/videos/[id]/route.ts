import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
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

const patchSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").optional(),
  subtitle: z.string().trim().min(3, "Subtitle is required").optional(),
  description: z.string().trim().min(10, "Description must be at least 10 characters").optional(),
  category: z.string().trim().min(2).optional(),
  priceIdr: z.coerce.number().int().min(1000, "Price must be at least Rp 1.000").optional(),
  durationMin: z.coerce.number().int().min(1).max(600).optional(),
  fileSizeGb: z.coerce.number().min(0.001).max(500).optional(),
  resolution: z.string().trim().min(1).optional(),
  thumbnailUrl: z.string().trim().min(1, "Thumbnail URL is required").optional(),
  storageKey: z.string().trim().min(1).optional(),
  videoSources: z.array(videoSourceSchema).optional(),
  subtitleUrl: z.string().trim().nullable().optional(),
  youtubeUrlOrId: z.string().trim().optional(),
  shortCode: z.string().trim().min(2).max(32).optional(),
  isPublished: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin("catalog:edit");
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updateData: {
    title?: string;
    subtitle?: string;
    description?: string;
    category?: string;
    priceIdr?: number;
    durationSec?: number;
    fileSizeMb?: number;
    resolution?: string;
    thumbnailUrl?: string;
    storageKey?: string;
    videoSources?: string | null;
    subtitleUrl?: string | null;
    youtubeId?: string | null;
    shortCode?: string;
    isPublished?: boolean;
  } = {};

  if (d.title !== undefined) updateData.title = d.title;
  if (d.subtitle !== undefined) updateData.subtitle = d.subtitle;
  if (d.description !== undefined) updateData.description = d.description;
  if (d.category !== undefined) updateData.category = d.category;
  if (d.priceIdr !== undefined) updateData.priceIdr = d.priceIdr;
  if (d.durationMin !== undefined) updateData.durationSec = d.durationMin * 60;
  if (d.fileSizeGb !== undefined) updateData.fileSizeMb = Math.max(1, Math.round(d.fileSizeGb * 1000));
  if (d.resolution !== undefined) updateData.resolution = d.resolution;
  if (d.thumbnailUrl !== undefined) updateData.thumbnailUrl = d.thumbnailUrl;
  if (d.storageKey !== undefined) updateData.storageKey = d.storageKey;
  if (d.videoSources !== undefined) {
    const normalizedSources = normalizeVideoSources(d.videoSources);
    const defaultSource = getDefaultVideoSource(normalizedSources);
    updateData.videoSources =
      normalizedSources.length > 0 ? JSON.stringify(normalizedSources) : null;
    if (defaultSource) {
      updateData.storageKey = defaultSource.url;
      updateData.resolution = defaultSource.label;
      if (defaultSource.fileSizeMb) {
        updateData.fileSizeMb = Math.max(1, Math.round(defaultSource.fileSizeMb));
      }
    }
  }
  if (d.subtitleUrl !== undefined) {
    updateData.subtitleUrl = d.subtitleUrl || null;
  }
  if (d.youtubeUrlOrId !== undefined) {
    updateData.youtubeId = d.youtubeUrlOrId === "" ? null : extractYouTubeId(d.youtubeUrlOrId);
  }
  if (d.shortCode !== undefined) updateData.shortCode = slugify(d.shortCode);
  if (typeof d.isPublished === "boolean") updateData.isPublished = d.isPublished;

  try {
    const video = await prisma.video.update({
      where: { id },
      data: updateData,
    });
    revalidatePath("/");
    return NextResponse.json({ video });
  } catch {
    return NextResponse.json(
      { error: "Failed to update video (short code may already be in use)." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin("catalog:edit");
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    await prisma.video.delete({ where: { id } });
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }
}
