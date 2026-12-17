import crypto from "crypto";
import { normalizePhone } from "./phone";

export type PaymentProviderName = "mock" | "midtrans" | "xendit";

export interface PaymentCreateInput {
  orderId: string;
  orderCode: string;
  amountIdr: number;
  customer: {
    fullName: string;
    email: string;
    phone?: string | null;
  };
  items: Array<{
    id: string;
    title: string;
    priceIdr: number;
  }>;
}

export interface PaymentSessionResult {
  provider: PaymentProviderName;
  providerRef: string;
  paymentUrl: string;
}

export function getActivePaymentProvider(): PaymentProviderName {
  const raw = (process.env.PAYMENT_PROVIDER || "mock").toLowerCase();
  if (raw === "midtrans" || raw === "xendit") return raw;
  return "mock";
}

/**
 * Creates a payment session with the configured gateway.
 * - mock: routes to the local simulated Midtrans/Xendit checkout page (`/checkout/[orderCode]`)
 * - midtrans: calls Midtrans Snap API (`POST /snap/v1/transactions`)
 * - xendit: calls Xendit Invoice API (`POST /v2/invoices`)
 */
export async function createPaymentSession(
  input: PaymentCreateInput
): Promise<PaymentSessionResult> {
  const provider = getActivePaymentProvider();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (provider === "midtrans") {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) {
      throw new Error("MIDTRANS_SERVER_KEY is not configured.");
    }
    const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
    const endpoint = isProd
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";

    const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: input.orderCode,
          gross_amount: input.amountIdr,
        },
        customer_details: {
          first_name: input.customer.fullName,
          email: input.customer.email,
          phone: input.customer.phone || undefined,
        },
        item_details: input.items.map((item) => ({
          id: item.id,
          price: item.priceIdr,
          quantity: 1,
          name: item.title.slice(0, 50),
        })),
        callbacks: {
          finish: `${appUrl}/library?order=${encodeURIComponent(input.orderCode)}`,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Midtrans API error (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as { token: string; redirect_url: string };
    return {
      provider: "midtrans",
      providerRef: data.token,
      paymentUrl: data.redirect_url,
    };
  }

  if (provider === "xendit") {
    const secretKey = process.env.XENDIT_SECRET_KEY;
    if (!secretKey) {
      throw new Error("XENDIT_SECRET_KEY is not configured.");
    }
    const authHeader = Buffer.from(`${secretKey}:`).toString("base64");
    const normalizedPhone = normalizePhone(input.customer.phone);
    const validPhone =
      normalizedPhone && /^\+[1-9]\d{6,14}$/.test(normalizedPhone)
        ? normalizedPhone
        : undefined;
    const itemsSum = input.items.reduce((sum, i) => sum + i.priceIdr, 0);
    const xenditItems =
      itemsSum === input.amountIdr
        ? input.items.map((i) => ({
            name: i.title.slice(0, 255),
            quantity: 1,
            price: i.priceIdr,
          }))
        : undefined;

    const res = await fetch("https://api.xendit.co/v2/invoices", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify({
        external_id: input.orderCode,
        amount: input.amountIdr,
        payer_email: input.customer.email,
        description: `Video Vault Purchase (${input.items.length} item${input.items.length > 1 ? "s" : ""})`,
        currency: "IDR",
        invoice_duration: 86400,
        ...(xenditItems ? { items: xenditItems } : {}),
        success_redirect_url: `${appUrl}/library?order=${encodeURIComponent(input.orderCode)}`,
        failure_redirect_url: `${appUrl}/checkout/${encodeURIComponent(input.orderCode)}?status=failed`,
        customer: {
          given_names: input.customer.fullName,
          email: input.customer.email,
          mobile_number: validPhone,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Xendit API error (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as { id: string; invoice_url: string };
    return {
      provider: "xendit",
      providerRef: data.id,
      paymentUrl: data.invoice_url,
    };
  }

  // Mock gateway for local testing before live keys are added
  return {
    provider: "mock",
    providerRef: `MOCK-${input.orderCode}`,
    paymentUrl: `/checkout/${encodeURIComponent(input.orderCode)}`,
  };
}

/**
 * Verifies Midtrans webhook signature:
 * SHA512(order_id + status_code + gross_amount + serverKey)
 */
export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return false;
  const expected = crypto
    .createHash("sha512")
    .update(`${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`)
    .digest("hex");
  return expected === params.signatureKey;
}

/**
 * Verifies Xendit callback token header (`x-callback-token`).
 */
export function verifyXenditCallbackToken(headerToken: string | null): boolean {
  const expected = process.env.XENDIT_WEBHOOK_TOKEN;
  if (!expected || !headerToken) return false;
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(headerToken, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
