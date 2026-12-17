import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const profileSchema = z.object({
  gender: z.string().trim().max(40).optional(),
  domicile: z.string().trim().max(80).optional(),
  ageGroup: z
    .enum([
      "Gen Alpha",
      "Kaum Gen Z",
      "Milenial Gank",
      "Budak Korporat",
      "Menolak Tua",
    ])
    .optional(),
});

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data profil tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updateData: Record<string, string | null> = {};
    if (d.gender !== undefined) {
      updateData.gender = d.gender.length > 0 ? d.gender : null;
    }
    if (d.domicile !== undefined) {
      updateData.domicile = d.domicile.length > 0 ? d.domicile : null;
    }
    if (d.ageGroup !== undefined) {
      updateData.ageGroup = d.ageGroup;
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        gender: true,
        domicile: true,
        ageGroup: true,
        role: true,
      },
    });

    return NextResponse.json({ ok: true, user: updated });
  } catch (err) {
    console.error("Update profile error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan data profil." },
      { status: 500 }
    );
  }
}
