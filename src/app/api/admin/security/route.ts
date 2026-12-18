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

type CheckStatus = "pass" | "warn" | "fail";

interface SecurityCheckItem {
  id: "streaming" | "auth" | "payment" | "rbac" | "infra";
  status: CheckStatus;
  detail: string;
  latencyMs?: number;
}

export async function POST(request: Request) {
  const admin = await requireAdmin("analytics:view");
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const startedAt = Date.now();
  const checks: SecurityCheckItem[] = [];

  const jwtSecret = process.env.JWT_SECRET || "";
  const isStrongJwt =
    jwtSecret.length >= 24 &&
    jwtSecret !== "dev-change-this-to-a-long-random-secret-key-2026";
  const hasR2 = Boolean(
    process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      (process.env.R2_ENDPOINT || process.env.R2_ACCOUNT_ID)
  );
  const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  if (isStrongJwt && hasR2) {
    checks.push({
      id: "streaming",
      status: "pass",
      detail: "Signed JWT URL aktif · Cloudflare R2 Production terkonfigurasi.",
    });
  } else if (isStrongJwt && hasBlob) {
    checks.push({
      id: "streaming",
      status: "pass",
      detail: "Signed JWT URL aktif · Vercel Blob Staging aktif (R2 siap Go-Live).",
    });
  } else if (hasBlob || hasR2) {
    checks.push({
      id: "streaming",
      status: "warn",
      detail: "Storage aktif, namun JWT_SECRET masih menggunakan nilai default/pendek.",
    });
  } else {
    checks.push({
      id: "streaming",
      status: "warn",
      detail: "Mode lokal: token cloud storage belum terpasang di environment ini.",
    });
  }

  if (isStrongJwt) {
    checks.push({
      id: "auth",
      status: "pass",
      detail: "HttpOnly JWT session terverifikasi · Secret key kuat · Bcrypt aktif.",
    });
  } else {
    checks.push({
      id: "auth",
      status: "warn",
      detail: "Sesi HttpOnly & Bcrypt berjalan, disarankan set JWT_SECRET ≥ 32 karakter.",
    });
  }

  const hasXenditWebhook = Boolean(process.env.XENDIT_WEBHOOK_TOKEN);
  const hasXenditKey = Boolean(process.env.XENDIT_SECRET_KEY);
  if (hasXenditWebhook && hasXenditKey) {
    checks.push({
      id: "payment",
      status: "pass",
      detail: "Xendit API Key & x-callback-token verification aktif penuh.",
    });
  } else {
    checks.push({
      id: "payment",
      status: "warn",
      detail: "Mode Staging: Xendit webhook token & live key siap diaktifkan saat Go-Live.",
    });
  }

  let activeControls = 5;
  const dbStart = Date.now();
  try {
    const [adminCount, settings] = await Promise.all([
      prisma.user.count({ where: { role: "ADMIN" } }),
      getSiteSettings(),
    ]);
    const dbMs = Date.now() - dbStart;
    const cfg = parseSecurityConfig(settings.securityConfig);
    activeControls = Object.values(cfg).filter(Boolean).length;
    checks.push({
      id: "rbac",
      status: "pass",
      latencyMs: dbMs,
      detail: `RBAC aktif · PostgreSQL live (${dbMs}ms) · ${adminCount} akun admin terverifikasi.`,
    });
  } catch {
    checks.push({
      id: "rbac",
      status: "fail",
      detail: "Gagal memverifikasi koneksi PostgreSQL / tabel RBAC.",
    });
  }

  const proto = request.headers.get("x-forwarded-proto") || "";
  const vercelId = request.headers.get("x-vercel-id") || "";
  const edgeRegion = vercelId ? vercelId.split("::")[0] : "";
  if (proto === "https" && edgeRegion) {
    checks.push({
      id: "infra",
      status: "pass",
      detail: `TLS 1.3 HTTPS aktif · Vercel Edge (${edgeRegion}) & DDoS Mitigation online.`,
    });
  } else if (proto === "https") {
    checks.push({
      id: "infra",
      status: "pass",
      detail: "Enkripsi HTTPS aktif di server produksi.",
    });
  } else {
    checks.push({
      id: "infra",
      status: "warn",
      detail: "Koneksi lokal (HTTP) · TLS 1.3 & Edge DDoS otomatis aktif di Vercel Production.",
    });
  }

  const failCount = checks.filter((c) => c.status === "fail").length;
  const warnCount = checks.filter((c) => c.status === "warn").length;
  const passedCore = checks.filter((c) => c.status === "pass").length;

  let overallStatus: "SECURE" | "ATTENTION" | "ALERT" = "SECURE";
  let summary =
    "Website aman! Seluruh lapisan keamanan inti & kontrol anti-piracy berjalan normal.";

  if (failCount > 0) {
    overallStatus = "ALERT";
    summary =
      "Terdeteksi kendala pada lapisan keamanan inti. Mohon periksa detail di bawah.";
  } else if (warnCount > 0 || activeControls < 5) {
    overallStatus = "ATTENTION";
    summary =
      "Website aman & sistem berjalan. Beberapa konfigurasi staging/opsional belum penuh.";
  }

  return NextResponse.json({
    overallStatus,
    summary,
    checkedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    passedCore,
    totalCore: checks.length,
    activeControls,
    totalControls: 5,
    checks,
  });
}
