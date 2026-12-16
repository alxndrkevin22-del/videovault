import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderCode: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { orderCode } = await context.params;
  const order = await prisma.order.findUnique({
    where: { orderCode },
    include: {
      items: {
        include: {
          video: {
            select: {
              id: true,
              title: true,
              subtitle: true,
              resolution: true,
              durationSec: true,
              priceIdr: true,
            },
          },
        },
      },
    },
  });

  if (!order || order.userId !== user.id) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ order });
}
