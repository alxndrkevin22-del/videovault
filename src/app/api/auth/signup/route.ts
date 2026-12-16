import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { sendVerificationOtpEmail } from "@/lib/mailer";
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitAttempt,
} from "@/lib/rate-limit";

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rateKey = `signup:${ip}`;
    const limit = await checkRateLimit(rateKey, 5, 15 * 60_000);
    if (!limit.allowed) {
      const mins = Math.max(1, Math.ceil((limit.retryAfterSec || 60) / 60));
      return NextResponse.json(
        {
          error: `Terlalu banyak pendaftaran dari IP ini. Coba lagi dalam ${mins} menit.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Invalid input";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { fullName, email, phone, password } = parsed.data;
    const normalizedPhone = normalizePhone(phone);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.emailVerified) {
      return NextResponse.json(
        { error: "Email ini sudah terdaftar. Silakan Sign In." },
        { status: 409 }
      );
    }

    await recordRateLimitAttempt(rateKey, 5, 15 * 60_000);
    const passwordHash = await hashPassword(password);

    const user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            fullName,
            phone: normalizedPhone,
            passwordHash,
            emailVerified: false,
          },
          select: { id: true, email: true, fullName: true },
        })
      : await prisma.user.create({
          data: {
            fullName,
            email,
            phone: normalizedPhone,
            passwordHash,
            emailVerified: false,
          },
          select: { id: true, email: true, fullName: true },
        });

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
        requiresVerification: true,
        email: user.email,
        emailDelivered: mail.delivered,
        stagingOtp: mail.delivered ? undefined : code,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
