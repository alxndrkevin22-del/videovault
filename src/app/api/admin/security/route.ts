import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from "@/lib/site-settings";
import { parseSecurityConfig } from "@/lib/security-config";

export const dynamic = "force-dynamic";

const securitySchema = z.object({
  fullscreenOnly: z.boolean(),
  watermarkEnabled: z.boolean(),
  antiCaptureShield: z.boolean(),
  rateLimitEnabled: z.boolean(),
  emailOtpRequired: z.boolean(),
});

export async function GET() {
  const admin = await requireAdmin("analytics:view");
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const settings = await getSiteSettings();
  return NextResponse.json({
    config: parseSecurityConfig(settings.securityConfig),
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
    const parsed = securitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Konfigurasi security tidak valid." },
        { status: 400 }
      );
    }

    const serialized = JSON.stringify(parsed.data);
    await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: { securityConfig: serialized },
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
        securityConfig: serialized,
      },
    });

    revalidatePath("/");
    return NextResponse.json({ config: parsed.data });
  } catch (err) {
    console.error("Update security config error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan Web Security." },
      { status: 500 }
    );
  }
}
