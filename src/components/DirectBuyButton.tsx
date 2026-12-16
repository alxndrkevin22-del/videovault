"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CreditCard, Lock, Play } from "lucide-react";
import { useApp } from "./AppContext";

export function DirectBuyButton({
  videoId,
  shortCode,
}: {
  videoId: string;
  shortCode: string;
}) {
  const { user, ownedVideoIds } = useApp();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOwned = ownedVideoIds.includes(videoId);

  if (isOwned) {
    return (
      <Link
        href={`/watch/${videoId}`}
        className="font-heading flex w-full items-center justify-center gap-2 bg-[#000000] py-4 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929]"
      >
        <Play className="h-4 w-4 fill-current" />
        <span>WATCH IN FULLSCREEN</span>
        <ArrowRight className="h-4 w-4" />
      </Link>
    );
  }

  const handleBuyNow = async () => {
    setError(null);
    if (!user) {
      router.push(`/auth/signin?next=/v/${encodeURIComponent(shortCode)}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoIds: [videoId] }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to start checkout.");
        setLoading(false);
        return;
      }
      if (data.paymentUrl.startsWith("http")) {
        window.location.href = data.paymentUrl;
      } else {
        router.push(data.paymentUrl);
      }
    } catch {
      setError("Network error while creating checkout.");
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        onClick={handleBuyNow}
        disabled={loading}
        className="font-heading flex w-full items-center justify-center gap-2 bg-[#000000] py-4 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
      >
        {user ? (
          <>
            <CreditCard className="h-4 w-4" />
            <span>{loading ? "PREPARING CHECKOUT..." : "BELI SEKARANG"}</span>
            <ArrowRight className="h-4 w-4" />
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" />
            <span>SIGN IN &amp; BELI SEKARANG</span>
          </>
        )}
      </button>
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
    </div>
  );
}
