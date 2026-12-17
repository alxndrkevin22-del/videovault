import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword, setSessionCookie } from "@/lib/auth";
import { phoneLookupVariants } from "@/lib/phone";
import { sendVerificationOtpEmail } from "@/lib/mailer";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordRateLimitAttempt,
} from "@/lib/rate-limit";

const signinSchema = z
  .object({
    identifier: z.string().trim().min(1).optional(),
    email: z.string().trim().min(1).optional(),
    password: z.string().min(1, "Password is required"),
  })
  .refine((d) => Boolean(d.identifier || d.email), {
    message: "Masukkan Email atau No. HP",
  });

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signinSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Invalid input";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const rawIdentifier = (parsed.data.identifier || parsed.data.email || "").trim();
    const password = parsed.data.password;
    const isEmail = rawIdentifier.includes("@");
    const ip = getClientIp(request);
    const rateKey = `signin:${ip}:${rawIdentifier.toLowerCase()}`;

    const limit = await checkRateLimit(rateKey, 5, 15 * 60_000);
    if (!limit.allowed) {
      const mins = Math.max(1, Math.ceil((limit.retryAfterSec || 60) / 60));
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${mins} menit.`,
        },
        { status: 429 }
      );
    }

    const user = isEmail
      ? await prisma.user.findUnique({
          where: { email: rawIdentifier.toLowerCase() },
        })
      : await prisma.user.findFirst({
          where: {
            phone: { in: phoneLookupVariants(rawIdentifier) },
          },
        });

    if (!user) {
      await recordRateLimitAttempt(rateKey, 5, 15 * 60_000);
      return NextResponse.json(
        { error: "Email / No. HP atau password salah." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      await recordRateLimitAttempt(rateKey, 5, 15 * 60_000);
      return NextResponse.json(
        { error: "Email / No. HP atau password salah." },
        { status: 401 }
      );
    }

    if (user.isRevoked) {
      return NextResponse.json(
        {
          error:
            "Akun kamu sedang dinonaktifkan (revoked) oleh admin HAHAHA Digital. Hubungi kami jika ini kesalahan.",
        },
        { status: 403 }
      );
    }

    if (!user.emailVerified && user.role === "MEMBER") {
      const code = crypto.randomInt(100000, 999999).toString();
      await prisma.verificationCode.deleteMany({ where: { email: user.email } });
      await prisma.verificationCode.create({
        data: {
          email: user.email,
          code,
          expiresAt: new Date(Date.now() + 10 * 60_000),
        },
      });
      const mail = await sendVerificationOtpEmail(user.email, user.fullName, code);

      return NextResponse.json(
        {
          error: "Email belum diverifikasi. Masukkan kode OTP 6 digit untuk melanjutkan.",
          requiresVerification: true,
          email: user.email,
          emailDelivered: mail.delivered,
          stagingOtp: mail.delivered ? undefined : code,
        },
        { status: 403 }
      );
    }

    await clearRateLimit(rateKey);

    const sessionId = crypto.randomUUID();
    await prisma.user.update({
      where: { id: user.id },
      data: { activeSessionId: sessionId },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      sessionId,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Signin error:", err);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
