import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyXenditCallbackToken } from "@/lib/payments";
import { fulfillOrderByCode } from "@/lib/orders";

export async function POST(request: Request) {
  try {
    const callbackToken = request.headers.get("x-callback-token");
    if (!verifyXenditCallbackToken(callbackToken)) {
      return NextResponse.json({ error: "Invalid callback token" }, { status: 403 });
    }

    const body = (await request.json()) as {
      external_id?: string;
      status?: string;
    };

    if (!body.external_id || !body.status) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    if (body.status === "PAID" || body.status === "SETTLED") {
      await fulfillOrderByCode(body.external_id);
    } else if (body.status === "EXPIRED") {
      await prisma.order.updateMany({
        where: { orderCode: body.external_id, status: "PENDING" },
        data: { status: "EXPIRED" },
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Xendit webhook error:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
