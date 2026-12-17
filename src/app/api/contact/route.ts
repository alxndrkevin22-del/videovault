import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  recordRateLimitAttempt,
} from "@/lib/rate-limit";

const contactSchema = z.object({
  senderName: z.string().trim().max(80).optional(),
  contactInfo: z
    .string()
    .trim()
    .min(5, "Masukkan email atau nomor HP/WA yang valid")
    .max(120, "Kontak terlalu panjang"),
  message: z
    .string()
    .trim()
    .min(3, "Pesan minimal 3 karakter")
    .max(2000, "Pesan maksimal 2000 karakter"),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rateKey = `contact:${ip}`;
    const limit = await checkRateLimit(rateKey, 5, 10 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak pesan dikirim. Coba lagi dalam ${limit.retryAfterSec ?? 60} detik.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    await recordRateLimitAttempt(rateKey, 5, 10 * 60_000);
    const user = await getCurrentUser();

    const created = await prisma.contactMessage.create({
      data: {
        senderName: parsed.data.senderName || user?.fullName || null,
        contactInfo: parsed.data.contactInfo,
        message: parsed.data.message,
        userId: user?.id || null,
      },
    });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    console.error("Contact message error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim pesan. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
