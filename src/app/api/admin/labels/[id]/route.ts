import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

const optionalPositiveInt = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : v),
  z.coerce.number().int().min(1).nullable().optional()
);

const optionalNonNegInt = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : v),
  z.coerce.number().int().min(0).nullable().optional()
);

const patchLabelSchema = z.object({
  label: z.string().trim().min(2).max(32).optional(),
  priority: z.coerce.number().int().min(1).max(99).optional(),
  isActive: z.boolean().optional(),
  showAsPopup: z.boolean().optional(),
  popupIntervalMin: z.coerce.number().int().min(0).max(1440).optional(),
  resolutionContains: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  keywordContains: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  topSalesRank: optionalPositiveInt,
  minSales: optionalNonNegInt,
  topClicksRank: optionalPositiveInt,
  minClicks: optionalNonNegInt,
  releasedWithinDays: optionalPositiveInt,
  releaseDaysOp: z.enum(["LTE", "GTE"]).optional(),
  minPriceIdr: optionalNonNegInt,
  maxPriceIdr: optionalPositiveInt,
  scopeType: z.enum(["ALL", "CATEGORY", "SELECTED_VIDEOS"]).optional(),
  scopeCategory: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  scopeVideoIds: z.array(z.string()).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin("labels:edit");
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = patchLabelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid label rule update" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updateData: Record<string, unknown> = {};

  if (d.label !== undefined) updateData.label = d.label.toUpperCase();
  if (d.priority !== undefined) updateData.priority = d.priority;
  if (typeof d.isActive === "boolean") updateData.isActive = d.isActive;
  if (typeof d.showAsPopup === "boolean") updateData.showAsPopup = d.showAsPopup;
  if (d.popupIntervalMin !== undefined)
    updateData.popupIntervalMin = d.popupIntervalMin;
  if (d.resolutionContains !== undefined)
    updateData.resolutionContains = d.resolutionContains;
  if (d.keywordContains !== undefined)
    updateData.keywordContains = d.keywordContains;
  if (d.topSalesRank !== undefined) updateData.topSalesRank = d.topSalesRank;
  if (d.minSales !== undefined) updateData.minSales = d.minSales;
  if (d.topClicksRank !== undefined) updateData.topClicksRank = d.topClicksRank;
  if (d.minClicks !== undefined) updateData.minClicks = d.minClicks;
  if (d.releasedWithinDays !== undefined)
    updateData.releasedWithinDays = d.releasedWithinDays;
  if (d.releaseDaysOp !== undefined)
    updateData.releaseDaysOp = d.releaseDaysOp;
  if (d.minPriceIdr !== undefined) updateData.minPriceIdr = d.minPriceIdr;
  if (d.maxPriceIdr !== undefined) updateData.maxPriceIdr = d.maxPriceIdr;

  if (d.scopeType !== undefined) {
    updateData.scopeType = d.scopeType;
    if (d.scopeType === "ALL") {
      updateData.scopeCategory = null;
      updateData.scopeVideoIds = null;
    } else if (d.scopeType === "CATEGORY") {
      updateData.scopeCategory = d.scopeCategory ?? null;
      updateData.scopeVideoIds = null;
    } else if (d.scopeType === "SELECTED_VIDEOS") {
      updateData.scopeCategory = null;
      updateData.scopeVideoIds = JSON.stringify(d.scopeVideoIds ?? []);
    }
  } else {
    if (d.scopeCategory !== undefined) updateData.scopeCategory = d.scopeCategory;
    if (d.scopeVideoIds !== undefined)
      updateData.scopeVideoIds = JSON.stringify(d.scopeVideoIds);
  }

  try {
    const rule = await prisma.catalogLabelRule.update({
      where: { id },
      data: updateData,
    });
    revalidatePath("/");
    return NextResponse.json({ rule });
  } catch {
    return NextResponse.json({ error: "Label rule not found" }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin("labels:edit");
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    await prisma.catalogLabelRule.delete({ where: { id } });
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Label rule not found" }, { status: 404 });
  }
}
