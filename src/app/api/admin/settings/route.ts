import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { getSiteSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  bgmEnabled: z.boolean(),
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
    const updated = await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: {
        bgmEnabled: d.bgmEnabled,
        bgmCaption: d.bgmCaption,
        bgmTitle: d.bgmTitle,
        bgmAudioUrl: d.bgmAudioUrl || null,
        bgmLogoUrl: d.bgmLogoUrl || null,
        otpEmailSenderName: d.otpEmailSenderName,
        otpEmailSenderAddress: d.otpEmailSenderAddress,
        otpWhatsappSenderName: d.otpWhatsappSenderName,
        otpWhatsappNumber: d.otpWhatsappNumber,
      },
      create: {
        id: "default",
        bgmEnabled: d.bgmEnabled,
        bgmCaption: d.bgmCaption,
        bgmTitle: d.bgmTitle,
        bgmAudioUrl: d.bgmAudioUrl || null,
        bgmLogoUrl: d.bgmLogoUrl || null,
        otpEmailSenderName: d.otpEmailSenderName,
        otpEmailSenderAddress: d.otpEmailSenderAddress,
        otpWhatsappSenderName: d.otpWhatsappSenderName,
        otpWhatsappNumber: d.otpWhatsappNumber,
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
