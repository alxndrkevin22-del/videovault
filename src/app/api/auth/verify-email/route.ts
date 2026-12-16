import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordRateLimitAttempt,
} from "@/lib/rate-limit";

const verifySchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  code: z.string().trim().length(6, "Masukkan 6 digit kode OTP"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Kode OTP tidak valid" },
        { status: 400 }
      );
    }

    const { email, code } = parsed.data;
    const ip = getClientIp(request);
    const rateKey = `verify:${ip}:${email}`;

    const limit = await checkRateLimit(rateKey, 8, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan OTP. Coba lagi nanti." },
        { status: 429 }
      );
    }

    const record = await prisma.verificationCode.findFirst({
      where: { email },
      orderBy: { createdAt: "desc" },
    });

    if (!record || record.code !== code || record.expiresAt < new Date()) {
      await recordRateLimitAttempt(rateKey, 8, 15 * 60_000);
      return NextResponse.json(
        { error: "Kode OTP salah atau sudah kedaluwarsa." },
        { status: 400 }
      );
    }

    await clearRateLimit(rateKey);
    const sessionId = crypto.randomUUID();

    const user = await prisma.user.update({
      where: { email },
      data: {
        emailVerified: true,
        activeSessionId: sessionId,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
      },
    });

    await prisma.verificationCode.deleteMany({ where: { email } });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      sessionId,
    });

    return NextResponse.json({ user });
  } catch (err) {
    console.error("Verify email error:", err);
    return NextResponse.json(
      { error: "Gagal memverifikasi email." },
      { status: 500 }
    );
  }
}
