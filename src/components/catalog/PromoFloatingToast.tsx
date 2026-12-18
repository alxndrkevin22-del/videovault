"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Play, Sparkles, X } from "lucide-react";
import type { CatalogVideo } from "../CatalogSection";

interface PromoFloatingToastProps {
  video: CatalogVideo | null;
  label: string;
  intervalMin?: number;
  hidden: boolean;
  onPreview: (video: CatalogVideo) => void;
}

export function PromoFloatingToast({
  video,
  label,
  intervalMin,
  hidden,
  onPreview,
}: PromoFloatingToastProps) {
  const [dismissed, setDismissed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [dimmed, setDimmed] = useState(false);
  const [endingSoon, setEndingSoon] = useState(false);

  useEffect(() => {
    if (!video || hidden || dismissed) return;
    setEndingSoon(false);
    setDimmed(false);
    const endingTimer = setTimeout(() => setEndingSoon(true), 25_000);
    const hideTimer = setTimeout(() => setDismissed(true), 30_000);
    return () => {
      clearTimeout(endingTimer);
      clearTimeout(hideTimer);
    };
  }, [video, hidden, dismissed]);

  useEffect(() => {
    if (!video || hidden || dismissed) return;
    if (hovered) {
      setDimmed(false);
      return;
    }
    const dimTimer = setTimeout(() => setDimmed(true), 10_000);
    return () => clearTimeout(dimTimer);
  }, [video, hidden, dismissed, hovered]);

  useEffect(() => {
    if (!dismissed || !intervalMin || intervalMin <= 0) return;
    const timer = setTimeout(() => setDismissed(false), intervalMin * 60 * 1000);
    return () => clearTimeout(timer);
  }, [dismissed, intervalMin]);

  if (!video || hidden || dismissed) return null;

  const isFullOpacity = hovered || endingSoon || !dimmed;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`animate-promo-bounce fixed bottom-5 right-5 z-30 hidden w-80 border border-[#FF6228] bg-[#111111] p-3.5 text-[#FDFDFD] shadow-2xl transition-opacity duration-500 sm:block ${
        isFullOpacity ? "opacity-100" : "opacity-60"
      }`}
    >
      <div className="flex items-start gap-3">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className="h-14 w-14 shrink-0 border border-white/15 object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="font-heading inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF6228]">
              <Sparkles className="h-3 w-3" />
              {label}
            </span>
            <button
              onClick={() => setDismissed(true)}
              className="text-[#9A9A9A] hover:text-white cursor-pointer"
              aria-label="Dismiss promo"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="font-heading mt-0.5 truncate text-xs font-bold uppercase text-white">
            {video.title}
          </p>
          <div className="mt-2 flex items-center gap-2">
            {video.youtubeId && (
              <button
                type="button"
                onClick={() => onPreview(video)}
                className="font-heading inline-flex items-center gap-1 bg-[#FDFDFD] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#060606] hover:bg-[#E5E5E5] cursor-pointer"
              >
                <Play className="h-2.5 w-2.5 fill-current" />
                <span>Teaser</span>
              </button>
            )}
            <Link
              href={`/v/${video.shortCode || video.slug}`}
              className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#C4C4C4] underline underline-offset-4 hover:text-white"
            >
              Lihat Detail →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
