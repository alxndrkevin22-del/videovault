import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin("labels:edit");
    if (!admin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "orderedIds tidak valid" },
        { status: 400 }
      );
    }

    const { orderedIds } = parsed.data;
    await prisma.$transaction(
      orderedIds.map((id, idx) =>
        prisma.catalogLabelRule.update({
          where: { id },
          data: { priority: idx + 1 },
        })
      )
    );

    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Admin reorder label rules error:", err);
    return NextResponse.json(
      { error: "Gagal mengubah urutan prioritas rule." },
      { status: 500 }
    );
  }
}
