import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import {
  ADMIN_PERMISSIONS,
  ADMIN_ROLES,
  getEffectivePermissions,
  requireAdmin,
} from "@/lib/admin";

const patchTeamSchema = z.object({
  fullName: z.string().trim().min(2).optional(),
  phone: z.string().trim().nullable().optional(),
  role: z.enum(ADMIN_ROLES).optional(),
  permissions: z.array(z.enum(ADMIN_PERMISSIONS)).optional(),
  isRevoked: z.boolean().optional(),
  newPassword: z
    .string()
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined)),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin("team:manage");
  if (!admin) {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = patchTeamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (d.newPassword && d.newPassword.length < 8) {
    return NextResponse.json(
      { error: "Password baru minimal 8 karakter" },
      { status: 400 }
    );
  }

  if (id === admin.id) {
    if (d.isRevoked === true) {
      return NextResponse.json(
        { error: "Tidak dapat me-revoke akun kamu sendiri." },
        { status: 400 }
      );
    }
    if (d.role && d.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Tidak dapat menurunkan role Super Admin milik sendiri." },
        { status: 400 }
      );
    }
  }

  const updateData: Record<string, unknown> = {};
  if (d.fullName !== undefined) updateData.fullName = d.fullName;
  if (d.phone !== undefined) updateData.phone = d.phone || null;
  if (d.role !== undefined) updateData.role = d.role;
  if (d.permissions !== undefined) {
    updateData.adminPermissions = JSON.stringify(d.permissions);
  }
  if (typeof d.isRevoked === "boolean") updateData.isRevoked = d.isRevoked;
  if (d.newPassword) {
    updateData.passwordHash = await hashPassword(d.newPassword);
  }

  try {
    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        adminPermissions: true,
        isRevoked: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      member: {
        ...updated,
        phone: updated.phone || "-",
        permissions: getEffectivePermissions(updated),
      },
    });
  } catch {
    return NextResponse.json({ error: "Akun admin tidak ditemukan" }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin("team:manage");
  if (!admin) {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  if (id === admin.id) {
    return NextResponse.json(
      { error: "Tidak dapat menghapus akun kamu sendiri." },
      { status: 400 }
    );
  }

  try {
    const target = await prisma.user.findUnique({
      where: { id },
      include: { _count: { select: { orders: true, entitlements: true } } },
    });
    if (!target) {
      return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
    }

    if (target._count.orders > 0 || target._count.entitlements > 0) {
      await prisma.user.update({
        where: { id },
        data: {
          role: "MEMBER",
          isRevoked: true,
          adminPermissions: null,
        },
      });
    } else {
      await prisma.user.delete({ where: { id } });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus akun admin" }, { status: 500 });
  }
}
