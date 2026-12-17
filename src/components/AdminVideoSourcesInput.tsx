"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";
import {
  CheckCircle2,
  FileText,
  FileVideo,
  Upload,
  X,
} from "lucide-react";
import {
  VIDEO_RESOLUTION_SLOTS,
  type VideoSourceVariant,
} from "@/lib/video-sources";

interface Props {
  sources: VideoSourceVariant[];
  onChange: (next: VideoSourceVariant[]) => void;
  subtitleUrl: string;
  onSubtitleUrlChange: (url: string) => void;
  onPrimaryMetaDetected?: (meta: {
    fileSizeGb?: number;
    resolution?: string;
    durationMin?: number;
  }) => void;
}

function extractFilename(url: string): string {
  try {
    return decodeURIComponent(url.split("/").pop() || "Video master terupload");
  } catch {
    return "Video master terupload";
  }
}

export function AdminVideoSourcesInput({
  sources,
  onChange,
  subtitleUrl,
  onSubtitleUrlChange,
  onPrimaryMetaDetected,
}: Props) {
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadingSub, setUploadingSub] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detectMeta = (file: File, slotLabel: string) => {
    const sizeGb = Math.max(0.01, Number((file.size / 1_000_000_000).toFixed(2)));
    const tempUrl = URL.createObjectURL(file);
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.src = tempUrl;
    probe.onloadedmetadata = () => {
      const durMin =
        Number.isFinite(probe.duration) && probe.duration > 0
          ? Math.max(1, Math.round(probe.duration / 60))
          : undefined;
      onPrimaryMetaDetected?.({
        fileSizeGb: sizeGb,
        resolution: slotLabel,
        durationMin: durMin,
      });
      URL.revokeObjectURL(tempUrl);
    };
    probe.onerror = () => {
      onPrimaryMetaDetected?.({ fileSizeGb: sizeGb, resolution: slotLabel });
      URL.revokeObjectURL(tempUrl);
    };
  };

  const handleUploadSlot = async (slotLabel: string, file: File | null) => {
    if (!file) return;
    setError(null);
    setUploadingSlot(slotLabel);
    setUploadProgress(0);

    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const blob = await upload(`videos/${Date.now()}-${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
        onUploadProgress: (evt) => {
          setUploadProgress(Math.round(evt.percentage));
        },
      });

      const fileSizeMb = Math.max(1, Math.round(file.size / 1_000_000));
      const hasExistingDefault = sources.some((s) => s.isDefault);
      const existingIdx = sources.findIndex((s) => s.label === slotLabel);

      let nextSources: VideoSourceVariant[];
      if (existingIdx >= 0) {
        nextSources = sources.map((s, i) =>
          i === existingIdx
            ? {
                ...s,
                url: blob.url,
                fileSizeMb,
              }
            : s
        );
      } else {
        const shouldBeDefault = !hasExistingDefault;
        nextSources = [
          ...sources,
          {
            label: slotLabel,
            url: blob.url,
            fileSizeMb,
            isDefault: shouldBeDefault,
          },
        ];
      }

      onChange(nextSources);
      if (!hasExistingDefault || sources[existingIdx]?.isDefault) {
        detectMeta(file, slotLabel);
      }
    } catch (err) {
      setError((err as Error).message || "Gagal mengupload file video.");
    } finally {
      setUploadingSlot(null);
      setUploadProgress(0);
    }
  };

  const handleSetDefault = (slotLabel: string) => {
    const next = sources.map((s) => ({
      ...s,
      isDefault: s.label === slotLabel,
    }));
    onChange(next);
    const chosen = next.find((s) => s.label === slotLabel);
    if (chosen) {
      onPrimaryMetaDetected?.({
        resolution: chosen.label,
        ...(chosen.fileSizeMb
          ? { fileSizeGb: Number((chosen.fileSizeMb / 1000).toFixed(2)) }
          : {}),
      });
    }
  };

  const handleRemoveSlot = (slotLabel: string) => {
    const filtered = sources.filter((s) => s.label !== slotLabel);
    if (filtered.length > 0 && !filtered.some((s) => s.isDefault)) {
      filtered[0] = { ...filtered[0], isDefault: true };
    }
    onChange(filtered);
  };

  const handleUploadSubtitle = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setUploadingSub(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const blob = await upload(`subtitles/${Date.now()}-${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
      });
      onSubtitleUrlChange(blob.url);
    } catch (err) {
      setError((err as Error).message || "Gagal mengupload file subtitle.");
    } finally {
      setUploadingSub(false);
    }
  };

  return (
    <div className="space-y-4 border border-dashed border-[#121212]/40 bg-[#F5F5F5] p-4">
      <div>
        <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-[#121212]">
          Slot File Video Master Multi-Resolusi (.MP4 / .MOV / .WEBM)
        </p>
        <p className="mt-0.5 text-[11px] text-[#646463]">
          Upload satu atau beberapa resolusi (maks 500 MB/file). Centang{" "}
          <strong>Default (Bahan Download)</strong> pada resolusi utama yang
          dipakai untuk tombol download member.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {VIDEO_RESOLUTION_SLOTS.map((slotLabel) => {
          const uploaded = sources.find((s) => s.label === slotLabel);
          const isUploadingThis = uploadingSlot === slotLabel;

          return (
            <div
              key={slotLabel}
              className={`border bg-white p-3 transition ${
                uploaded?.isDefault
                  ? "border-[#FF6228] ring-1 ring-[#FF6228]/30"
                  : "border-[#DDDDDD]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading text-xs font-bold uppercase text-[#121212]">
                  {slotLabel}
                </span>
                {uploaded ? (
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(slotLabel)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 hover:underline cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                ) : (
                  <label className="font-heading inline-flex items-center gap-1.5 bg-[#000000] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#292929] cursor-pointer">
                    <Upload className="h-3 w-3" />
                    <span>{isUploadingThis ? "Uploading..." : "Upload Video"}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/quicktime,video/webm"
                      disabled={Boolean(uploadingSlot)}
                      onChange={(e) => {
                        void handleUploadSlot(
                          slotLabel,
                          e.target.files?.[0] || null
                        );
                        e.target.value = "";
                      }}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              {isUploadingThis && (
                <div className="mt-2.5">
                  <div className="flex items-center justify-between text-[10px] text-[#646463]">
                    <span>Mengupload...</span>
                    <span className="font-mono">{uploadProgress}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden bg-[#E5E5E5]">
                    <div
                      className="h-full bg-[#FF6228] transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {uploaded && !isUploadingThis && (
                <div className="mt-2.5 space-y-2">
                  <div className="flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-900">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    <FileVideo className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    <span className="truncate font-medium">
                      {extractFilename(uploaded.url)}
                    </span>
                    {uploaded.fileSizeMb && (
                      <span className="ml-auto shrink-0 font-mono text-[10px] text-emerald-800">
                        {uploaded.fileSizeMb >= 1000
                          ? `${(uploaded.fileSizeMb / 1000).toFixed(2)} GB`
                          : `${uploaded.fileSizeMb} MB`}
                      </span>
                    )}
                  </div>

                  <label className="flex items-center gap-2 text-[11px] font-semibold text-[#121212] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(uploaded.isDefault)}
                      onChange={() => handleSetDefault(slotLabel)}
                      className="h-3.5 w-3.5 accent-[#FF6228] cursor-pointer"
                    />
                    <span>Default (Bahan Download)</span>
                  </label>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Optional WebVTT Subtitle File */}
      <div className="border-t border-[#DDDDDD] pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-[#121212]">
              Subtitle Auto / CC (.VTT — Opsional)
            </p>
            <p className="text-[11px] text-[#646463]">
              Default selalu OFF di player — penonton bisa menyalakan sendiri saat menonton.
            </p>
          </div>
          {subtitleUrl ? (
            <div className="flex items-center gap-2 border border-emerald-500/40 bg-emerald-50 px-2.5 py-1 text-[11px] text-emerald-900">
              <FileText className="h-3.5 w-3.5 text-emerald-700" />
              <span className="max-w-[180px] truncate">
                {extractFilename(subtitleUrl)}
              </span>
              <button
                type="button"
                onClick={() => onSubtitleUrlChange("")}
                className="font-semibold text-red-700 hover:underline cursor-pointer"
              >
                Hapus
              </button>
            </div>
          ) : (
            <label className="font-heading inline-flex items-center gap-1.5 border border-[#CFCFCF] bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#121212] hover:border-[#000000] cursor-pointer">
              <Upload className="h-3 w-3" />
              <span>{uploadingSub ? "Uploading..." : "Upload .VTT"}</span>
              <input
                type="file"
                accept=".vtt,text/vtt,text/plain"
                disabled={uploadingSub}
                onChange={(e) => {
                  void handleUploadSubtitle(e.target.files?.[0] || null);
                  e.target.value = "";
                }}
                className="sr-only"
              />
            </label>
          )}
        </div>
      </div>

      {error && <p className="text-[11px] text-red-700">{error}</p>}
    </div>
  );
}
