import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendVerificationOtpEmail } from "@/lib/mailer";
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitAttempt,
} from "@/lib/rate-limit";

const resendSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Email tidak valid" }, { status: 400 });
    }

    const { email } = parsed.data;
    const ip = getClientIp(request);
    const rateKey = `resend:${ip}:${email}`;

    const limit = await checkRateLimit(rateKey, 3, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Terlalu sering kirim ulang OTP. Tunggu beberapa menit." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { email: true, fullName: true, emailVerified: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
    }
    if (user.emailVerified) {
      return NextResponse.json(
        { error: "Email ini sudah terverifikasi. Silakan Sign In." },
        { status: 400 }
      );
    }

    await recordRateLimitAttempt(rateKey, 3, 15 * 60_000);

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

    return NextResponse.json({
      ok: true,
      emailDelivered: mail.delivered,
      stagingOtp: mail.delivered ? undefined : code,
    });
  } catch (err) {
    console.error("Resend OTP error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim ulang OTP." },
      { status: 500 }
    );
  }
}
