import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import {
  ADMIN_PERMISSIONS,
  ADMIN_ROLES,
  getEffectivePermissions,
  requireAdmin,
  ROLE_DEFAULT_PERMISSIONS,
} from "@/lib/admin";

const createTeamSchema = z.object({
  fullName: z.string().trim().min(2, "Nama minimal 2 karakter"),
  email: z.string().trim().email("Email tidak valid").transform((e) => e.toLowerCase()),
  password: z.string().min(8, "Password minimal 8 karakter"),
  phone: z.string().trim().optional(),
  role: z.enum(ADMIN_ROLES).default("ADMIN_VIEWER"),
  permissions: z.array(z.enum(ADMIN_PERMISSIONS)).optional(),
});

export async function GET() {
  const admin = await requireAdmin("team:manage");
  if (!admin) {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    where: { role: { in: [...ADMIN_ROLES] } },
    orderBy: { createdAt: "asc" },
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

  const teamMembers = users.map((u) => ({
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone || "-",
    role: u.role,
    permissions: getEffectivePermissions(u),
    isRevoked: u.isRevoked,
    createdAt: u.createdAt,
  }));

  return NextResponse.json({ teamMembers });
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin("team:manage");
    if (!admin) {
      return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createTeamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid team member fields" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email: d.email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar di sistem." },
        { status: 409 }
      );
    }

    const perms =
      d.permissions && d.permissions.length > 0
        ? d.permissions
        : ROLE_DEFAULT_PERMISSIONS[d.role];

    const passwordHash = await hashPassword(d.password);
    const created = await prisma.user.create({
      data: {
        email: d.email,
        fullName: d.fullName,
        phone: d.phone || null,
        passwordHash,
        role: d.role,
        adminPermissions: JSON.stringify(perms),
        isRevoked: false,
      },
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

    return NextResponse.json(
      {
        member: {
          ...created,
          phone: created.phone || "-",
          permissions: getEffectivePermissions(created),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Admin create team member error:", err);
    return NextResponse.json(
      { error: "Gagal membuat akun admin." },
      { status: 500 }
    );
  }
}
