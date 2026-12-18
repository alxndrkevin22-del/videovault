"use client";

import { useState } from "react";
import type { OverviewData } from "./types";

const VIDEO_PALETTE = [
  "#FF6228",
  "#2563EB",
  "#7C3AED",
  "#0891B2",
  "#D97706",
  "#DB2777",
  "#4F46E5",
  "#0D9488",
];

function formatMbOrGb(mb: number): string {
  return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(2)} MB`;
}

export function AdminStoragePanel({
  data,
  onClose,
}: {
  data: OverviewData;
  onClose: () => void;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const blobCap = data.storage.blobCapacityMb || 1000;
  const dbCap = data.storage.dbCapacityMb || 512;
  const totalCapMb = blobCap + dbCap;
  const dbMb = data.storage.dbSizeMb ?? 0;
  const miscMb = data.storage.miscMb ?? 0;
  const videoList = data.storage.videoBreakdown ?? [];
  const videoSumMb = videoList.reduce((sum, v) => sum + v.sizeMb, 0);
  const totalUsedMb = Number((videoSumMb + dbMb + miscMb).toFixed(2));
  const freeMb = Math.max(0, Number((totalCapMb - totalUsedMb).toFixed(2)));

  const segments = [
    ...videoList.map((v, idx) => ({
      key: `vid-${v.id}`,
      label: v.title,
      sizeMb: v.sizeMb,
      color: VIDEO_PALETTE[idx % VIDEO_PALETTE.length],
      detail: `Master Video (${v.fileCount} file di cloud storage)`,
    })),
    {
      key: "db-postgres",
      label: "Database Customer (PostgreSQL)",
      sizeMb: dbMb,
      color: "#10B981",
      detail: `${data.stats.totalMembers} member · ${data.stats.totalVideos} video · ${data.orders.length} order · ${data.playbackLogs.length} log`,
    },
    {
      key: "misc-assets",
      label: "Miscellaneous (Poster, Audio & Aset)",
      sizeMb: miscMb,
      color: "#F59E0B",
      detail: "Poster katalog, logo/audio promo navbar & aset staging",
    },
  ];

  const activeSeg =
    segments.find((s) => s.key === hoveredKey) ||
    (hoveredKey === "free-space"
      ? {
          key: "free-space",
          label: "Ruang Tersedia (Free)",
          sizeMb: freeMb,
          color: "#D4D4D8",
          detail: `Sisa kapasitas staging (Blob ${blobCap} MB + DB ${dbCap} MB)`,
        }
      : null);

  return (
    <div className="mt-5 border border-[#000000] bg-[#FFFFFF] shadow-[0_10px_28px_rgba(0,0,0,0.06)]">
      <div className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD]">
        <div>
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
            Vault Storage Status (Live)
          </h2>
          <p className="text-[11px] text-[#C4C4C4]">
            Distribusi pemakaian storage real-time per video, database customer &amp; aset.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-[#C4C4C4] hover:text-white cursor-pointer"
        >
          Tutup ✕
        </button>
      </div>

      <div className="space-y-4 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="font-heading text-2xl font-bold text-[#000000]">
              {formatMbOrGb(totalUsedMb)}
            </span>{" "}
            <span className="text-sm text-[#646463]">
              terpakai dari {formatMbOrGb(totalCapMb)} (Live Staging)
            </span>
          </div>
          <span className="font-heading bg-[#111111] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FF6228]">
            Go-Live Target: {data.storage.vaultCapacityGb} GB Cloudflare R2
          </span>
        </div>

        <div className="relative">
          <div className="flex h-8 w-full overflow-hidden rounded-md border border-[#CCCCCC] bg-[#E5E7EB]">
            {segments.map((seg) => {
              if (seg.sizeMb <= 0) return null;
              const pct = (seg.sizeMb / totalCapMb) * 100;
              const isHovered = hoveredKey === seg.key;
              return (
                <div
                  key={seg.key}
                  onMouseEnter={() => setHoveredKey(seg.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  style={{
                    width: `${Math.max(1.2, pct)}%`,
                    minWidth: "12px",
                    backgroundColor: seg.color,
                  }}
                  className={`h-full border-r border-white/60 transition-all duration-150 cursor-pointer ${
                    isHovered ? "brightness-110 ring-2 ring-inset ring-black/60" : ""
                  }`}
                />
              );
            })}
            <div
              onMouseEnter={() => setHoveredKey("free-space")}
              onMouseLeave={() => setHoveredKey(null)}
              className="flex-1 h-full bg-[#E5E7EB] cursor-pointer"
            />
          </div>

          <div className="mt-3 min-h-[44px] flex items-center">
            {activeSeg ? (
              <div className="flex w-full flex-wrap items-center justify-between gap-2 border border-[#000000] bg-[#111111] px-4 py-2.5 text-xs text-[#FDFDFD]">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 shrink-0 rounded-sm"
                    style={{ backgroundColor: activeSeg.color }}
                  />
                  <span className="font-heading font-bold uppercase tracking-wider">
                    {activeSeg.label}
                  </span>
                  <span className="text-[#C4C4C4]">— {activeSeg.detail}</span>
                </div>
                <span className="font-mono font-bold text-[#FF6228]">
                  {formatMbOrGb(activeSeg.sizeMb)} (
                  {((activeSeg.sizeMb / totalCapMb) * 100).toFixed(2)}%)
                </span>
              </div>
            ) : (
              <div className="w-full border border-dashed border-[#DDDDDD] bg-[#FAFAFA] px-4 py-2.5 text-xs text-[#757575]">
                Arahkan kursor ke blok warna di bar storage untuk melihat detail ukuran masing-masing item.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-[#EEEEEE] pt-3">
          {[
            ...segments,
            {
              key: "free-space",
              label: "Tersedia",
              sizeMb: freeMb,
              color: "#D4D4D8",
              detail: "",
            },
          ].map((seg) => (
            <div
              key={seg.key}
              onMouseEnter={() => setHoveredKey(seg.key)}
              onMouseLeave={() => setHoveredKey(null)}
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                hoveredKey === seg.key
                  ? "border-[#000000] bg-[#111111] text-white"
                  : "border-[#EEEEEE] bg-[#FAFAFA] text-[#121212]"
              }`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-xs"
                style={{ backgroundColor: seg.color }}
              />
              <span className="font-medium max-w-[180px] truncate">{seg.label}</span>
              <span className="font-mono text-[10px] opacity-75">
                {formatMbOrGb(seg.sizeMb)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
