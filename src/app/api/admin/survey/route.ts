import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from "@/lib/site-settings";
import { parseSurveyConfig } from "@/lib/survey-config";

export const dynamic = "force-dynamic";

const surveySchema = z.object({
  enabled: z.boolean(),
  logoUrl: z.string().trim().max(500).default("/hahaha-corp-logo-white.png"),
  badgeText: z.string().trim().min(1, "Badge wajib diisi").max(80),
  headingTemplate: z.string().trim().min(1, "Judul wajib diisi").max(120),
  subtitle: z.string().trim().min(1, "Deskripsi wajib diisi").max(320),
  genderOptions: z
    .array(z.string().trim().min(1).max(60))
    .min(1, "Minimal 1 opsi jenis kelamin")
    .max(10),
  ageGroups: z
    .array(
      z.object({
        value: z.string().trim().min(1, "Nama rentang umur wajib diisi").max(60),
        desc: z.string().trim().max(80),
      })
    )
    .min(1, "Minimal 1 opsi rentang umur")
    .max(12),
});

export async function GET() {
  const admin = await requireAdmin("analytics:view");
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [settings, members] = await Promise.all([
    getSiteSettings(),
    prisma.user.findMany({
      where: { role: "MEMBER" },
      select: { gender: true, ageGroup: true, domicile: true },
    }),
  ]);

  const totalMembers = members.length;
  let completedCount = 0;
  let partialCount = 0;
  const ageCounts: Record<string, number> = {};
  const genderCounts: Record<string, number> = {};
  const domicileCounts: Record<string, number> = {};

  for (const m of members) {
    const filled = [m.gender, m.ageGroup, m.domicile].filter(
      (v) => typeof v === "string" && v.trim().length > 0
    ).length;
    if (filled === 3) completedCount += 1;
    else if (filled > 0) partialCount += 1;

    if (m.ageGroup) ageCounts[m.ageGroup] = (ageCounts[m.ageGroup] || 0) + 1;
    if (m.gender) genderCounts[m.gender] = (genderCounts[m.gender] || 0) + 1;
    if (m.domicile) {
      domicileCounts[m.domicile] = (domicileCounts[m.domicile] || 0) + 1;
    }
  }

  const notStartedCount = Math.max(0, totalMembers - completedCount - partialCount);
  const completionRatePct =
    totalMembers > 0 ? Math.round((completedCount / totalMembers) * 100) : 0;

  const topDomiciles = Object.entries(domicileCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([city, count]) => ({ city, count }));

  return NextResponse.json({
    config: parseSurveyConfig(settings.surveyConfig),
    stats: {
      totalMembers,
      completedCount,
      partialCount,
      notStartedCount,
      completionRatePct,
      ageCounts,
      genderCounts,
      topDomiciles,
    },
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
    const parsed = surveySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input survey tidak valid" },
        { status: 400 }
      );
    }

    const serialized = JSON.stringify(parsed.data);
    await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: { surveyConfig: serialized },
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
        surveyConfig: serialized,
      },
    });

    revalidatePath("/");
    return NextResponse.json({ config: parsed.data });
  } catch (err) {
    console.error("Update survey config error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan survey." },
      { status: 500 }
    );
  }
}
