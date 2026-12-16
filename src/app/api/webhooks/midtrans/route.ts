import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyMidtransSignature } from "@/lib/payments";
import { fulfillOrderByCode } from "@/lib/orders";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      order_id?: string;
      status_code?: string;
      gross_amount?: string;
      signature_key?: string;
      transaction_status?: string;
      fraud_status?: string;
    };

    if (
      !body.order_id ||
      !body.status_code ||
      !body.gross_amount ||
      !body.signature_key
    ) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const valid = verifyMidtransSignature({
      orderId: body.order_id,
      statusCode: body.status_code,
      grossAmount: body.gross_amount,
      signatureKey: body.signature_key,
    });

    if (!valid) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }

    const status = body.transaction_status;
    if (
      status === "settlement" ||
      (status === "capture" && body.fraud_status === "accept")
    ) {
      await fulfillOrderByCode(body.order_id);
    } else if (status === "expire" || status === "cancel" || status === "deny") {
      await prisma.order.updateMany({
        where: { orderCode: body.order_id, status: "PENDING" },
        data: { status: status === "expire" ? "EXPIRED" : "FAILED" },
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Midtrans webhook error:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
