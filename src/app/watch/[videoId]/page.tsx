"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Lock } from "lucide-react";
import {
  SecureFullscreenPlayer,
  type PlaybackSessionData,
} from "@/components/SecureFullscreenPlayer";

export default function WatchVideoPage() {
  const params = useParams<{ videoId: string }>();
  const [session, setSession] = useState<PlaybackSessionData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlockedOrder, setUnlockedOrder] = useState<string | null>(null);

  useEffect(() => {
    setUnlockedOrder(
      new URLSearchParams(window.location.search).get("unlocked")
    );
  }, []);

  useEffect(() => {
    async function initSession() {
      try {
        const res = await fetch(`/api/videos/${params.videoId}/playback`, {
          method: "POST",
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Unable to open video playback.");
          setLoading(false);
          return;
        }
        setSession(data);
      } catch {
        setError("Network error while authorizing playback.");
      } finally {
        setLoading(false);
      }
    }
    initSession();
  }, [params.videoId]);

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#111111] text-[#FDFDFD]">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/library"
            className="font-heading inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C4C4C4] transition hover:text-[#FDFDFD]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to My Library</span>
          </Link>
        </div>

        {loading ? (
          <div className="flex aspect-video flex-col items-center justify-center border border-white/15 bg-[#000000]">
            <Loader2 className="h-7 w-7 animate-spin text-[#FDFDFD]" />
            <p className="font-heading mt-3 text-xs uppercase tracking-wider text-[#9A9A9A]">
              Verifying purchase &amp; issuing signed stream URL...
            </p>
          </div>
        ) : error || !session ? (
          <div className="flex aspect-video flex-col items-center justify-center border border-white/15 bg-[#000000] p-6 text-center">
            <Lock className="h-9 w-9 text-[#FF6228]" />
            <h2 className="font-heading mt-3 text-xl font-bold uppercase text-white">
              Access Restricted
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-[#9A9A9A]">
              {error || "You need to purchase this video to stream it."}
            </p>
            <div className="mt-6 flex gap-3">
              <Link
                href="/#catalog"
                className="font-heading bg-[#FDFDFD] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#060606] hover:bg-[#E5E5E5]"
              >
                Browse Catalog
              </Link>
              <Link
                href="/auth/signin"
                className="font-heading border border-white/30 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10"
              >
                Sign In
              </Link>
            </div>
          </div>
        ) : (
          <div>
            {unlockedOrder && (
              <div className="mb-5 flex items-center gap-3 border border-emerald-500/40 bg-emerald-950/60 px-4 py-3 text-xs text-emerald-200 sm:text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  Pembayaran untuk order{" "}
                  <strong className="font-mono text-white">
                    {unlockedOrder}
                  </strong>{" "}
                  terkonfirmasi! Video siap ditonton.
                </span>
              </div>
            )}
            <SecureFullscreenPlayer session={session} />
            <div className="mt-6 border-t border-white/10 pt-5">
              <h1 className="font-heading text-2xl font-bold uppercase text-white sm:text-3xl">
                {session.video.title}
              </h1>
              <p className="mt-1 text-sm text-[#9A9A9A]">
                {session.video.subtitle}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
