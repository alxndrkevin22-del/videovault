"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function PendingOrderPoller({
  orderCode,
  singleVideoId,
}: {
  orderCode: string;
  singleVideoId?: string | null;
}) {
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    let active = true;
    const startedAt = Date.now();
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const poll = async () => {
      if (!active) return;
      if (Date.now() - startedAt >= 60_000) {
        setTimedOut(true);
        if (intervalId) clearInterval(intervalId);
        return;
      }

      try {
        const res = await fetch(
          `/api/orders/${encodeURIComponent(orderCode)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          order?: {
            status?: string;
            items?: Array<{ video?: { id?: string }; videoId?: string }>;
          };
        };

        if (data.order?.status === "PAID") {
          if (intervalId) clearInterval(intervalId);
          const resolvedVideoId =
            singleVideoId ??
            (data.order.items?.length === 1
              ? data.order.items[0].videoId || data.order.items[0].video?.id || null
              : null);
          if (resolvedVideoId) {
            router.replace(
              `/watch/${resolvedVideoId}?unlocked=${encodeURIComponent(orderCode)}`
            );
          } else {
            router.refresh();
          }
        } else if (
          data.order?.status === "FAILED" ||
          data.order?.status === "EXPIRED"
        ) {
          if (intervalId) clearInterval(intervalId);
          router.replace(
            `/checkout/${encodeURIComponent(orderCode)}?status=${data.order.status.toLowerCase()}`
          );
        }
      } catch {
        // Ignore transient network errors during polling
      }
    };

    void poll();
    intervalId = setInterval(() => {
      void poll();
    }, 2000);

    return () => {
      active = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [orderCode, singleVideoId, router]);

  return (
    <div className="mt-6 flex items-center gap-3 border border-amber-500/50 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-amber-700" />
      <span>
        Pembayaran untuk order <strong className="font-mono">{orderCode}</strong>{" "}
        sedang dikonfirmasi...{" "}
        {timedOut
          ? "Silakan refresh halaman beberapa saat lagi jika video belum muncul."
          : singleVideoId
            ? "Halaman akan otomatis membuka video kamu."
            : "Halaman akan otomatis diperbarui."}
      </span>
    </div>
  );
}
