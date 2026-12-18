"use client";

import Link from "next/link";
import { Play, Plus, X } from "lucide-react";
import { formatDuration, formatFileSize, formatIdr } from "@/lib/format";
import type { CatalogVideo } from "../CatalogSection";

interface TeaserPreviewModalProps {
  video: CatalogVideo | null;
  crossSell: CatalogVideo[];
  ownedVideoIds: string[];
  cartIds: string[];
  onClose: () => void;
  onToggleCart: (videoId: string) => void;
}

export function TeaserPreviewModal({
  video,
  crossSell,
  ownedVideoIds,
  cartIds,
  onClose,
  onToggleCart,
}: TeaserPreviewModalProps) {
  if (!video) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/90 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl border border-white/20 bg-[#111111] text-[#FDFDFD] shadow-2xl"
      >
        <div className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5">
          <div>
            <p className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF6228]">
              Official Teaser Preview · {video.category}
            </p>
            <h3 className="font-heading text-base font-bold uppercase text-white">
              {video.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#C4C4C4] hover:text-white cursor-pointer"
            aria-label="Close teaser"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="aspect-video w-full bg-black">
          {video.youtubeId ? (
            <iframe
              src={`https://www.youtube.com/embed/${video.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
              title={video.title}
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#9A9A9A]">
              Teaser belum tersedia.
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 p-5">
          <div>
            <p className="text-xs text-[#9A9A9A]">
              {formatDuration(video.durationSec)} ·{" "}
              {formatFileSize(video.fileSizeMb)} · {video.resolution}
            </p>
            <p className="font-heading mt-0.5 text-xl font-bold text-white">
              {formatIdr(video.priceIdr)}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {ownedVideoIds.includes(video.id) ? (
              <Link
                href={`/watch/${video.id}`}
                className="font-heading inline-flex items-center gap-2 bg-[#FDFDFD] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#060606] hover:bg-[#E5E5E5]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Watch Fullscreen</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!cartIds.includes(video.id)) {
                    onToggleCart(video.id);
                  }
                  onClose();
                }}
                className="font-heading inline-flex items-center gap-2 bg-[#FF6228] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-white hover:bg-[#e5531f] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {cartIds.includes(video.id)
                    ? "Sudah di Keranjang"
                    : "Pilih & Buka Full Show"}
                </span>
              </button>
            )}
          </div>
        </div>

        {crossSell.length > 0 && (
          <div className="border-t border-white/10 bg-[#0A0A0A] px-5 py-4">
            <p className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A9A9A]">
              Sering Ditonton Bersama · Tambah Untuk Hemat Bundle 10%–20%
            </p>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              {crossSell.map((item) => {
                const inCart = cartIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 border border-white/10 bg-[#141414] p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-10 w-10 shrink-0 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="font-heading truncate text-xs font-bold uppercase text-white">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#FF6228]">
                          {formatIdr(item.priceIdr)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleCart(item.id)}
                      className={`font-heading shrink-0 px-2.5 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                        inCart
                          ? "bg-[#FF6228] text-white"
                          : "bg-[#FDFDFD] text-[#060606] hover:bg-[#E5E5E5]"
                      }`}
                    >
                      {inCart ? "✓ Added" : "+ Add"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
