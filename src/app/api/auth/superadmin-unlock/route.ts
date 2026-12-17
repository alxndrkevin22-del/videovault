import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordRateLimitAttempt,
} from "@/lib/rate-limit";

const unlockSchema = z.object({
  password: z.string().min(1, "Password wajib diisi"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = unlockSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Input tidak valid";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const ip = getClientIp(request);
    const rateKey = `superadmin-unlock:${ip}`;
    const limit = await checkRateLimit(rateKey, 5, 15 * 60_000);
    if (!limit.allowed) {
      const mins = Math.max(1, Math.ceil((limit.retryAfterSec || 60) / 60));
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${mins} menit.`,
        },
        { status: 429 }
      );
    }

    const superAdmins = await prisma.user.findMany({
      where: { role: "ADMIN", isRevoked: false },
      orderBy: { createdAt: "asc" },
    });

    let matched: (typeof superAdmins)[number] | null = null;
    for (const admin of superAdmins) {
      if (await verifyPassword(parsed.data.password, admin.passwordHash)) {
        matched = admin;
        break;
      }
    }

    if (!matched) {
      await recordRateLimitAttempt(rateKey, 5, 15 * 60_000);
      return NextResponse.json(
        { error: "Password Super Admin salah." },
        { status: 401 }
      );
    }

    await clearRateLimit(rateKey);

    const sessionId = crypto.randomUUID();
    await prisma.user.update({
      where: { id: matched.id },
      data: { activeSessionId: sessionId },
    });

    await setSessionCookie({
      userId: matched.id,
      email: matched.email,
      fullName: matched.fullName,
      role: matched.role,
      sessionId,
    });

    return NextResponse.json({
      ok: true,
      email: matched.email,
    });
  } catch (err) {
    console.error("SuperAdmin unlock error:", err);
    return NextResponse.json(
      { error: "Gagal memverifikasi akses Super Admin." },
      { status: 500 }
    );
  }
}
