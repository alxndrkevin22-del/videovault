"use client";

import { useCallback, useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DEFAULT_SURVEY_CONFIG,
  type SurveyConfig,
} from "@/lib/survey-config";

interface SurveyStats {
  totalMembers: number;
  completedCount: number;
  partialCount: number;
  notStartedCount: number;
  completionRatePct: number;
  ageCounts: Record<string, number>;
  genderCounts: Record<string, number>;
  topDomiciles: Array<{ city: string; count: number }>;
}

const EMPTY_STATS: SurveyStats = {
  totalMembers: 0,
  completedCount: 0,
  partialCount: 0,
  notStartedCount: 0,
  completionRatePct: 0,
  ageCounts: {},
  genderCounts: {},
  topDomiciles: [],
};

export function AdminSurveySettingsTab({ canEdit }: { canEdit: boolean }) {
  const [config, setConfig] = useState<SurveyConfig>(DEFAULT_SURVEY_CONFIG);
  const [stats, setStats] = useState<SurveyStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "done">("idle");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [minEditor, setMinEditor] = useState(true);

  const loadSurveyData = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/survey?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.config) setConfig(data.config);
      if (data.stats) setStats(data.stats);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSurveyData();
  }, [loadSurveyData]);

  const persistConfig = async (next: SurveyConfig, customSuccess?: string) => {
    if (!canEdit) return;
    setSaveStatus("saving");
    setError(null);
    setSuccess(null);
    try {
      const [res] = await Promise.all([
        fetch("/api/admin/survey", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        }),
        new Promise((r) => setTimeout(r, 400)),
      ]);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan pengaturan survey.");
        setSaveStatus("idle");
        return;
      }
      const saved = data.config ?? next;
      setConfig(saved);
      window.dispatchEvent(
        new CustomEvent("hahaha:survey-config-updated", { detail: saved })
      );
      setSaveStatus("done");
      setSuccess(customSuccess || "Pengaturan Survey Window berhasil disinkronkan!");
      setTimeout(() => {
        setSaveStatus((p) => (p === "done" ? "idle" : p));
      }, 2000);
    } catch {
      setError("Gagal terhubung ke server.");
      setSaveStatus("idle");
    }
  };

  const handleUploadLogo = async (file: File) => {
    setError(null);
    setSuccess(null);
    setUploadingLogo(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const blob = await upload(`survey-logo/${Date.now()}-${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
      });
      const next = { ...config, logoUrl: blob.url };
      setConfig(next);
      await persistConfig(next, "Logo Survey Window berhasil diupload & langsung aktif!");
    } catch (err) {
      setError((err as Error).message || "Gagal upload logo survey.");
    } finally {
      setUploadingLogo(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-[#121212]" />
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {error && (
        <div className="border border-red-400 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 border border-emerald-500/50 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{success}</span>
        </div>
      )}

      <div className="border border-[#DDDDDD] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinEditor((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinEditor((p) => !p);
            }
          }}
          className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-6 py-4 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-[#FF6228]" />
            <div>
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                Pengaturan Survey Window (Logo, Teks &amp; Opsi Rentang Umur)
              </h2>
              <p className="text-[11px] text-[#B8B8B8]">
                Atur logo kiri atas, deskripsi rentang usia, opsi gender &amp; status aktif pop-up survey member.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                window.dispatchEvent(
                  new CustomEvent("hahaha:survey-preview-open", {
                    detail: config,
                  })
                );
              }}
              title="Preview Survey Window"
              aria-label="Preview Survey Window"
              className="inline-flex h-8 w-8 items-center justify-center border border-white/25 bg-[#2A2A2A] text-[#FDFDFD] transition-all duration-200 hover:border-[#FFD200] hover:text-[#FFD200] active:scale-90 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            {canEdit && (
              <>
                <button
                  type="button"
                  disabled={saveStatus === "saving"}
                  onClick={(e) => {
                    e.stopPropagation();
                    persistConfig(config);
                  }}
                  title="Simpan & Sync ke Survey Live"
                  aria-label="Simpan & Sync ke Survey Live"
                  className={`inline-flex h-8 w-8 items-center justify-center border transition-all duration-200 cursor-pointer active:scale-90 disabled:opacity-70 ${
                    saveStatus === "done"
                      ? "border-emerald-500 bg-emerald-600 text-white scale-105"
                      : saveStatus === "saving"
                      ? "border-[#FF6228] bg-[#FF6228]/20 text-[#FF6228]"
                      : "border-white/25 bg-[#2A2A2A] text-[#FDFDFD] hover:border-[#FF6228] hover:text-[#FF6228]"
                  }`}
                >
                  {saveStatus === "done" ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        saveStatus === "saving" ? "animate-spin" : ""
                      }`}
                    />
                  )}
                </button>
                <button
                  type="button"
                  disabled={saveStatus === "saving"}
                  onClick={(e) => {
                    e.stopPropagation();
                    const next = { ...config, enabled: !config.enabled };
                    setConfig(next);
                    persistConfig(
                      next,
                      next.enabled
                        ? "Survey Window diaktifkan!"
                        : "Survey Window dinonaktifkan!"
                    );
                  }}
                  className={`inline-flex items-center gap-2 border px-3 py-1.5 font-heading text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                    config.enabled
                      ? "border-[#FF6228] bg-[#FF6228] text-white hover:bg-[#e5531e]"
                      : "border-white/25 bg-[#2A2A2A] text-[#C4C4C4] hover:border-white hover:text-white"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      config.enabled ? "bg-white" : "bg-[#757575]"
                    }`}
                  />
                  <span>{config.enabled ? "AKTIF" : "NONAKTIF"}</span>
                </button>
              </>
            )}
            <span className="inline-flex h-8 w-8 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minEditor ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </span>
          </div>
        </div>

        {!minEditor && (
          <div className="grid gap-6 p-6 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <div>
                <div className="flex items-center justify-between">
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Logo Survey Window (.PNG / .SVG / .WEBP)
                  </label>
                  {canEdit && config.logoUrl !== DEFAULT_SURVEY_CONFIG.logoUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({
                          ...p,
                          logoUrl: DEFAULT_SURVEY_CONFIG.logoUrl,
                        }))
                      }
                      className="text-[10px] font-bold uppercase tracking-wider text-[#FF6228] hover:underline cursor-pointer"
                    >
                      Reset ke Logo Default
                    </button>
                  )}
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <label
                    className={`font-heading inline-flex shrink-0 items-center gap-1.5 border border-[#000000] bg-[#111111] px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#FDFDFD] transition hover:border-[#FF6228] hover:bg-[#FF6228] cursor-pointer ${
                      !canEdit || uploadingLogo ? "pointer-events-none opacity-50" : ""
                    }`}
                  >
                    {uploadingLogo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploadingLogo ? "Uploading..." : "Upload PNG"}</span>
                    <input
                      type="file"
                      accept=".png,.svg,.webp,.jpg,.jpeg,image/png,image/svg+xml,image/webp,image/jpeg"
                      disabled={!canEdit || uploadingLogo}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) handleUploadLogo(f);
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={config.logoUrl}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, logoUrl: e.target.value }))
                    }
                    placeholder="/hahaha-corp-logo-white.png atau https://..."
                    className="min-w-0 flex-1 border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2.5 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Badge Kuning Atas
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    maxLength={80}
                    value={config.badgeText}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, badgeText: e.target.value }))
                    }
                    className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Judul Header (gunakan {"{name}"} untuk nama member)
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    maxLength={120}
                    value={config.headingTemplate}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, headingTemplate: e.target.value }))
                    }
                    className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Deskripsi Singkat Header
                </label>
                <textarea
                  rows={2}
                  disabled={!canEdit}
                  maxLength={320}
                  value={config.subtitle}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, subtitle: e.target.value }))
                  }
                  className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                />
              </div>

              <div className="border-t border-[#EEEEEE] pt-4">
                <div className="flex items-center justify-between">
                  <label className="font-heading text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Opsi Rentang Umur &amp; Deskripsi ({config.ageGroups.length})
                  </label>
                  {canEdit && config.ageGroups.length < 12 && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({
                          ...p,
                          ageGroups: [
                            ...p.ageGroups,
                            { value: "Kategori Baru", desc: "Rentang usia..." },
                          ],
                        }))
                      }
                      className="font-heading inline-flex items-center gap-1 border border-[#000000] bg-[#FFFFFF] px-2.5 py-1 text-[10px] font-bold uppercase text-[#121212] hover:bg-[#000000] hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Tambah Opsi</span>
                    </button>
                  )}
                </div>
                <div className="mt-2.5 space-y-2">
                  {config.ageGroups.map((ag, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        disabled={!canEdit}
                        maxLength={60}
                        value={ag.value}
                        onChange={(e) =>
                          setConfig((p) => ({
                            ...p,
                            ageGroups: p.ageGroups.map((item, i) =>
                              i === idx ? { ...item, value: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Nama kategori (mis. Gen Alpha)"
                        className="flex-1 border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs font-semibold text-[#121212] focus:border-[#000000] focus:outline-none"
                      />
                      <input
                        type="text"
                        disabled={!canEdit}
                        maxLength={80}
                        value={ag.desc}
                        onChange={(e) =>
                          setConfig((p) => ({
                            ...p,
                            ageGroups: p.ageGroups.map((item, i) =>
                              i === idx ? { ...item, desc: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Deskripsi range (mis. 13 – 22 tahun)"
                        className="flex-1 border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                      />
                      {canEdit && config.ageGroups.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfig((p) => ({
                              ...p,
                              ageGroups: p.ageGroups.filter((_, i) => i !== idx),
                            }))
                          }
                          className="p-2 text-[#757575] hover:text-red-600 cursor-pointer"
                          aria-label="Hapus opsi"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#EEEEEE] pt-4">
                <div className="flex items-center justify-between">
                  <label className="font-heading text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Opsi Jenis Kelamin ({config.genderOptions.length})
                  </label>
                  {canEdit && config.genderOptions.length < 10 && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({
                          ...p,
                          genderOptions: [...p.genderOptions, "Opsi Baru"],
                        }))
                      }
                      className="font-heading inline-flex items-center gap-1 border border-[#000000] bg-[#FFFFFF] px-2.5 py-1 text-[10px] font-bold uppercase text-[#121212] hover:bg-[#000000] hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Tambah</span>
                    </button>
                  )}
                </div>
                <div className="mt-2.5 space-y-2">
                  {config.genderOptions.map((g, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        disabled={!canEdit}
                        maxLength={60}
                        value={g}
                        onChange={(e) =>
                          setConfig((p) => ({
                            ...p,
                            genderOptions: p.genderOptions.map((item, i) =>
                              i === idx ? e.target.value : item
                            ),
                          }))
                        }
                        className="flex-1 border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                      />
                      {canEdit && config.genderOptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfig((p) => ({
                              ...p,
                              genderOptions: p.genderOptions.filter(
                                (_, i) => i !== idx
                              ),
                            }))
                          }
                          className="p-2 text-[#757575] hover:text-red-600 cursor-pointer"
                          aria-label="Hapus opsi"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="border border-[#EEEEEE] bg-[#F5F5F5] p-4 flex flex-col justify-between">
              <div>
                <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                  Live Survey Header Preview
                </p>
                <div className="mt-3 overflow-hidden rounded-xl border-2 border-white bg-[#0D0D0D]/90 text-[#FDFDFD] shadow-xl">
                  <div className="border-b border-white/80 bg-[#141414]/90 p-4">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        key={config.logoUrl}
                        src={config.logoUrl || DEFAULT_SURVEY_CONFIG.logoUrl}
                        alt="Survey logo preview"
                        className="h-14 w-14 shrink-0 object-contain"
                      />
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 rounded-sm bg-[#FFD200] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#0A0A0A]">
                          <Sparkles className="h-2.5 w-2.5" />
                          {config.badgeText}
                        </span>
                        <p className="font-heading mt-1.5 text-sm font-extrabold uppercase leading-tight text-white">
                          {config.headingTemplate.replace(/\{name\}/gi, "Budi")}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2.5 text-[10px] leading-relaxed text-white/70">
                      {config.subtitle}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 p-3">
                    {config.ageGroups.slice(0, 4).map((ag, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-white/20 bg-[#171717] px-2.5 py-1.5"
                      >
                        <p className="font-heading truncate text-[10px] font-bold uppercase text-white">
                          {ag.value}
                        </p>
                        <p className="truncate text-[9px] text-white/50">
                          {ag.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                <div className="border border-[#1A1A1A] bg-[#111111] p-4 text-[#FDFDFD]">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#FF6228]">
                      Completion Rate
                    </p>
                    <span className="text-[11px] text-[#B8B8B8]">
                      {stats.completedCount} / {stats.totalMembers} member
                    </span>
                  </div>
                  <p className="font-heading mt-1 text-3xl font-extrabold">
                    {stats.completionRatePct}%
                  </p>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-xs bg-white/15">
                    <div
                      className="h-full bg-gradient-to-r from-[#FF5500] to-[#FF7F32] transition-all duration-500"
                      style={{ width: `${stats.completionRatePct}%` }}
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[#646463] leading-relaxed">
                  Klik ikon sync (↻) di pojok kanan atas panel ini setelah selesai mengubah teks atau rentang usia.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
