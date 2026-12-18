import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { getSiteSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  bgmEnabled: z.boolean(),
  bgmAutoplay: z.boolean().optional(),
  bgmCaption: z.string().trim().min(1, "Caption wajib diisi").max(60),
  bgmTitle: z.string().trim().min(1, "Judul lagu wajib diisi").max(100),
  bgmAudioUrl: z.string().trim().max(500).nullable().optional(),
  bgmLogoUrl: z.string().trim().max(500).nullable().optional(),
  otpEmailSenderName: z.string().trim().min(1, "Nama pengirim email wajib diisi").max(80),
  otpEmailSenderAddress: z
    .string()
    .trim()
    .email("Format email pengirim tidak valid"),
  otpWhatsappSenderName: z.string().trim().min(1, "Nama pengirim WA wajib diisi").max(80),
  otpWhatsappNumber: z.string().trim().min(6, "Nomor WA minimal 6 karakter").max(30),
  heroVideoUrl: z.string().trim().max(500).nullable().optional(),
  marqueeItems: z.string().trim().max(2000).nullable().optional(),
  catalogPromoPill: z.string().trim().max(160).optional(),
  catalogHeading: z.string().trim().max(160).optional(),
  catalogSubtitle: z.string().trim().max(400).optional(),
  instagramUrl: z.string().trim().max(300).optional(),
  tiktokUrl: z.string().trim().max(300).optional(),
  youtubeUrl: z.string().trim().max(300).optional(),
  homepageStyles: z.string().max(4000).nullable().optional(),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin("catalog:edit");
  if (!admin) {
    return NextResponse.json(
      { error: "Akses ditolak. Butuh izin edit." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Input tidak valid";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const d = parsed.data;
    const updatePayload: Record<string, unknown> = {
      bgmEnabled: d.bgmEnabled,
      ...(d.bgmAutoplay !== undefined ? { bgmAutoplay: d.bgmAutoplay } : {}),
      bgmCaption: d.bgmCaption,
      bgmTitle: d.bgmTitle,
      bgmAudioUrl: d.bgmAudioUrl || null,
      bgmLogoUrl: d.bgmLogoUrl || null,
      otpEmailSenderName: d.otpEmailSenderName,
      otpEmailSenderAddress: d.otpEmailSenderAddress,
      otpWhatsappSenderName: d.otpWhatsappSenderName,
      otpWhatsappNumber: d.otpWhatsappNumber,
    };
    if (d.heroVideoUrl !== undefined) updatePayload.heroVideoUrl = d.heroVideoUrl || null;
    if (d.marqueeItems !== undefined) updatePayload.marqueeItems = d.marqueeItems || null;
    if (d.catalogPromoPill) updatePayload.catalogPromoPill = d.catalogPromoPill;
    if (d.catalogHeading) updatePayload.catalogHeading = d.catalogHeading;
    if (d.catalogSubtitle) updatePayload.catalogSubtitle = d.catalogSubtitle;
    if (d.instagramUrl) updatePayload.instagramUrl = d.instagramUrl;
    if (d.tiktokUrl) updatePayload.tiktokUrl = d.tiktokUrl;
    if (d.youtubeUrl) updatePayload.youtubeUrl = d.youtubeUrl;
    if (d.homepageStyles !== undefined)
      updatePayload.homepageStyles = d.homepageStyles || null;

    const updated = await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: updatePayload,
      create: {
        id: "default",
        bgmEnabled: d.bgmEnabled,
        bgmAutoplay: d.bgmAutoplay ?? true,
        bgmCaption: d.bgmCaption,
        bgmTitle: d.bgmTitle,
        bgmAudioUrl: d.bgmAudioUrl || null,
        bgmLogoUrl: d.bgmLogoUrl || null,
        otpEmailSenderName: d.otpEmailSenderName,
        otpEmailSenderAddress: d.otpEmailSenderAddress,
        otpWhatsappSenderName: d.otpWhatsappSenderName,
        otpWhatsappNumber: d.otpWhatsappNumber,
        heroVideoUrl: d.heroVideoUrl || null,
        marqueeItems: d.marqueeItems || null,
        ...(d.catalogPromoPill ? { catalogPromoPill: d.catalogPromoPill } : {}),
        ...(d.catalogHeading ? { catalogHeading: d.catalogHeading } : {}),
        ...(d.catalogSubtitle ? { catalogSubtitle: d.catalogSubtitle } : {}),
        ...(d.instagramUrl ? { instagramUrl: d.instagramUrl } : {}),
        ...(d.tiktokUrl ? { tiktokUrl: d.tiktokUrl } : {}),
        ...(d.youtubeUrl ? { youtubeUrl: d.youtubeUrl } : {}),
        ...(d.homepageStyles !== undefined
          ? { homepageStyles: d.homepageStyles || null }
          : {}),
      },
    });

    revalidatePath("/");
    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error("Update site settings error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan." },
      { status: 500 }
    );
  }
}
