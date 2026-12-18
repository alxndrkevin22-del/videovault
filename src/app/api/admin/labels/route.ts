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

const createLabelSchema = z.object({
  label: z.string().trim().min(2, "Nama label minimal 2 karakter").max(32),
  priority: z.coerce.number().int().min(1).max(99).optional(),
  isActive: z.boolean().default(true),
  showAsPopup: z.boolean().default(false),
  popupIntervalMin: z.coerce.number().int().min(0).max(1440).default(5),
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
  releaseDaysOp: z.enum(["LTE", "GTE"]).default("LTE"),
  minPriceIdr: optionalNonNegInt,
  maxPriceIdr: optionalPositiveInt,
  scopeType: z.enum(["ALL", "CATEGORY", "SELECTED_VIDEOS"]).default("ALL"),
  scopeCategory: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  scopeVideoIds: z.array(z.string()).optional().default([]),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const rules = await prisma.catalogLabelRule.findMany({
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ rules });
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin("labels:edit");
    if (!admin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createLabelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid label rule fields" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const nextPriority =
      d.priority ?? (await prisma.catalogLabelRule.count()) + 1;
    const rule = await prisma.catalogLabelRule.create({
      data: {
        label: d.label.toUpperCase(),
        priority: nextPriority,
        isActive: d.isActive,
        showAsPopup: d.showAsPopup,
        popupIntervalMin: d.popupIntervalMin,
        resolutionContains: d.resolutionContains ?? null,
        keywordContains: d.keywordContains ?? null,
        topSalesRank: d.topSalesRank ?? null,
        minSales: d.minSales ?? null,
        topClicksRank: d.topClicksRank ?? null,
        minClicks: d.minClicks ?? null,
        releasedWithinDays: d.releasedWithinDays ?? null,
        releaseDaysOp: d.releaseDaysOp,
        minPriceIdr: d.minPriceIdr ?? null,
        maxPriceIdr: d.maxPriceIdr ?? null,
        scopeType: d.scopeType,
        scopeCategory: d.scopeType === "CATEGORY" ? d.scopeCategory ?? null : null,
        scopeVideoIds:
          d.scopeType === "SELECTED_VIDEOS"
            ? JSON.stringify(d.scopeVideoIds)
            : null,
      },
    });

    revalidatePath("/");
    return NextResponse.json({ rule }, { status: 201 });
  } catch (err) {
    console.error("Admin create label rule error:", err);
    return NextResponse.json(
      { error: "Failed to create catalog label rule." },
      { status: 500 }
    );
  }
}
