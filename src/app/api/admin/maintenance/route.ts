import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import {
  DEFAULT_SITE_SETTINGS,
  getSiteSettings,
  isMaintenanceActive,
} from "@/lib/site-settings";

export const dynamic = "force-dynamic";

const maintenanceSchema = z.object({
  enabled: z.boolean(),
  durationMinutes: z.number().int().min(0).max(10080).nullable().optional(),
  message: z.string().trim().max(240).optional(),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const settings = await getSiteSettings();
  return NextResponse.json({
    maintenanceEnabled: settings.maintenanceEnabled,
    maintenanceUntil: settings.maintenanceUntil,
    maintenanceMessage: settings.maintenanceMessage,
    maintenanceActive: isMaintenanceActive(settings),
  });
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
    const parsed = maintenanceSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Input tidak valid";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { enabled, durationMinutes, message } = parsed.data;
    const maintenanceUntil =
      enabled && durationMinutes && durationMinutes > 0
        ? new Date(Date.now() + durationMinutes * 60_000)
        : null;

    const cleanMessage =
      message && message.length > 0
        ? message
        : DEFAULT_SITE_SETTINGS.maintenanceMessage;

    const updated = await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: {
        maintenanceEnabled: enabled,
        maintenanceUntil,
        ...(message !== undefined ? { maintenanceMessage: cleanMessage } : {}),
      },
      create: {
        id: "default",
        bgmEnabled: DEFAULT_SITE_SETTINGS.bgmEnabled,
        bgmCaption: DEFAULT_SITE_SETTINGS.bgmCaption,
        bgmTitle: DEFAULT_SITE_SETTINGS.bgmTitle,
        bgmAudioUrl: DEFAULT_SITE_SETTINGS.bgmAudioUrl,
        bgmLogoUrl: DEFAULT_SITE_SETTINGS.bgmLogoUrl,
        otpEmailSenderName: DEFAULT_SITE_SETTINGS.otpEmailSenderName,
        otpEmailSenderAddress: DEFAULT_SITE_SETTINGS.otpEmailSenderAddress,
        otpWhatsappSenderName: DEFAULT_SITE_SETTINGS.otpWhatsappSenderName,
        otpWhatsappNumber: DEFAULT_SITE_SETTINGS.otpWhatsappNumber,
        maintenanceEnabled: enabled,
        maintenanceUntil,
        maintenanceMessage: cleanMessage,
      },
    });

    const untilIso = updated.maintenanceUntil
      ? updated.maintenanceUntil.toISOString()
      : null;

    revalidatePath("/");

    return NextResponse.json({
      maintenanceEnabled: updated.maintenanceEnabled,
      maintenanceUntil: untilIso,
      maintenanceMessage: updated.maintenanceMessage,
      maintenanceActive: isMaintenanceActive({
        maintenanceEnabled: updated.maintenanceEnabled,
        maintenanceUntil: untilIso,
      }),
    });
  } catch (err) {
    console.error("Update maintenance mode error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui status maintenance." },
      { status: 500 }
    );
  }
}
