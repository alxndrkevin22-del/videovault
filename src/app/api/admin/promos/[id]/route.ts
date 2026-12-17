import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

const optionalPositiveInt = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : v),
  z.coerce.number().int().min(1).nullable().optional()
);

const patchPromoSchema = z.object({
  name: z.string().trim().min(2).optional(),
  type: z
    .enum(["DATE_BASED", "PURCHASE_NTH", "REFERRAL_CODE", "RANDOM_USER", "BUNDLE"])
    .optional(),
  discountPercent: z.coerce.number().int().min(1).max(90).optional(),
  code: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : null)),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
  nthPurchase: optionalPositiveInt,
  minItems: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.coerce.number().int().min(2).nullable().optional()
  ),
  luckyPer100: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.coerce.number().int().min(1).max(100).nullable().optional()
  ),
  videoId: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  maxUses: optionalPositiveInt,
  isStackable: z.boolean().optional(),
  isActive: z.boolean().optional(),
  rerollRandomUser: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin("promos:edit");
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = patchPromoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid promo update" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updateData: Record<string, unknown> = {};

  if (d.name !== undefined) updateData.name = d.name;
  if (d.type !== undefined) updateData.type = d.type;
  if (d.discountPercent !== undefined) updateData.discountPercent = d.discountPercent;
  if (d.code !== undefined) updateData.code = d.code;
  if (d.startsAt !== undefined) {
    updateData.startsAt = d.startsAt ? new Date(d.startsAt) : null;
  }
  if (d.endsAt !== undefined) {
    updateData.endsAt = d.endsAt ? new Date(d.endsAt) : null;
  }
  if (d.nthPurchase !== undefined) updateData.nthPurchase = d.nthPurchase;
  if (d.minItems !== undefined) updateData.minItems = d.minItems;
  if (d.luckyPer100 !== undefined) updateData.luckyPer100 = d.luckyPer100;
  if (d.videoId !== undefined) updateData.videoId = d.videoId;
  if (d.maxUses !== undefined) updateData.maxUses = d.maxUses;
  if (typeof d.isStackable === "boolean") updateData.isStackable = d.isStackable;
  if (typeof d.isActive === "boolean") updateData.isActive = d.isActive;

  if (d.rerollRandomUser) {
    const members = await prisma.user.findMany({
      where: { role: "MEMBER" },
      select: { id: true, email: true },
    });
    if (members.length > 0) {
      const lucky = members[Math.floor(Math.random() * members.length)];
      updateData.targetUserId = lucky.id;
      updateData.targetUserEmail = lucky.email;
    }
  }

  try {
    const promo = await prisma.promotion.update({
      where: { id },
      data: updateData,
    });
    return NextResponse.json({ promo });
  } catch {
    return NextResponse.json(
      { error: "Failed to update promo (kode referral mungkin sudah dipakai)." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin("promos:edit");
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    await prisma.promotion.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Promo not found" }, { status: 404 });
  }
}
