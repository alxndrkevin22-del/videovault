import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getActivePaymentProvider } from "@/lib/payments";
import { fulfillOrderByCode } from "@/lib/orders";

const schema = z.object({
  orderCode: z.string().min(1),
  action: z.enum(["pay", "fail"]),
});

export async function POST(request: Request) {
  try {
    if (getActivePaymentProvider() !== "mock") {
      return NextResponse.json(
        { error: "Mock payment completion is disabled when a live provider is active." },
        { status: 403 }
      );
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const existing = await prisma.order.findUnique({
      where: { orderCode: parsed.data.orderCode },
    });

    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (parsed.data.action === "fail") {
      await prisma.order.update({
        where: { id: existing.id },
        data: { status: "FAILED" },
      });
      return NextResponse.json({ status: "FAILED" });
    }

    const fulfilled = await fulfillOrderByCode(existing.orderCode);
    return NextResponse.json({ status: fulfilled?.status ?? "PAID" });
  } catch (err) {
    console.error("Mock payment error:", err);
    return NextResponse.json(
      { error: "Gagal memproses pembayaran. Silakan coba klik sekali lagi." },
      { status: 500 }
    );
  }
}
