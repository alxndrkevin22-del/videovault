"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { upload } from "@vercel/blob/client";
import {
  Archive,
  ArchiveRestore,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileVideo,
  Film,
  HardDrive,
  Loader2,
  Lock,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { formatFileSize, formatIdr } from "@/lib/format";
import { AdminSiteSettingsPanel } from "@/components/AdminSiteSettingsPanel";
import { AdminInboxPanel } from "@/components/AdminInboxPanel";
import { AdminVideoSourcesInput } from "@/components/AdminVideoSourcesInput";
import { AdminMaintenanceControl } from "@/components/AdminMaintenanceControl";
import { AdminMemberActionModal } from "@/components/AdminMemberActionModal";
import {
  getDefaultVideoSource,
  parseVideoSources,
  type VideoSourceVariant,
} from "@/lib/video-sources";
import {
  HAHAHA_TALENT_LIST,
  PERMISSION_OPTIONS,
  composeSubtitle,
  parseSubtitleToFields,
  type AdminLabelRule,
  type AdminMemberAnalytics,
  type AdminVideo,
  type OverviewData,
  type TabKey,
} from "@/components/admin/types";
import {
  TIMEFRAME_OPTIONS,
  filterOrdersByTimeframe,
  type TimeframeKey,
} from "@/components/admin/timeframes";
import { AdminStoragePanel } from "@/components/admin/AdminStoragePanel";
import { AdminExternalApiTab } from "@/components/admin/AdminExternalApiTab";
import { AdminRevenueAnalyticsPanel } from "@/components/admin/AdminRevenueAnalyticsPanel";
import { AdminMembersCrmPanel } from "@/components/admin/AdminMembersCrmPanel";
import { AdminSurveySettingsTab } from "@/components/admin/AdminSurveySettingsTab";
import { AdminSecurityTab } from "@/components/admin/AdminSecurityTab";
import { AdminOverviewTab } from "@/components/admin/AdminOverviewTab";
import { AdminLabelsTab } from "@/components/admin/AdminLabelsTab";
import { AdminPromosTab } from "@/components/admin/AdminPromosTab";
import { AdminTeamTab } from "@/components/admin/AdminTeamTab";

export function AdminDashboardClient({
  adminEmail,
  adminRole = "ADMIN",
  adminPermissions = PERMISSION_OPTIONS.map((p) => p.key),
}: {
  adminEmail: string;
  adminRole?: string;
  adminPermissions?: string[];
}) {
  const [tab, setTab] = useState<TabKey>("overview");
  const tabContentRef = useRef<HTMLDivElement | null>(null);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    fetch("/api/admin/messages", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.unreadCount === "number") {
          setUnreadMessagesCount(d.unreadCount);
        }
      })
      .catch(() => {});
  }, []);

  const effectiveRole = data?.currentAdmin?.role || adminRole;
  const effectivePerms = data?.currentAdmin?.permissions || adminPermissions;
  const currentAdminId = data?.currentAdmin?.id;
  const can = (perm: string) => effectivePerms.includes(perm);
  const [loading, setLoading] = useState(true);
  const [managingMember, setManagingMember] =
    useState<AdminMemberAnalytics | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [catalogFilter, setCatalogFilter] = useState<"all" | "live" | "archived">("all");

  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventVenue, setEventVenue] = useState("");
  const [selectedTalents, setSelectedTalents] = useState<string[]>([]);
  const [guestTalent, setGuestTalent] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Stand-Up Special");
  const [priceIdr, setPriceIdr] = useState("149000");
  const [durationMin, setDurationMin] = useState("75");
  const [fileSizeGb, setFileSizeGb] = useState("65");
  const [resolution, setResolution] = useState("4K UHD · Special");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [storageKey, setStorageKey] = useState("");
  const [videoSourcesState, setVideoSourcesState] = useState<VideoSourceVariant[]>([]);
  const [subtitleUrl, setSubtitleUrl] = useState("");
  const [videoFileName, setVideoFileName] = useState("");
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);
  const [detectedVideoDims, setDetectedVideoDims] = useState<string | null>(null);
  const [posterUploading, setPosterUploading] = useState(false);
  const [posterUploadError, setPosterUploadError] = useState<string | null>(null);
  const [youtubeUrlOrId, setYoutubeUrlOrId] = useState("");
  const [shortCode, setShortCode] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const [refreshStatus, setRefreshStatus] = useState<"idle" | "loading" | "done">("idle");
  const [revenueRange, setRevenueRange] = useState<TimeframeKey>("ALL");
  const [revenueMenuOpen, setRevenueMenuOpen] = useState(false);
  const revenueMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!revenueMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        revenueMenuRef.current &&
        !revenueMenuRef.current.contains(e.target as Node)
      ) {
        setRevenueMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [revenueMenuOpen]);

  const [minimizedPanels, setMinimizedPanels] = useState<Record<string, boolean>>({
    videoForm: true,
    catalogList: true,
  });
  const togglePanel = (key: string) =>
    setMinimizedPanels((prev) => ({ ...prev, [key]: !prev[key] }));
  const [activeKpiPanel, setActiveKpiPanel] = useState<
    "none" | "revenue" | "storage" | "members"
  >("none");

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as OverviewData;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleManualRefresh = async () => {
    if (refreshStatus === "loading") return;
    setRefreshStatus("loading");
    try {
      await Promise.all([
        loadOverview(),
        new Promise((r) => setTimeout(r, 380)),
      ]);
      setRefreshStatus("done");
      setTimeout(() => {
        setRefreshStatus((prev) => (prev === "done" ? "idle" : prev));
      }, 1800);
    } catch {
      setRefreshStatus("idle");
    }
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
    }
  };

  const handleVideoFileChange = async (file: File | null) => {
    if (!file) return;
    setVideoUploadError(null);
    setVideoUploading(true);
    setVideoUploadProgress(0);

    const sizeGb = Math.max(0.001, Number((file.size / (1024 * 1024 * 1024)).toFixed(3)));
    setFileSizeGb(String(sizeGb));

    const objectUrl = URL.createObjectURL(file);
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setDurationMin(String(Math.max(1, Math.round(probe.duration / 60))));
      }
      if (probe.videoWidth > 0 && probe.videoHeight > 0) {
        setDetectedVideoDims(`${probe.videoWidth}×${probe.videoHeight}`);
        const maxDim = Math.max(probe.videoHeight, Math.round(probe.videoWidth * 9 / 16));
        if (maxDim >= 2160) {
          setResolution("4K UHD (2160p)");
        } else if (maxDim >= 1440) {
          setResolution("2K QHD (1440p)");
        } else if (maxDim >= 1080) {
          setResolution("Full HD (1080p)");
        } else if (maxDim >= 720) {
          setResolution("HD (720p)");
        } else {
          setResolution(`SD (${probe.videoHeight}p)`);
        }
      }
      URL.revokeObjectURL(objectUrl);
    };
    probe.onerror = () => URL.revokeObjectURL(objectUrl);
    probe.src = objectUrl;

    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const blob = await upload(`videos/${Date.now()}-${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
        multipart: file.size > 10 * 1024 * 1024,
        onUploadProgress: (event) => {
          setVideoUploadProgress(Math.round(event.percentage));
        },
      });
      setStorageKey(blob.url);
      setVideoFileName(file.name);
      setVideoUploadProgress(100);
    } catch (err) {
      setVideoUploadError(
        err instanceof Error ? err.message : "Gagal upload file video ke cloud."
      );
    } finally {
      setVideoUploading(false);
    }
  };

  const handlePosterFileChange = async (file: File | null) => {
    if (!file) return;
    setPosterUploadError(null);
    setPosterUploading(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const blob = await upload(`posters/${Date.now()}-${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
      });
      setThumbnailUrl(blob.url);
    } catch (err) {
      setPosterUploadError(
        err instanceof Error ? err.message : "Gagal upload poster."
      );
    } finally {
      setPosterUploading(false);
    }
  };

  const resetVideoForm = () => {
    setEditingVideoId(null);
    setTitle("");
    setEventDate("");
    setEventVenue("");
    setSelectedTalents([]);
    setGuestTalent("");
    setDescription("");
    setCategory("Stand-Up Special");
    setPriceIdr("149000");
    setDurationMin("75");
    setFileSizeGb("65");
    setResolution("4K UHD · Special");
    setThumbnailUrl("");
    setStorageKey("");
    setVideoSourcesState([]);
    setSubtitleUrl("");
    setVideoFileName("");
    setVideoUploadProgress(0);
    setVideoUploadError(null);
    setDetectedVideoDims(null);
    setPosterUploadError(null);
    setYoutubeUrlOrId("");
    setShortCode("");
    setIsPublished(true);
    setFormError(null);
  };

  const startEditVideo = (video: AdminVideo) => {
    const parsedSub = parseSubtitleToFields(video.subtitle);
    setEditingVideoId(video.id);
    setTitle(video.title);
    setEventDate(parsedSub.date);
    setEventVenue(parsedSub.venue);
    setSelectedTalents(parsedSub.talents);
    setGuestTalent(parsedSub.guest);
    setDescription(video.description);
    setCategory(video.category);
    setPriceIdr(String(video.priceIdr));
    setDurationMin(String(Math.max(1, Math.round(video.durationSec / 60))));
    setFileSizeGb(
      String(Math.max(0.001, Number((video.fileSizeMb / 1000).toFixed(3))))
    );
    setResolution(video.resolution);
    setThumbnailUrl(video.thumbnailUrl);
    setStorageKey(video.storageKey);
    const parsedSources = parseVideoSources(video.videoSources);
    if (parsedSources.length > 0) {
      setVideoSourcesState(parsedSources);
    } else if (
      video.storageKey.startsWith("http://") ||
      video.storageKey.startsWith("https://")
    ) {
      setVideoSourcesState([
        {
          label: video.resolution || "1080p Full HD",
          url: video.storageKey,
          fileSizeMb: video.fileSizeMb,
          isDefault: true,
        },
      ]);
    } else {
      setVideoSourcesState([]);
    }
    setSubtitleUrl(video.subtitleUrl || "");
    setVideoFileName(
      video.storageKey.startsWith("http")
        ? decodeURIComponent(video.storageKey.split("/").pop() || "Video master terupload")
        : video.storageKey
    );
    setVideoUploadProgress(0);
    setVideoUploadError(null);
    setDetectedVideoDims(null);
    setPosterUploadError(null);
    setYoutubeUrlOrId(video.youtubeId || "");
    setShortCode(video.shortCode || "");
    setIsPublished(video.isPublished);
    setFormError(null);
    setFormSuccess(null);
    setShowAddForm(true);
    setMinimizedPanels((prev) => ({ ...prev, videoForm: false }));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setSubmitting(true);

    try {
      const isEditing = Boolean(editingVideoId);
      const endpoint = isEditing
        ? `/api/admin/videos/${editingVideoId}`
        : "/api/admin/videos";
      const method = isEditing ? "PATCH" : "POST";

      const finalSubtitle = composeSubtitle(
        eventDate,
        eventVenue,
        selectedTalents,
        guestTalent
      );
      if (finalSubtitle.length < 3) {
        setFormError("Isi minimal Tanggal/Jadwal atau Venue atau pilih Talent.");
        setSubmitting(false);
        return;
      }

      const defaultSource = getDefaultVideoSource(videoSourcesState);
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subtitle: finalSubtitle,
          description,
          category,
          priceIdr: Number(priceIdr),
          durationMin: Number(durationMin),
          fileSizeGb: Number(fileSizeGb),
          resolution: defaultSource?.label || resolution,
          thumbnailUrl,
          storageKey: defaultSource?.url || storageKey || undefined,
          videoSources: videoSourcesState,
          subtitleUrl: subtitleUrl.trim() || null,
          youtubeUrlOrId,
          shortCode: shortCode || undefined,
          isPublished,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(
          json.error || (isEditing ? "Gagal menyimpan perubahan." : "Gagal menambahkan video.")
        );
        setSubmitting(false);
        return;
      }

      setFormSuccess(
        isEditing
          ? `Perubahan pada "${json.video.title}" berhasil disimpan!`
          : `Video "${json.video.title}" ditambahkan! Short URL: /v/${json.video.shortCode}`
      );
      resetVideoForm();
      setShowAddForm(false);
      await loadOverview();
    } catch {
      setFormError("Terjadi kesalahan jaringan.");
    } finally {
      setSubmitting(false);
    }
  };

  const togglePublish = async (video: AdminVideo) => {
    setFormSuccess(null);
    await fetch(`/api/admin/videos/${video.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !video.isPublished }),
    });
    setFormSuccess(
      video.isPublished
        ? `"${video.title}" di-archive (penjualan di-pause). Pembeli lama tetap bisa menonton di Library.`
        : `"${video.title}" diaktifkan kembali dan tampil di Katalog Utama.`
    );
    await loadOverview();
  };

  const deleteVideo = async (video: AdminVideo) => {
    const msg =
      video.salesCount > 0
        ? `"${video.title}" sudah dibeli ${video.salesCount}x. Menghapus permanen akan menghilangkan akses pembeli lama — disarankan pakai Archive untuk pause penjualan. Tetap hapus permanen?`
        : `Hapus "${video.title}" secara permanen dari katalog?`;
    if (!confirm(msg)) return;
    await fetch(`/api/admin/videos/${video.id}`, { method: "DELETE" });
    if (editingVideoId === video.id) {
      resetVideoForm();
      setShowAddForm(false);
    }
    await loadOverview();
  };

  if (loading && !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#121212]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-red-700">
        Gagal memuat data Admin Dashboard.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-[#DDDDDD] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-[#FF6228]">
            HAHAHA Digital · Studio Console
          </p>
          <h1 className="font-heading mt-1 text-3xl font-bold uppercase text-[#121212] sm:text-4xl">
            ADMIN DASHBOARD
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#646463]">
            <span>
              Signed in as <span className="font-mono font-semibold text-[#121212]">{adminEmail}</span>
            </span>
            <span
              className={`font-heading px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                effectiveRole === "ADMIN"
                  ? "bg-[#000000] text-[#FF6228]"
                  : effectiveRole === "ADMIN_EDITOR"
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              {effectiveRole === "ADMIN"
                ? "SUPER ADMIN"
                : effectiveRole === "ADMIN_EDITOR"
                ? "EDITOR"
                : "VIEWER · READ-ONLY"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <AdminMaintenanceControl canEdit={can("catalog:edit")} />
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshStatus === "loading"}
            className={`font-heading inline-flex items-center gap-1.5 border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all duration-150 active:scale-95 cursor-pointer ${
              refreshStatus === "done"
                ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm"
                : refreshStatus === "loading"
                ? "border-[#FF6228] bg-[#111111] text-[#FF6228]"
                : "border-[#CFCFCF] bg-[#FFFFFF] text-[#121212] hover:border-[#000000]"
            }`}
          >
            {refreshStatus === "done" ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  refreshStatus === "loading" ? "animate-spin text-[#FF6228]" : ""
                }`}
              />
            )}
            <span>
              {refreshStatus === "loading"
                ? "Syncing..."
                : refreshStatus === "done"
                ? "Updated!"
                : "Refresh"}
            </span>
          </button>
          {can("catalog:edit") && (
            <button
              onClick={() => {
                setTab("catalog");
                setShowAddForm(true);
                setMinimizedPanels((prev) => ({ ...prev, videoForm: false }));
              }}
              className="font-heading inline-flex items-center gap-1.5 bg-[#000000] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#FDFDFD] transition hover:bg-[#292929] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Video</span>
            </button>
          )}
        </div>
      </div>

      {!can("catalog:edit") && !can("labels:edit") && !can("promos:edit") && (
        <div className="mt-4 border border-amber-400 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <strong>Mode Viewer (Read-Only):</strong> Kamu dapat melihat KPI, grafik revenue, katalog, dan laporan tanpa izin mengubah data.
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(() => {
          const activeRangeMeta =
            TIMEFRAME_OPTIONS.find((r) => r.key === revenueRange) ??
            TIMEFRAME_OPTIONS[TIMEFRAME_OPTIONS.length - 1];

          const matchingOrders = filterOrdersByTimeframe(data.orders, revenueRange);
          const paidOrders = matchingOrders.filter((o) => o.status === "PAID");
          const pendingOrders = matchingOrders.filter((o) => o.status === "PENDING");
          const revTotal =
            revenueRange === "ALL"
              ? data.stats.totalRevenueIdr
              : paidOrders.reduce((sum, o) => sum + o.totalIdr, 0);
          const paidCount =
            revenueRange === "ALL" ? data.stats.paidOrdersCount : paidOrders.length;
          const pendingCount =
            revenueRange === "ALL" ? data.stats.pendingOrdersCount : pendingOrders.length;

          return (
            <div
              role="button"
              tabIndex={0}
              onClick={() =>
                setActiveKpiPanel((p) => (p === "revenue" ? "none" : "revenue"))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveKpiPanel((p) => (p === "revenue" ? "none" : "revenue"));
                }
              }}
              className={`border bg-[#FFFFFF] p-5 text-left transition hover:border-[#000000] cursor-pointer ${
                activeKpiPanel === "revenue"
                  ? "border-[#000000] ring-1 ring-[#000000]"
                  : "border-[#EEEEEE]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[#757575]">
                <span className="font-heading text-[11px] font-bold uppercase tracking-wider">
                  Total Revenue
                </span>
                <div
                  ref={revenueMenuRef}
                  onClick={(e) => e.stopPropagation()}
                  className="relative"
                >
                  <button
                    type="button"
                    onClick={() => setRevenueMenuOpen((p) => !p)}
                    aria-expanded={revenueMenuOpen}
                    title={`Rentang waktu: ${activeRangeMeta.label}`}
                    className="inline-flex items-center rounded-sm bg-[#111111] p-0.5 transition cursor-pointer"
                  >
                    <span className="font-heading inline-flex items-center gap-1 rounded-[2px] bg-[#FF6228] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                      <span>{activeRangeMeta.label}</span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform duration-150 ${
                          revenueMenuOpen ? "rotate-180" : ""
                        }`}
                      />
                    </span>
                  </button>

                  {revenueMenuOpen && (
                    <div className="absolute right-0 top-full z-40 mt-1.5 w-44 rounded-sm bg-[#111111] p-1 shadow-xl ring-1 ring-white/10">
                      {TIMEFRAME_OPTIONS.map((opt, idx) => {
                        const selected = revenueRange === opt.key;
                        return (
                          <div key={opt.key}>
                            {idx === 5 && (
                              <div className="my-1 border-t border-white/10" />
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setRevenueRange(opt.key);
                                setRevenueMenuOpen(false);
                              }}
                              className={`font-heading flex w-full items-center justify-between rounded-[2px] px-2.5 py-1.5 text-left text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                                selected
                                  ? "bg-[#FF6228] text-white"
                                  : "text-[#C4C4C4] hover:bg-white/10 hover:text-white"
                              }`}
                            >
                              <span>{opt.label}</span>
                              {selected && <Check className="h-3 w-3 shrink-0" />}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              <p className="font-heading mt-2 text-2xl font-bold text-[#000000]">
                {formatIdr(revTotal)}
              </p>
              <p className="mt-1 text-[11px] text-[#757575]">
                {paidCount} paid · {pendingCount} pending ·{" "}
                <span className="font-semibold text-[#FF6228]">Analisa →</span>
              </p>
            </div>
          );
        })()}

        <button
          type="button"
          onClick={() => {
            setActiveKpiPanel("none");
            setTab("catalog");
            setCatalogFilter("live");
            setShowAddForm(false);
            setTimeout(() => {
              document
                .getElementById("catalog-product-list")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }, 60);
          }}
          className="border border-[#EEEEEE] bg-[#FFFFFF] p-5 text-left transition hover:border-[#000000] cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#757575]">
            <span className="font-heading text-[11px] font-bold uppercase tracking-wider">
              Produk Katalog
            </span>
            <Film className="h-4 w-4 text-[#121212]" />
          </div>
          <p className="font-heading mt-2 text-2xl font-bold text-[#000000]">
            {data.stats.publishedVideos}{" "}
            <span className="text-sm font-normal text-[#757575]">
              / {data.stats.totalVideos} total
            </span>
          </p>
          <p className="mt-1 text-[11px] text-[#757575]">
            Active digital products ·{" "}
            <span className="font-semibold text-[#121212]">Lihat list ↓</span>
          </p>
        </button>

        {(() => {
          const blobCapMb = data.storage?.blobCapacityMb ?? 1000;
          const dbCapMb = data.storage?.dbCapacityMb ?? 512;
          const totalCapMb = blobCapMb + dbCapMb;
          const totalUsedMb = Number(
            (
              (data.storage?.uploadedTotalMb ?? 0) +
              (data.storage?.dbSizeMb ?? 0)
            ).toFixed(2)
          );
          const usedPct = Math.min(
            100,
            Math.max(
              totalUsedMb > 0 ? 2 : 0,
              Math.round((totalUsedMb / totalCapMb) * 100)
            )
          );

          return (
            <button
              type="button"
              onClick={() =>
                setActiveKpiPanel((p) => (p === "storage" ? "none" : "storage"))
              }
              className={`border bg-[#FFFFFF] p-5 text-left transition hover:border-[#000000] cursor-pointer ${
                activeKpiPanel === "storage"
                  ? "border-[#000000] ring-1 ring-[#000000]"
                  : "border-[#EEEEEE]"
              }`}
            >
              <div className="flex items-center justify-between text-[#757575]">
                <span className="font-heading text-[11px] font-bold uppercase tracking-wider">
                  Vault Storage (Live)
                </span>
                <HardDrive className="h-4 w-4 text-[#121212]" />
              </div>
              <p className="font-heading mt-2 text-2xl font-bold text-[#000000]">
                {totalUsedMb >= 1024
                  ? `${(totalUsedMb / 1024).toFixed(2)} GB`
                  : `${totalUsedMb} MB`}{" "}
                <span className="text-sm font-normal text-[#757575]">
                  / {(totalCapMb / 1024).toFixed(2)} GB
                </span>
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden bg-[#EEEEEE]">
                <div
                  className="h-full bg-[#FF6228]"
                  style={{ width: `${usedPct}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-[#757575]">
                {data.stats.totalVideos} produk ({data.storage?.uploadedVideoCount ?? 0} master) · DB:{" "}
                {data.storage?.dbSizeMb ?? "-"} / {dbCapMb} MB
              </p>
            </button>
          );
        })()}

        <button
          type="button"
          onClick={() =>
            setActiveKpiPanel((p) => (p === "members" ? "none" : "members"))
          }
          className={`border bg-[#FFFFFF] p-5 text-left transition hover:border-[#000000] cursor-pointer ${
            activeKpiPanel === "members"
              ? "border-[#000000] ring-1 ring-[#000000]"
              : "border-[#EEEEEE]"
          }`}
        >
          <div className="flex items-center justify-between text-[#757575]">
            <span className="font-heading text-[11px] font-bold uppercase tracking-wider">
              Registered Members
            </span>
            <Users className="h-4 w-4 text-[#121212]" />
          </div>
          <p className="font-heading mt-2 text-2xl font-bold text-[#000000]">
            {data.stats.totalMembers}
          </p>
          <p className="mt-1 text-[11px] text-[#757575]">
            Verified buyer accounts ·{" "}
            <span className="font-semibold text-[#FF6228]">Detail &amp; CSV →</span>
          </p>
        </button>
      </div>

      {activeKpiPanel === "revenue" && (
        <AdminRevenueAnalyticsPanel
          data={data}
          onClose={() => setActiveKpiPanel("none")}
        />
      )}

      {activeKpiPanel === "storage" && (
        <AdminStoragePanel
          data={data}
          onClose={() => setActiveKpiPanel("none")}
        />
      )}

      {activeKpiPanel === "members" && (
        <AdminMembersCrmPanel
          data={data}
          canExport={can("members:export")}
          canEditCatalog={can("catalog:edit")}
          onManageMember={setManagingMember}
          onClose={() => setActiveKpiPanel("none")}
        />
      )}

      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#DDDDDD] pb-4">
        {[
          { key: "overview", label: "Penjualan & Audit", icon: ShoppingBag },
          { key: "catalog", label: "Katalog Video", icon: Film },
          { key: "labels", label: `Label Otomatis (${data.labelRules.length})`, icon: Sparkles },
          { key: "promos", label: `Promo & Diskon (${data.promos.length})`, icon: Tag },
          { key: "survey", label: "Survey Member", icon: ClipboardList },
          { key: "security", label: "Web Security", icon: Lock },
          ...(can("team:manage")
            ? [
                {
                  key: "team",
                  label: `Tim & Akses Admin (${data.teamMembers?.length ?? 0})`,
                  icon: ShieldCheck,
                },
              ]
            : []),
          {
            key: "inbox",
            label:
              unreadMessagesCount > 0
                ? `Inbox Pesan (${unreadMessagesCount})`
                : "Inbox Pesan",
            icon: MessageSquare,
          },
          { key: "settings", label: "Homepage, Kontak & OTP", icon: MessageSquare },
          { key: "api", label: "Short URL & External API", icon: Code2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => {
                setTab(item.key as TabKey);
                requestAnimationFrame(() => {
                  tabContentRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                });
              }}
              className={`font-heading inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.08em] transition cursor-pointer ${
                active
                  ? "bg-[#000000] text-[#FDFDFD]"
                  : "border border-[#DDDDDD] bg-[#FFFFFF] text-[#121212] hover:border-[#000000]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div ref={tabContentRef} className="scroll-mt-24" />

      {formSuccess && (
        <div className="mt-5 border border-emerald-500/50 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          {formSuccess}
        </div>
      )}

      {tab === "overview" && (
        <AdminOverviewTab
          data={data}
          refreshStatus={refreshStatus}
          onManualRefresh={handleManualRefresh}
        />
      )}

      {tab === "catalog" && (
        <div className="mt-6 space-y-6">
          {showAddForm && (
            <form
              onSubmit={handleSaveVideo}
              className="border border-[#000000] bg-[#FFFFFF] shadow-[0_10px_28px_rgba(0,0,0,0.08)]"
            >
              <div
                role="button"
                tabIndex={0}
                onClick={() => togglePanel("videoForm")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    togglePanel("videoForm");
                  }
                }}
                className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
              >
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                  {editingVideoId ? "Edit Produk Video" : "Tambah Produk Video Baru"}
                </h2>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetVideoForm();
                      setShowAddForm(false);
                    }}
                    className="text-xs text-[#C4C4C4] hover:text-white cursor-pointer"
                  >
                    Tutup ✕
                  </button>
                  <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                    {minimizedPanels.videoForm ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronUp className="h-3.5 w-3.5" />
                    )}
                  </span>
                </div>
              </div>

              {!minimizedPanels.videoForm && (
              <div className="grid gap-6 p-6 md:grid-cols-3">
                <div className="space-y-4 md:col-span-2">
                  {formError && (
                    <div className="border border-red-400 bg-red-50 px-3 py-2 text-xs text-red-800">
                      {formError}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                        Judul Video *
                      </label>
                      <input
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="OPEN MIC HAHAHA CORP VOL. 12"
                        className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                        Kategori *
                      </label>
                      <input
                        required
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        placeholder="Stand-Up Special / Open Mic / Comedy Tour"
                        className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-4 border border-[#EEEEEE] bg-[#F5F5F5] p-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                          Tanggal / Jadwal Show *
                        </label>
                        <input
                          value={eventDate}
                          onChange={(e) => setEventDate(e.target.value)}
                          placeholder="12 Desember 2026"
                          className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                          Venue / Lokasi *
                        </label>
                        <input
                          value={eventVenue}
                          onChange={(e) => setEventVenue(e.target.value)}
                          placeholder="Gedung Usmar Ismail, Jakarta"
                          className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                          Talent HAHAHA Corp (Klik untuk pilih)
                        </label>
                        {selectedTalents.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedTalents([])}
                            className="text-[11px] font-semibold text-[#646463] hover:text-[#000000] cursor-pointer"
                          >
                            Reset ({selectedTalents.length})
                          </button>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                        {HAHAHA_TALENT_LIST.map((talent) => {
                          const checked = selectedTalents.includes(talent);
                          return (
                            <label
                              key={talent}
                              className={`flex items-center gap-2 border px-2.5 py-2 text-xs transition cursor-pointer ${
                                checked
                                  ? "border-[#000000] bg-[#000000] font-semibold text-[#FDFDFD]"
                                  : "border-[#DDDDDD] bg-white text-[#121212] hover:border-[#000000]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedTalents((prev) =>
                                    prev.includes(talent)
                                      ? prev.filter((t) => t !== talent)
                                      : [...prev, talent]
                                  )
                                }
                                className="sr-only"
                              />
                              <span className="truncate">{talent}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 items-center">
                      <div>
                        <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                          Guest Talent / Catatan Show Tambahan (Opsional)
                        </label>
                        <input
                          value={guestTalent}
                          onChange={(e) => setGuestTalent(e.target.value)}
                          placeholder="Contoh: Stand-Up Comedy Special / Guest Comic"
                          className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-1.5 text-xs focus:border-[#000000] focus:outline-none"
                        />
                      </div>
                      <div className="text-[11px] text-[#646463]">
                        <span className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#757575]">
                          Preview Subtitle Katalog
                        </span>
                        <p className="mt-1 truncate font-medium text-[#121212]">
                          {composeSubtitle(eventDate, eventVenue, selectedTalents, guestTalent) ||
                            "Isi jadwal, venue, atau pilih talent..."}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                      Deskripsi Produk *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Tulis sinopsis singkat event / materi spesial..."
                      className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-4">
                    <div>
                      <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                        Harga (IDR) *
                      </label>
                      <input
                        type="number"
                        required
                        min={1000}
                        value={priceIdr}
                        onChange={(e) => setPriceIdr(e.target.value)}
                        className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                        Durasi (Menit)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={durationMin}
                        onChange={(e) => setDurationMin(e.target.value)}
                        className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                        Ukuran (GB)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min={0.1}
                        value={fileSizeGb}
                        onChange={(e) => setFileSizeGb(e.target.value)}
                        className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                        Resolusi
                      </label>
                      <input
                        value={resolution}
                        onChange={(e) => setResolution(e.target.value)}
                        className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                          URL Poster / Thumbnail *
                        </label>
                        <label className="font-heading inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#FF6228] hover:underline cursor-pointer">
                          <Upload className="h-3 w-3" />
                          <span>{posterUploading ? "Uploading..." : "Upload Poster"}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={posterUploading}
                            onChange={(e) => {
                              handlePosterFileChange(e.target.files?.[0] || null);
                              e.target.value = "";
                            }}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      <input
                        required
                        value={thumbnailUrl}
                        onChange={(e) => setThumbnailUrl(e.target.value)}
                        placeholder="https://hahahacorp.com/wp-content/uploads/... atau upload"
                        className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                      />
                      {posterUploadError && (
                        <p className="mt-1 text-[11px] text-red-700">{posterUploadError}</p>
                      )}
                    </div>
                    <div>
                      <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                        YouTube Teaser URL / ID (Opsional)
                      </label>
                      <input
                        value={youtubeUrlOrId}
                        onChange={(e) => setYoutubeUrlOrId(e.target.value)}
                        placeholder="https://youtube.com/watch?v=... atau 11-char ID"
                        className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                  </div>

                  <AdminVideoSourcesInput
                    sources={videoSourcesState}
                    onChange={(next) => {
                      setVideoSourcesState(next);
                      const def = getDefaultVideoSource(next);
                      if (def) {
                        setStorageKey(def.url);
                        setResolution(def.label);
                      } else {
                        setStorageKey("");
                      }
                    }}
                    subtitleUrl={subtitleUrl}
                    onSubtitleUrlChange={setSubtitleUrl}
                    onPrimaryMetaDetected={(meta) => {
                      if (meta.fileSizeGb) setFileSizeGb(String(meta.fileSizeGb));
                      if (meta.resolution) setResolution(meta.resolution);
                      if (meta.durationMin) setDurationMin(String(meta.durationMin));
                    }}
                  />

                  <div className="grid gap-4 sm:grid-cols-2 items-center">
                    <div>
                      <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                        Custom Short URL Code (Opsional)
                      </label>
                      <div className="mt-1 flex items-center border border-[#CFCFCF]">
                        <span className="bg-[#F5F5F5] px-2.5 py-2 font-mono text-xs text-[#757575]">
                          /v/
                        </span>
                        <input
                          value={shortCode}
                          onChange={(e) => setShortCode(e.target.value)}
                          placeholder="vol12 (auto jika kosong)"
                          className="w-full px-2.5 py-2 text-sm focus:outline-none"
                        />
                      </div>
                    </div>

                    <label className="mt-5 flex items-center gap-2 text-xs font-medium text-[#121212] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isPublished}
                        onChange={(e) => setIsPublished(e.target.checked)}
                        className="h-4 w-4 accent-[#000000]"
                      />
                      <span>Aktif &amp; Dijual di Katalog Utama (uncheck untuk Archive / Pause)</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || videoUploading || posterUploading}
                    className="font-heading inline-flex items-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
                  >
                    {editingVideoId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    <span>
                      {videoUploading
                        ? `UPLOADING VIDEO (${videoUploadProgress}%)...`
                        : submitting
                        ? "MENYIMPAN..."
                        : editingVideoId
                        ? "SIMPAN PERUBAHAN"
                        : "SIMPAN & GENERATE SHORT URL"}
                    </span>
                  </button>
                </div>

                <div className="border border-[#EEEEEE] bg-[#F5F5F5] p-4">
                  <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-[#646463]">
                    Live Poster Preview
                  </p>
                  <div className="mt-3 aspect-square overflow-hidden border border-[#DDDDDD] bg-[#111111]">
                    {thumbnailUrl ? (
                      <img
                        src={thumbnailUrl}
                        alt="Preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-4 text-center text-xs text-[#9A9A9A]">
                        Masukkan URL gambar poster untuk preview
                      </div>
                    )}
                  </div>
                  <p className="font-heading mt-3 text-sm font-bold uppercase text-[#121212]">
                    {title || "JUDUL EVENT"}
                  </p>
                  <p className="font-heading text-base font-bold text-[#FF6228]">
                    {formatIdr(Number(priceIdr) || 0)}
                  </p>
                </div>
              </div>
              )}
            </form>
          )}

          <div id="catalog-product-list" className="border border-[#EEEEEE] bg-[#FFFFFF] scroll-mt-24">
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("catalogList")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("catalogList");
                }
              }}
              className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                  Daftar Produk Video ({data.videos.length})
                </h2>
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 bg-black/40 p-1 text-[10px]"
                >
                  {(
                    [
                      { key: "all", label: `Semua (${data.videos.length})` },
                      {
                        key: "live",
                        label: `Live (${data.videos.filter((v) => v.isPublished).length})`,
                      },
                      {
                        key: "archived",
                        label: `Archived (${data.videos.filter((v) => !v.isPublished).length})`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setCatalogFilter(f.key)}
                      className={`font-heading px-2.5 py-1 font-bold uppercase tracking-wider transition cursor-pointer ${
                        catalogFilter === f.key
                          ? "bg-[#FDFDFD] text-[#060606]"
                          : "text-[#C4C4C4] hover:text-white"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!showAddForm && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      resetVideoForm();
                      setShowAddForm(true);
                      setMinimizedPanels((prev) => ({ ...prev, videoForm: false }));
                    }}
                    className="font-heading inline-flex items-center gap-1 bg-[#FDFDFD] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#060606] hover:bg-[#E5E5E5] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah</span>
                  </button>
                )}
                <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                  {minimizedPanels.catalogList ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>

            {!minimizedPanels.catalogList && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EEEEEE] bg-[#F5F5F5] font-heading uppercase tracking-wider text-[#646463]">
                  <tr>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Harga</th>
                    <th className="px-4 py-3">Terjual / Klik</th>
                    <th className="px-4 py-3">Short URL</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEE]">
                  {data.videos
                    .filter((v) =>
                      catalogFilter === "all"
                        ? true
                        : catalogFilter === "live"
                        ? v.isPublished
                        : !v.isPublished
                    )
                    .map((video) => {
                    const code = video.shortCode || video.slug;
                    const shortUrl = `${origin}/v/${code}`;
                    return (
                      <tr
                        key={video.id}
                        className={
                          video.isPublished
                            ? "hover:bg-[#FAFAFA]"
                            : "bg-[#FAFAFA] opacity-75 hover:opacity-100"
                        }
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={video.thumbnailUrl}
                              alt={video.title}
                              className="h-11 w-11 shrink-0 border border-[#DDDDDD] object-cover"
                            />
                            <div>
                              <p className="font-heading font-bold uppercase text-[#121212]">
                                {video.title}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#757575]">
                                <span>
                                  {video.category} · {formatFileSize(video.fileSizeMb)}
                                </span>
                                {data.videoBadges?.[video.id] && (
                                  <span className="font-heading bg-[#111111] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FF6228]">
                                    {data.videoBadges[video.id]}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-heading font-bold text-[#000000]">
                          {formatIdr(video.priceIdr)}
                        </td>
                        <td className="px-4 py-3 text-[#4A4A4A]">
                          <strong>{video.salesCount}</strong> terjual ·{" "}
                          <span>{video.shortClicks} klik</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/v/${code}`}
                              target="_blank"
                              className="font-mono text-[11px] font-semibold text-[#121212] underline decoration-[#CFCFCF] underline-offset-2 hover:text-[#FF6228]"
                            >
                              /v/{code}
                            </Link>
                            <button
                              type="button"
                              onClick={() => copyText(shortUrl, `short-${video.id}`)}
                              title="Copy Short URL"
                              className="p-1 text-[#646463] hover:text-[#000000] cursor-pointer"
                            >
                              {copiedId === `short-${video.id}` ? (
                                <Check className="h-3.5 w-3.5 text-emerald-700" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => togglePublish(video)}
                            title={
                              video.isPublished
                                ? "Klik untuk Archive (pause penjualan)"
                                : "Klik untuk Aktifkan kembali"
                            }
                            className={`font-heading inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                              video.isPublished
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {video.isPublished ? (
                              <>
                                <Eye className="h-3 w-3" /> Live
                              </>
                            ) : (
                              <>
                                <Archive className="h-3 w-3" /> Archived
                              </>
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => startEditVideo(video)}
                              title="Edit produk video"
                              className="p-1.5 text-[#121212] hover:bg-[#F5F5F5] hover:text-[#FF6228] cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => togglePublish(video)}
                              title={
                                video.isPublished
                                  ? "Archive (pause penjualan)"
                                  : "Aktifkan kembali penjualan"
                              }
                              className="p-1.5 text-[#646463] hover:bg-[#F5F5F5] hover:text-[#121212] cursor-pointer"
                            >
                              {video.isPublished ? (
                                <Archive className="h-4 w-4" />
                              ) : (
                                <ArchiveRestore className="h-4 w-4 text-emerald-700" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteVideo(video)}
                              title="Hapus permanen"
                              className="p-1.5 text-[#757575] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}
          </div>
        </div>
      )}

      {tab === "labels" && (
        <AdminLabelsTab
          data={data}
          onOptimisticReorder={(rules: AdminLabelRule[]) =>
            setData((prev) => (prev ? { ...prev, labelRules: rules } : prev))
          }
          onReload={loadOverview}
          onSuccess={setFormSuccess}
        />
      )}

      {tab === "promos" && (
        <AdminPromosTab
          promos={data.promos}
          videos={data.videos}
          canEditPromoSettings={can("promos:edit") || can("catalog:edit")}
          onReload={loadOverview}
          onSuccess={setFormSuccess}
        />
      )}

      {tab === "survey" && (
        <AdminSurveySettingsTab canEdit={can("catalog:edit")} />
      )}

      {tab === "security" && (
        <AdminSecurityTab canEdit={can("catalog:edit")} />
      )}

      {tab === "team" && can("team:manage") && (
        <AdminTeamTab
          teamMembers={data.teamMembers || []}
          currentAdminId={currentAdminId}
          onReload={loadOverview}
          onSuccess={setFormSuccess}
        />
      )}

      {tab === "inbox" && (
        <AdminInboxPanel
          canEdit={can("catalog:edit")}
          onUnreadCountChange={setUnreadMessagesCount}
        />
      )}

      {tab === "settings" && (
        <AdminSiteSettingsPanel canEdit={can("catalog:edit")} section="contact" />
      )}

      {tab === "api" && <AdminExternalApiTab data={data} origin={origin} />}

      {managingMember && (
        <AdminMemberActionModal
          member={managingMember}
          onClose={() => setManagingMember(null)}
          onCompleted={async (summary) => {
            setManagingMember(null);
            setFormSuccess(summary);
            await loadOverview();
          }}
        />
      )}
    </div>
  );
}
