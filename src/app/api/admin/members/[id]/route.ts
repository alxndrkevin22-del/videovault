import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { sendAccountActionEmail } from "@/lib/mailer";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  action: z.enum(["revoke", "restore"]),
  reason: z.string().trim().max(160).optional(),
  detail: z.string().trim().max(500).optional(),
  notifyEmail: z.boolean().optional(),
});

const deleteSchema = z.object({
  reason: z.string().trim().min(3, "Alasan penghapusan wajib dipilih/diisi").max(160),
  detail: z.string().trim().max(500).optional(),
  confirmEmail: z.string().trim().email("Format email konfirmasi tidak valid"),
  forcePaidDelete: z.boolean().optional(),
  notifyEmail: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin("catalog:edit");
  if (!admin) {
    return NextResponse.json(
      { error: "Akses ditolak. Butuh izin edit." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, fullName: true, role: true },
    });

    if (!target) {
      return NextResponse.json({ error: "Member tidak ditemukan." }, { status: 404 });
    }
    if (target.role !== "MEMBER") {
      return NextResponse.json(
        { error: "Gunakan tab Tim & Akses Admin untuk mengelola akun admin." },
        { status: 400 }
      );
    }

    const { action, reason, detail, notifyEmail } = parsed.data;
    if (action === "revoke" && (!reason || reason.trim().length < 3)) {
      return NextResponse.json(
        { error: "Alasan revoke akun wajib dipilih atau diisi." },
        { status: 400 }
      );
    }

    const nextRevoked = action === "revoke";
    await prisma.user.update({
      where: { id: target.id },
      data: {
        isRevoked: nextRevoked,
        ...(nextRevoked ? { activeSessionId: null } : {}),
      },
    });

    let emailDelivered = false;
    if (notifyEmail !== false) {
      const mailRes = await sendAccountActionEmail({
        email: target.email,
        fullName: target.fullName,
        action: nextRevoked ? "REVOKED" : "RESTORED",
        reason:
          reason && reason.trim().length > 0
            ? reason.trim()
            : "Akses akun dipulihkan oleh admin",
        detail: detail?.trim() || undefined,
      });
      emailDelivered = mailRes.delivered;
    }

    revalidatePath("/admin");
    return NextResponse.json({
      ok: true,
      isRevoked: nextRevoked,
      emailDelivered,
    });
  } catch (err) {
    console.error("Patch member status error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui status akun member." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin("catalog:edit");
  if (!admin) {
    return NextResponse.json(
      { error: "Akses ditolak. Butuh izin edit." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = deleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        _count: { select: { entitlements: true } },
        orders: {
          where: { status: "PAID" },
          select: { totalIdr: true },
        },
      },
    });

    if (!target) {
      return NextResponse.json({ error: "Member tidak ditemukan." }, { status: 404 });
    }
    if (target.role !== "MEMBER") {
      return NextResponse.json(
        { error: "Gunakan tab Tim & Akses Admin untuk menghapus akun admin." },
        { status: 400 }
      );
    }

    const { reason, detail, confirmEmail, forcePaidDelete, notifyEmail } =
      parsed.data;

    if (confirmEmail.toLowerCase() !== target.email.toLowerCase()) {
      return NextResponse.json(
        { error: "Email konfirmasi tidak cocok dengan email akun member." },
        { status: 400 }
      );
    }

    const isPaidMember =
      target.orders.length > 0 || target._count.entitlements > 0;
    if (isPaidMember && !forcePaidDelete) {
      return NextResponse.json(
        {
          error:
            "Member ini memiliki transaksi berbayar. Centang konfirmasi khusus atau gunakan Revoke saja.",
        },
        { status: 409 }
      );
    }

    let emailDelivered = false;
    if (notifyEmail !== false) {
      const mailRes = await sendAccountActionEmail({
        email: target.email,
        fullName: target.fullName,
        action: "DELETED",
        reason: reason.trim(),
        detail: detail?.trim() || undefined,
      });
      emailDelivered = mailRes.delivered;
    }

    await prisma.user.delete({ where: { id: target.id } });
    await prisma.verificationCode.deleteMany({ where: { email: target.email } });

    revalidatePath("/admin");
    return NextResponse.json({
      ok: true,
      deletedEmail: target.email,
      emailDelivered,
    });
  } catch (err) {
    console.error("Delete member error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus akun member." },
      { status: 500 }
    );
  }
}
