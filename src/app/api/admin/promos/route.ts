import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

const createPromoSchema = z.object({
  name: z.string().trim().min(2, "Nama promo minimal 2 karakter"),
  type: z.enum([
    "DATE_BASED",
    "PURCHASE_NTH",
    "REFERRAL_CODE",
    "RANDOM_USER",
    "BUNDLE",
  ]),
  discountPercent: z.coerce.number().int().min(1).max(90),
  code: z.string().trim().max(32).optional().or(z.literal("")),
  startsAt: z.string().optional().or(z.literal("")),
  endsAt: z.string().optional().or(z.literal("")),
  nthPurchase: z.coerce.number().int().min(1).max(100).optional(),
  minItems: z.coerce.number().int().min(2).max(50).optional(),
  luckyPer100: z.coerce.number().int().min(1).max(100).optional(),
  videoId: z.string().optional().or(z.literal("")),
  maxUses: z.coerce.number().int().min(1).optional(),
  isStackable: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const promos = await prisma.promotion.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ promos });
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin("promos:edit");
    if (!admin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createPromoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data promo tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    let code: string | null = null;
    let startsAt: Date | null = null;
    let endsAt: Date | null = null;
    let nthPurchase: number | null = null;
    let minItems: number | null = null;
    let luckyPer100: number | null = null;
    let targetUserId: string | null = null;
    let targetUserEmail: string | null = null;

    if (data.type === "REFERRAL_CODE") {
      if (!data.code || data.code.trim().length < 3) {
        return NextResponse.json(
          { error: "Kode referral minimal 3 karakter (contoh: ERNEST15)." },
          { status: 400 }
        );
      }
      code = data.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      const exists = await prisma.promotion.findUnique({ where: { code } });
      if (exists) {
        return NextResponse.json(
          { error: `Kode referral "${code}" sudah dipakai.` },
          { status: 409 }
        );
      }
    }

    if (data.type === "DATE_BASED") {
      if (!data.startsAt || !data.endsAt) {
        return NextResponse.json(
          { error: "Pilih tanggal mulai dan tanggal berakhir." },
          { status: 400 }
        );
      }
      startsAt = new Date(data.startsAt);
      endsAt = new Date(data.endsAt);
      // Include the entire end day
      endsAt.setHours(23, 59, 59, 999);
      if (endsAt < startsAt) {
        return NextResponse.json(
          { error: "Tanggal berakhir harus setelah tanggal mulai." },
          { status: 400 }
        );
      }
    }

    if (data.type === "PURCHASE_NTH") {
      nthPurchase = data.nthPurchase || 1;
    }

    if (data.type === "BUNDLE") {
      minItems = data.minItems || 2;
    }

    if (data.type === "RANDOM_USER") {
      luckyPer100 = data.luckyPer100 || 5;
      const members = await prisma.user.findMany({
        where: { role: "MEMBER" },
        select: { id: true, email: true },
      });
      if (members.length > 0) {
        const lucky = members[Math.floor(Math.random() * members.length)];
        targetUserId = lucky.id;
        targetUserEmail = lucky.email;
      }
    }

    const promo = await prisma.promotion.create({
      data: {
        name: data.name,
        type: data.type,
        discountPercent: data.discountPercent,
        code,
        startsAt,
        endsAt,
        nthPurchase,
        minItems,
        luckyPer100,
        targetUserId,
        targetUserEmail,
        videoId: data.videoId || null,
        maxUses: data.maxUses || null,
        isStackable: Boolean(data.isStackable),
        isActive: data.isActive ?? true,
      },
    });

    return NextResponse.json({ promo }, { status: 201 });
  } catch (err) {
    console.error("Create promo error:", err);
    return NextResponse.json(
      { error: "Gagal membuat promo." },
      { status: 500 }
    );
  }
}
