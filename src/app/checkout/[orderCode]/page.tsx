"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  QrCode,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/AppContext";
import { formatDuration, formatIdr } from "@/lib/format";

interface OrderDetail {
  id: string;
  orderCode: string;
  totalIdr: number;
  status: string;
  paymentProvider: string;
  paymentUrl?: string | null;
  items: Array<{
    id: string;
    priceIdr: number;
    video: {
      id: string;
      title: string;
      subtitle: string;
      resolution: string;
      durationSec: number;
    };
  }>;
}

const SIMULATED_METHODS = [
  { id: "qris", label: "QRIS (Instant)", icon: QrCode },
  { id: "va_bca", label: "BCA / Mandiri VA", icon: Landmark },
  { id: "card", label: "Credit / Debit Card", icon: CreditCard },
];

export default function CheckoutOrderPage() {
  const params = useParams<{ orderCode: string }>();
  const router = useRouter();
  const { refreshAuth, clearCart, addManyToCart, setCartOpen } = useApp();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState("qris");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/orders/${params.orderCode}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          setError("Order not found or you do not have access to it.");
          setLoading(false);
          return;
        }
        const data = await res.json();
        const loadedOrder = data.order as OrderDetail;
        const queryStatus = new URLSearchParams(window.location.search).get(
          "status"
        );
        if (
          loadedOrder &&
          loadedOrder.status !== "PAID" &&
          (loadedOrder.status === "FAILED" ||
            loadedOrder.status === "EXPIRED" ||
            queryStatus === "failed" ||
            queryStatus === "expired")
        ) {
          const itemIds = loadedOrder.items.map((item) => item.video.id);
          if (itemIds.length > 0) {
            addManyToCart(itemIds);
            setCartOpen(true);
          }
          const reason =
            loadedOrder.status === "EXPIRED" || queryStatus === "expired"
              ? "expired"
              : "failed";
          router.replace(
            `/?payment_status=${reason}&order=${encodeURIComponent(loadedOrder.orderCode)}#catalog`
          );
          return;
        }
        setOrder(loadedOrder);
        setLoading(false);
      } catch {
        setError("Failed to load order details.");
        setLoading(false);
      }
    }
    load();
  }, [params.orderCode, addManyToCart, setCartOpen, router]);

  const handleSimulate = async (action: "pay" | "fail") => {
    if (!order) return;
    setProcessing(true);
    setActionError(null);
    try {
      const res = await fetch("/api/payments/mock-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderCode: order.orderCode, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(data.error || "Could not process simulated payment.");
        setProcessing(false);
        return;
      }

      if (action === "pay") {
        clearCart();
        await refreshAuth();
        if (order.items.length === 1) {
          router.push(
            `/watch/${order.items[0].video.id}?unlocked=${encodeURIComponent(order.orderCode)}`
          );
        } else {
          router.push(`/library?unlocked=${encodeURIComponent(order.orderCode)}`);
        }
      } else {
        addManyToCart(order.items.map((i) => i.video.id));
        setCartOpen(true);
        router.replace(
          `/?payment_status=failed&order=${encodeURIComponent(order.orderCode)}#catalog`
        );
      }
    } catch {
      setActionError("Koneksi terputus saat memproses pembayaran. Coba klik lagi.");
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#121212]" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-sm text-red-700">{error || "Order unavailable."}</p>
        <Link
          href="/"
          className="font-heading mt-4 inline-block bg-[#000000] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="border border-[#DDDDDD] bg-[#FFFFFF] shadow-[0_12px_32px_rgba(0,0,0,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-6 py-5 text-[#FDFDFD]">
          <div>
            <p className="font-heading text-xs font-semibold uppercase tracking-[0.12em] text-[#C4C4C4]">
              {order.paymentProvider === "mock"
                ? `Pembayaran · Order ${order.orderCode}`
                : `Payment Gateway · ${order.paymentProvider.toUpperCase()}`}
            </p>
            <h1 className="font-heading mt-1 text-2xl font-bold uppercase">
              ORDER {order.orderCode}
            </h1>
          </div>
          <span
            className={`font-heading px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              order.status === "PAID"
                ? "bg-emerald-500 text-black"
                : order.status === "FAILED"
                ? "bg-red-500 text-white"
                : "bg-[#FF6228] text-white"
            }`}
          >
            {order.status}
          </span>
        </div>

        <div className="p-6 sm:p-8">
          <div className="space-y-3">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 border border-[#EEEEEE] bg-[#F5F5F5] p-4"
              >
                <div>
                  <p className="font-heading text-sm font-bold uppercase text-[#121212]">
                    {item.video.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#646463]">
                    {item.video.resolution} · {formatDuration(item.video.durationSec)}
                  </p>
                </div>
                <p className="font-heading text-sm font-bold text-[#060606]">
                  {formatIdr(item.priceIdr)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#DDDDDD] pt-4">
            <span className="font-heading text-sm font-semibold uppercase tracking-wider text-[#646463]">
              Total Due
            </span>
            <span className="font-heading text-2xl font-bold text-[#000000]">
              {formatIdr(order.totalIdr)}
            </span>
          </div>

          {order.status === "PAID" ? (
            <div className="mt-6 border border-emerald-500/40 bg-emerald-50 p-5 text-center">
              <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-700" />
              <p className="font-heading mt-2 text-sm font-bold uppercase text-emerald-900">
                Payment Confirmed — Videos Unlocked!
              </p>
              <Link
                href="/library"
                className="font-heading mt-4 inline-flex items-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#292929]"
              >
                Go to My Library
              </Link>
            </div>
          ) : order.paymentProvider === "xendit" && order.paymentUrl ? (
            <div className="mt-6 space-y-4">
              <p className="text-sm text-[#646463]">
                Selesaikan pembayaran melalui halaman invoice resmi Xendit di bawah ini.
              </p>
              <a
                href={order.paymentUrl}
                className="font-heading flex w-full items-center justify-center gap-2 bg-[#000000] py-3.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929]"
              >
                <span>Lanjutkan Pembayaran</span>
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          ) : (
            <div className="mt-6">
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-[#646463]">
                Pilih Metode Pembayaran
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                {SIMULATED_METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = method === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id)}
                      className={`font-heading flex items-center gap-2.5 border p-3.5 text-left text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                        active
                          ? "border-[#000000] bg-[#000000] text-[#FDFDFD]"
                          : "border-[#DDDDDD] bg-[#FFFFFF] text-[#121212] hover:border-[#000000]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {actionError && (
                <div className="mt-4 border border-red-400 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {actionError}
                </div>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => handleSimulate("pay")}
                  disabled={processing}
                  className="font-heading flex flex-1 items-center justify-center gap-2 bg-[#000000] py-3.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {processing ? "CONFIRMING..." : "SIMULATE SUCCESSFUL PAYMENT"}
                  </span>
                </button>
                <button
                  onClick={() => handleSimulate("fail")}
                  disabled={processing}
                  className="font-heading flex items-center justify-center gap-2 border border-[#CFCFCF] bg-[#FFFFFF] px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#646463] transition hover:border-red-500 hover:text-red-700 disabled:opacity-60 cursor-pointer"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Simulate Failure</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
