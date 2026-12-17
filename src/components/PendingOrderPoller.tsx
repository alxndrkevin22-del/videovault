"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function PendingOrderPoller({ orderCode }: { orderCode: string }) {
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    let active = true;
    const startedAt = Date.now();

    const interval = setInterval(async () => {
      if (!active) return;
      if (Date.now() - startedAt >= 60_000) {
        setTimedOut(true);
        clearInterval(interval);
        return;
      }

      try {
        const res = await fetch(
          `/api/orders/${encodeURIComponent(orderCode)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { order?: { status?: string } };
        if (data.order?.status === "PAID") {
          clearInterval(interval);
          router.refresh();
        } else if (
          data.order?.status === "FAILED" ||
          data.order?.status === "EXPIRED"
        ) {
          clearInterval(interval);
          router.refresh();
        }
      } catch {
        // Ignore transient network errors during polling
      }
    }, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [orderCode, router]);

  return (
    <div className="mt-6 flex items-center gap-3 border border-amber-500/50 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-amber-700" />
      <span>
        Pembayaran untuk order <strong className="font-mono">{orderCode}</strong>{" "}
        sedang dikonfirmasi...{" "}
        {timedOut
          ? "Silakan refresh halaman beberapa saat lagi jika video belum muncul."
          : "Halaman akan otomatis diperbarui."}
      </span>
    </div>
  );
}
