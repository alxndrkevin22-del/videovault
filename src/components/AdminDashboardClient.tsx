"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { upload } from "@vercel/blob/client";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Dices,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileVideo,
  Film,
  GripVertical,
  HardDrive,
  Hash,
  Link2,
  Loader2,
  MessageSquare,
  Music2,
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

interface AdminVideo {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  durationSec: number;
  fileSizeMb: number;
  resolution: string;
  priceIdr: number;
  thumbnailUrl: string;
  storageKey: string;
  videoSources?: string | null;
  subtitleUrl?: string | null;
  youtubeId: string | null;
  shortCode: string | null;
  shortClicks: number;
  isPublished: boolean;
  salesCount: number;
  streamsCount: number;
  createdAt?: string;
}

interface AdminOrder {
  id: string;
  orderCode: string;
  userId?: string;
  totalIdr: number;
  status: string;
  paymentProvider: string;
  createdAt: string;
  user: { fullName: string; email: string };
  items: Array<{
    priceIdr?: number;
    video: {
      id?: string;
      title: string;
      subtitle?: string;
      category?: string;
      thumbnailUrl?: string;
    };
  }>;
}

interface AdminPlaybackLog {
  id: string;
  watermarkCode: string;
  ipAddress: string | null;
  createdAt: string;
  user: { email: string; fullName: string };
  video: { title: string };
}

interface AdminPromo {
  id: string;
  name: string;
  type: "DATE_BASED" | "PURCHASE_NTH" | "REFERRAL_CODE" | "RANDOM_USER" | "BUNDLE";
  discountPercent: number;
  code: string | null;
  startsAt: string | null;
  endsAt: string | null;
  nthPurchase: number | null;
  minItems: number | null;
  luckyPer100: number | null;
  targetUserId: string | null;
  targetUserEmail: string | null;
  videoId: string | null;
  usageCount: number;
  maxUses: number | null;
  isStackable?: boolean;
  isActive: boolean;
  createdAt?: string;
}

interface AdminLabelRule {
  id: string;
  label: string;
  priority: number;
  isActive: boolean;
  showAsPopup: boolean;
  popupIntervalMin: number;
  resolutionContains: string | null;
  keywordContains?: string | null;
  topSalesRank: number | null;
  minSales: number | null;
  topClicksRank: number | null;
  minClicks: number | null;
  releasedWithinDays: number | null;
  releaseDaysOp?: "LTE" | "GTE" | null;
  minPriceIdr?: number | null;
  maxPriceIdr: number | null;
  scopeType: "ALL" | "CATEGORY" | "SELECTED_VIDEOS";
  scopeCategory: string | null;
  scopeVideoIds: string | null;
}

interface AdminMemberAnalytics {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  isRevoked?: boolean;
  createdAt: string;
  accountAgeDays: number;
  paidOrdersCount: number;
  ownedVideosCount: number;
  totalSpentIdr: number;
  categories: string[];
  lastPurchaseAt: string | null;
}

interface AdminTeamMember {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: "ADMIN" | "ADMIN_EDITOR" | "ADMIN_VIEWER";
  permissions: string[];
  isRevoked: boolean;
  createdAt: string;
}

interface OverviewData {
  currentAdmin?: {
    id: string;
    email: string;
    role: string;
    permissions: string[];
  };
  teamMembers?: AdminTeamMember[];
  stats: {
    totalRevenueIdr: number;
    paidOrdersCount: number;
    pendingOrdersCount: number;
    totalMembers: number;
    totalVideos: number;
    publishedVideos: number;
    totalStorageGb: number;
  };
  storage: {
    uploadedVideoMb: number;
    uploadedVideoGb: number;
    uploadedVideoCount: number;
    uploadedTotalMb: number;
    miscMb?: number;
    videoBreakdown?: Array<{
      id: string;
      title: string;
      sizeMb: number;
      fileCount: number;
    }>;
    vaultCapacityGb: number;
    blobCapacityMb: number;
    dbSizeMb: number | null;
    dbCapacityMb: number;
  };
  members: AdminMemberAnalytics[];
  videos: AdminVideo[];
  orders: AdminOrder[];
  playbackLogs: AdminPlaybackLog[];
  promos: AdminPromo[];
  labelRules: AdminLabelRule[];
  videoBadges: Record<string, string>;
  ruleMatches: Record<string, string[]>;
  popupMatch?: { label: string; videoId: string; ruleId: string } | null;
  externalApiKey: string;
}

const HAHAHA_TALENT_LIST = [
  "Ernest Prakasa",
  "Arie Kriting",
  "Boah Sartika",
  "Ge Pamungkas",
  "Ardit Erwandha",
  "Bene Dion",
  "Priska Baru Segu",
  "Soleh Solihun",
  "Muhadkly Acho",
  "Kristo Immanuel",
] as const;

function composeSubtitle(
  date: string,
  venue: string,
  talents: string[],
  guest: string
): string {
  const left = [date.trim(), venue.trim()].filter(Boolean).join(" · ");
  const allTalents = [...talents];
  if (guest.trim()) {
    allTalents.push(guest.trim());
  }
  let right = "";
  if (allTalents.length === 1) {
    right = allTalents[0];
  } else if (allTalents.length > 1) {
    right = `${allTalents.slice(0, -1).join(", ")} & ${allTalents[allTalents.length - 1]}`;
  }
  if (left && right) return `${left} — ${right}`;
  return left || right;
}

function parseSubtitleToFields(raw: string): {
  date: string;
  venue: string;
  talents: string[];
  guest: string;
} {
  const [leftPart = "", rightPart = ""] = raw.split("—").map((s) => s.trim());
  const leftTokens = leftPart.split("·").map((s) => s.trim()).filter(Boolean);
  const date = leftTokens[0] || "";
  const venue = leftTokens.slice(1).join(" · ");

  const talents: string[] = [];
  let remainingRight = rightPart;
  for (const t of HAHAHA_TALENT_LIST) {
    if (remainingRight.toLowerCase().includes(t.toLowerCase())) {
      talents.push(t);
      remainingRight = remainingRight.replace(new RegExp(t, "gi"), "");
    }
  }
  const guest = remainingRight
    .replace(/^[\s,&]+|[\s,&]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  return { date, venue, talents, guest };
}

type TabKey = "overview" | "catalog" | "labels" | "promos" | "team" | "inbox" | "settings" | "api";

const PERMISSION_OPTIONS = [
  { key: "analytics:view", label: "Analisa & Laporan (Read)" },
  { key: "catalog:edit", label: "Kelola Katalog & Upload Video" },
  { key: "labels:edit", label: "Kelola Label Otomatis & Pop-Up" },
  { key: "promos:edit", label: "Kelola Promo & Diskon" },
  { key: "members:export", label: "CRM Member & Export CSV" },
  { key: "team:manage", label: "Kelola Tim & Revoke Akses" },
] as const;

const ROLE_PRESETS: Record<
  "ADMIN" | "ADMIN_EDITOR" | "ADMIN_VIEWER",
  { label: string; desc: string; perms: string[] }
> = {
  ADMIN: {
    label: "Super Admin (Owner)",
    desc: "Full akses semua fitur + buat & revoke akun admin",
    perms: PERMISSION_OPTIONS.map((p) => p.key),
  },
  ADMIN_EDITOR: {
    label: "Editor (Operasional)",
    desc: "Edit katalog, upload video, label, promo & export CSV",
    perms: [
      "analytics:view",
      "catalog:edit",
      "labels:edit",
      "promos:edit",
      "members:export",
    ],
  },
  ADMIN_VIEWER: {
    label: "Viewer (Read-Only)",
    desc: "Hanya lihat KPI, grafik revenue & daftar katalog",
    perms: ["analytics:view"],
  },
};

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

  // Add video form state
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

  // Promo builder state
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [promoFilter, setPromoFilter] = useState<"all" | "active" | "archived">("all");
  const [promoIsActive, setPromoIsActive] = useState(true);
  const [promoStackable, setPromoStackable] = useState(false);
  const [promoName, setPromoName] = useState("");
  const [promoType, setPromoType] = useState<AdminPromo["type"]>("REFERRAL_CODE");
  const [promoDiscount, setPromoDiscount] = useState("15");
  const [promoCode, setPromoCode] = useState("");
  const [promoStartsAt, setPromoStartsAt] = useState("");
  const [promoEndsAt, setPromoEndsAt] = useState("");
  const [promoNth, setPromoNth] = useState("1");
  const [promoMinItems, setPromoMinItems] = useState("2");
  const [promoLuckyPer100, setPromoLuckyPer100] = useState("5");
  const [promoVideoId, setPromoVideoId] = useState("");
  const [promoMaxUses, setPromoMaxUses] = useState("");
  const [promoSubmitting, setPromoSubmitting] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Auto-label rule builder state
  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [labelName, setLabelName] = useState("");
  const [labelPriority, setLabelPriority] = useState("1");
  const [labelActive, setLabelActive] = useState(true);
  const [labelShowAsPopup, setLabelShowAsPopup] = useState(false);
  const [labelPopupInterval, setLabelPopupInterval] = useState("5");
  const [labelKeywords, setLabelKeywords] = useState("");
  const [labelTopSales, setLabelTopSales] = useState("");
  const [labelMinSales, setLabelMinSales] = useState("");
  const [labelTopClicks, setLabelTopClicks] = useState("");
  const [labelMinClicks, setLabelMinClicks] = useState("");
  const [labelReleaseDays, setLabelReleaseDays] = useState("");
  const [labelReleaseOp, setLabelReleaseOp] = useState<"LTE" | "GTE">("LTE");
  const [labelMinPrice, setLabelMinPrice] = useState("");
  const [labelMaxPrice, setLabelMaxPrice] = useState("");
  const [labelScopeType, setLabelScopeType] = useState<"ALL" | "CATEGORY" | "SELECTED_VIDEOS">("ALL");
  const [labelScopeCategory, setLabelScopeCategory] = useState("");
  const [labelScopeVideoIds, setLabelScopeVideoIds] = useState<string[]>([]);
  const [labelSubmitting, setLabelSubmitting] = useState(false);
  const [labelError, setLabelError] = useState<string | null>(null);
  const [draggingRuleId, setDraggingRuleId] = useState<string | null>(null);
  const [dragOverRuleId, setDragOverRuleId] = useState<string | null>(null);
  const [reorderingRules, setReorderingRules] = useState(false);

  // Interactive KPI Analytics State & UI helpers
  const [refreshStatus, setRefreshStatus] = useState<"idle" | "loading" | "done">("idle");
  const [revenueRange, setRevenueRange] = useState<"today" | "month" | "all">("all");
  const [hoveredStorageKey, setHoveredStorageKey] = useState<string | null>(null);
  const [minimizedPanels, setMinimizedPanels] = useState<Record<string, boolean>>({});
  const togglePanel = (key: string) =>
    setMinimizedPanels((prev) => ({ ...prev, [key]: !prev[key] }));
  const [activeKpiPanel, setActiveKpiPanel] = useState<
    "none" | "revenue" | "storage" | "members"
  >("none");
  const [revDateFrom, setRevDateFrom] = useState("");
  const [revDateTo, setRevDateTo] = useState("");
  const [revChartMode, setRevChartMode] = useState<"daily" | "monthly">("daily");
  const [memberSearch, setMemberSearch] = useState("");
  const [memberCategoryFilter, setMemberCategoryFilter] = useState("");
  const [memberMinSpent, setMemberMinSpent] = useState("");
  const [memberMinOrders, setMemberMinOrders] = useState("");
  const [memberAgeFilter, setMemberAgeFilter] = useState<
    "all" | "7d" | "30d" | "30d_plus"
  >("all");
  const [showCustomExportCols, setShowCustomExportCols] = useState(false);
  const [memberSort, setMemberSort] = useState<"spent" | "orders" | "age" | "newest">("spent");
  const [revAnalyticsTier, setRevAnalyticsTier] = useState<"lite" | "pro">("lite");

  // Team & RBAC management state
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState("");
  const [teamEmail, setTeamEmail] = useState("");
  const [teamPhone, setTeamPhone] = useState("");
  const [teamPassword, setTeamPassword] = useState("");
  const [teamRole, setTeamRole] = useState<"ADMIN" | "ADMIN_EDITOR" | "ADMIN_VIEWER">("ADMIN_VIEWER");
  const [teamPerms, setTeamPerms] = useState<string[]>(ROLE_PRESETS.ADMIN_VIEWER.perms);
  const [teamSubmitting, setTeamSubmitting] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [memberExportCols, setMemberExportCols] = useState<Record<string, boolean>>({
    fullName: true,
    email: true,
    phone: true,
    accountAgeDays: true,
    createdAt: true,
    paidOrdersCount: true,
    ownedVideosCount: true,
    categories: true,
    totalSpentIdr: true,
  });
  const [singleVarExport, setSingleVarExport] = useState<string>("phone");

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
      // ignore clipboard errors
    }
  };

  const handleVideoFileChange = async (file: File | null) => {
    if (!file) return;
    setVideoUploadError(null);
    setVideoUploading(true);
    setVideoUploadProgress(0);

    // Auto-fill file size (GB) & probe video duration (minutes)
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

  const resetPromoForm = () => {
    setEditingPromoId(null);
    setPromoName("");
    setPromoType("REFERRAL_CODE");
    setPromoDiscount("15");
    setPromoCode("");
    setPromoStartsAt("");
    setPromoEndsAt("");
    setPromoNth("1");
    setPromoMinItems("2");
    setPromoLuckyPer100("5");
    setPromoVideoId("");
    setPromoMaxUses("");
    setPromoIsActive(true);
    setPromoStackable(false);
    setPromoError(null);
  };

  const startEditPromo = (promo: AdminPromo) => {
    setEditingPromoId(promo.id);
    setPromoName(promo.name);
    setPromoType(promo.type);
    setPromoDiscount(String(promo.discountPercent));
    setPromoCode(promo.code || "");
    setPromoStartsAt(promo.startsAt ? promo.startsAt.slice(0, 10) : "");
    setPromoEndsAt(promo.endsAt ? promo.endsAt.slice(0, 10) : "");
    setPromoNth(promo.nthPurchase ? String(promo.nthPurchase) : "1");
    setPromoMinItems(promo.minItems ? String(promo.minItems) : "2");
    setPromoLuckyPer100(promo.luckyPer100 ? String(promo.luckyPer100) : "5");
    setPromoVideoId(promo.videoId || "");
    setPromoMaxUses(promo.maxUses ? String(promo.maxUses) : "");
    setPromoIsActive(promo.isActive);
    setPromoStackable(Boolean(promo.isStackable));
    setPromoError(null);
    setFormSuccess(null);
    setMinimizedPanels((prev) => ({ ...prev, promoForm: false }));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError(null);
    setFormSuccess(null);
    setPromoSubmitting(true);
    try {
      const isEditing = Boolean(editingPromoId);
      const endpoint = isEditing
        ? `/api/admin/promos/${editingPromoId}`
        : "/api/admin/promos";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: promoName,
          type: promoType,
          discountPercent: Number(promoDiscount),
          code: promoType === "REFERRAL_CODE" ? promoCode : null,
          startsAt: promoType === "DATE_BASED" ? promoStartsAt || null : null,
          endsAt: promoType === "DATE_BASED" ? promoEndsAt || null : null,
          nthPurchase: promoType === "PURCHASE_NTH" ? Number(promoNth) : null,
          minItems: promoType === "BUNDLE" ? Number(promoMinItems) : null,
          luckyPer100:
            promoType === "RANDOM_USER" ? Number(promoLuckyPer100) : null,
          videoId: promoVideoId || null,
          maxUses: promoMaxUses ? Number(promoMaxUses) : null,
          isStackable: promoStackable,
          isActive: promoIsActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPromoError(json.error || "Gagal menyimpan promo.");
        setPromoSubmitting(false);
        return;
      }
      setFormSuccess(
        isEditing
          ? `Promo "${json.promo.name}" (${json.promo.discountPercent}% OFF) berhasil diperbarui!`
          : json.promo.type === "RANDOM_USER"
          ? `Lucky Drop "${json.promo.name}" aktif (${json.promo.luckyPer100} dari setiap 100 user baru)!`
          : `Promo "${json.promo.name}" (${json.promo.discountPercent}% OFF) berhasil dibuat!`
      );
      resetPromoForm();
      await loadOverview();
    } catch {
      setPromoError("Terjadi kesalahan jaringan.");
    } finally {
      setPromoSubmitting(false);
    }
  };

  const togglePromoActive = async (promo: AdminPromo) => {
    await fetch(`/api/admin/promos/${promo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !promo.isActive }),
    });
    setFormSuccess(
      promo.isActive
        ? `Promo "${promo.name}" di-archive (pause).`
        : `Promo "${promo.name}" diaktifkan kembali.`
    );
    await loadOverview();
  };

  const rerollLuckyUser = async (promo: AdminPromo) => {
    await fetch(`/api/admin/promos/${promo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rerollRandomUser: true }),
    });
    await loadOverview();
  };

  const deletePromo = async (promo: AdminPromo) => {
    if (!confirm(`Hapus promo "${promo.name}"?`)) return;
    await fetch(`/api/admin/promos/${promo.id}`, { method: "DELETE" });
    await loadOverview();
  };

  const resetLabelForm = () => {
    setEditingLabelId(null);
    setLabelName("");
    setLabelPriority(String((data?.labelRules?.length ?? 0) + 1));
    setLabelActive(true);
    setLabelShowAsPopup(false);
    setLabelPopupInterval("5");
    setLabelKeywords("");
    setLabelTopSales("");
    setLabelMinSales("");
    setLabelTopClicks("");
    setLabelMinClicks("");
    setLabelReleaseDays("");
    setLabelReleaseOp("LTE");
    setLabelMinPrice("");
    setLabelMaxPrice("");
    setLabelScopeType("ALL");
    setLabelScopeCategory("");
    setLabelScopeVideoIds([]);
    setLabelError(null);
  };

  const applyLabelPreset = (preset: string) => {
    setLabelName(preset);
    setLabelKeywords("");
    setLabelTopSales("");
    setLabelMinSales("");
    setLabelTopClicks("");
    setLabelMinClicks("");
    setLabelReleaseDays("");
    setLabelReleaseOp("LTE");
    setLabelMinPrice("");
    setLabelMaxPrice("");
    setLabelScopeType("ALL");
    setLabelScopeCategory("");
    setLabelScopeVideoIds([]);
    setLabelActive(true);

    if (preset === "NEW RELEASE") {
      setLabelReleaseDays("30");
      setLabelReleaseOp("LTE");
      setLabelShowAsPopup(true);
      setLabelPopupInterval("5");
    } else if (preset === "MOST POPULAR") {
      setLabelTopSales("1");
      setLabelMinSales("1");
      setLabelShowAsPopup(false);
    } else if (preset === "FAN FAVORITE") {
      setLabelTopClicks("1");
      setLabelMinClicks("1");
      setLabelShowAsPopup(false);
    } else if (preset === "TOUR EDITION") {
      setLabelScopeType("CATEGORY");
      setLabelScopeCategory("Comedy Tour");
      setLabelShowAsPopup(false);
    } else if (preset === "BEST VALUE") {
      setLabelMaxPrice("150000");
      setLabelShowAsPopup(false);
    } else if (preset === "FULL SHOW 4K") {
      setLabelKeywords("4k, full show");
      setLabelShowAsPopup(false);
    }
  };

  const startEditLabelRule = (rule: AdminLabelRule) => {
    setEditingLabelId(rule.id);
    setLabelName(rule.label);
    setLabelPriority(String(rule.priority));
    setLabelActive(rule.isActive);
    setLabelShowAsPopup(Boolean(rule.showAsPopup));
    setLabelPopupInterval(String(rule.popupIntervalMin ?? 5));
    setLabelKeywords(rule.keywordContains || rule.resolutionContains || "");
    setLabelTopSales(rule.topSalesRank ? String(rule.topSalesRank) : "");
    setLabelMinSales(rule.minSales !== null ? String(rule.minSales) : "");
    setLabelTopClicks(rule.topClicksRank ? String(rule.topClicksRank) : "");
    setLabelMinClicks(rule.minClicks !== null ? String(rule.minClicks) : "");
    setLabelReleaseDays(rule.releasedWithinDays ? String(rule.releasedWithinDays) : "");
    setLabelReleaseOp(rule.releaseDaysOp === "GTE" ? "GTE" : "LTE");
    setLabelMinPrice(rule.minPriceIdr ? String(rule.minPriceIdr) : "");
    setLabelMaxPrice(rule.maxPriceIdr ? String(rule.maxPriceIdr) : "");
    setLabelScopeType(rule.scopeType);
    setLabelScopeCategory(rule.scopeCategory || "");
    try {
      const parsed = rule.scopeVideoIds ? JSON.parse(rule.scopeVideoIds) : [];
      setLabelScopeVideoIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setLabelScopeVideoIds([]);
    }
    setLabelError(null);
    setFormSuccess(null);
    setMinimizedPanels((prev) => ({ ...prev, labelForm: false }));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSaveLabelRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setLabelError(null);
    setFormSuccess(null);
    setLabelSubmitting(true);

    try {
      const isEditing = Boolean(editingLabelId);
      const endpoint = isEditing
        ? `/api/admin/labels/${editingLabelId}`
        : "/api/admin/labels";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: labelName,
          ...(isEditing ? { priority: Number(labelPriority) || 1 } : {}),
          isActive: labelActive,
          showAsPopup: labelShowAsPopup,
          popupIntervalMin: labelPopupInterval !== "" ? Number(labelPopupInterval) : 5,
          keywordContains: labelKeywords.trim() || null,
          resolutionContains: null,
          topSalesRank: labelTopSales ? Number(labelTopSales) : null,
          minSales: labelMinSales !== "" ? Number(labelMinSales) : null,
          topClicksRank: labelTopClicks ? Number(labelTopClicks) : null,
          minClicks: labelMinClicks !== "" ? Number(labelMinClicks) : null,
          releasedWithinDays: labelReleaseDays ? Number(labelReleaseDays) : null,
          releaseDaysOp: labelReleaseOp,
          minPriceIdr: labelMinPrice !== "" ? Number(labelMinPrice) : null,
          maxPriceIdr: labelMaxPrice ? Number(labelMaxPrice) : null,
          scopeType: labelScopeType,
          scopeCategory: labelScopeType === "CATEGORY" ? labelScopeCategory || null : null,
          scopeVideoIds: labelScopeType === "SELECTED_VIDEOS" ? labelScopeVideoIds : [],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLabelError(json.error || "Gagal menyimpan rule label.");
        setLabelSubmitting(false);
        return;
      }

      setFormSuccess(
        isEditing
          ? `Rule label "${json.rule.label}" berhasil diperbarui & langsung diterapkan ke katalog!`
          : `Rule label "${json.rule.label}" berhasil dibuat & aktif di katalog!`
      );
      resetLabelForm();
      await loadOverview();
    } catch {
      setLabelError("Terjadi kesalahan jaringan.");
    } finally {
      setLabelSubmitting(false);
    }
  };

  const handleReorderLabelRules = async (orderedRules: AdminLabelRule[]) => {
    const withUpdatedPriority = orderedRules.map((r, idx) => ({
      ...r,
      priority: idx + 1,
    }));
    setData((prev) =>
      prev ? { ...prev, labelRules: withUpdatedPriority } : prev
    );
    setReorderingRules(true);
    try {
      const res = await fetch("/api/admin/labels/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderedIds: withUpdatedPriority.map((r) => r.id),
        }),
      });
      if (res.ok) {
        setFormSuccess("Urutan prioritas label berhasil diperbarui!");
      }
      await loadOverview();
    } finally {
      setReorderingRules(false);
    }
  };

  const moveLabelRule = (ruleId: string, direction: -1 | 1) => {
    if (!data?.labelRules) return;
    const idx = data.labelRules.findIndex((r) => r.id === ruleId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= data.labelRules.length) return;
    const next = [...data.labelRules];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    void handleReorderLabelRules(next);
  };

  const toggleLabelRuleActive = async (rule: AdminLabelRule) => {
    await fetch(`/api/admin/labels/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    await loadOverview();
  };

  const toggleLabelRulePopup = async (rule: AdminLabelRule) => {
    await fetch(`/api/admin/labels/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showAsPopup: !rule.showAsPopup }),
    });
    await loadOverview();
  };

  const deleteLabelRule = async (rule: AdminLabelRule) => {
    if (!confirm(`Hapus rule label "${rule.label}"?`)) return;
    await fetch(`/api/admin/labels/${rule.id}`, { method: "DELETE" });
    if (editingLabelId === rule.id) {
      resetLabelForm();
    }
    await loadOverview();
  };

  const resetTeamForm = () => {
    setEditingTeamId(null);
    setTeamName("");
    setTeamEmail("");
    setTeamPhone("");
    setTeamPassword("");
    setTeamRole("ADMIN_VIEWER");
    setTeamPerms(ROLE_PRESETS.ADMIN_VIEWER.perms);
    setTeamError(null);
  };

  const applyRolePreset = (role: "ADMIN" | "ADMIN_EDITOR" | "ADMIN_VIEWER") => {
    setTeamRole(role);
    setTeamPerms(ROLE_PRESETS[role].perms);
  };

  const startEditTeamMember = (member: AdminTeamMember) => {
    setEditingTeamId(member.id);
    setTeamName(member.fullName);
    setTeamEmail(member.email);
    setTeamPhone(member.phone === "-" ? "" : member.phone);
    setTeamPassword("");
    setTeamRole(member.role);
    setTeamPerms(member.permissions);
    setTeamError(null);
    setFormSuccess(null);
    setMinimizedPanels((prev) => ({ ...prev, teamForm: false }));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSaveTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamError(null);
    setFormSuccess(null);
    setTeamSubmitting(true);

    try {
      const isEditing = Boolean(editingTeamId);
      const endpoint = isEditing
        ? `/api/admin/team/${editingTeamId}`
        : "/api/admin/team";
      const method = isEditing ? "PATCH" : "POST";

      const payload = isEditing
        ? {
            fullName: teamName,
            phone: teamPhone || null,
            role: teamRole,
            permissions: teamPerms,
            newPassword: teamPassword || undefined,
          }
        : {
            fullName: teamName,
            email: teamEmail,
            phone: teamPhone || undefined,
            password: teamPassword,
            role: teamRole,
            permissions: teamPerms,
          };

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setTeamError(json.error || "Gagal menyimpan akun admin.");
        setTeamSubmitting(false);
        return;
      }

      setFormSuccess(
        isEditing
          ? `Akses admin "${json.member.fullName}" berhasil diperbarui!`
          : `Akun admin "${json.member.fullName}" (${json.member.email}) berhasil dibuat!`
      );
      resetTeamForm();
      await loadOverview();
    } catch {
      setTeamError("Terjadi kesalahan jaringan.");
    } finally {
      setTeamSubmitting(false);
    }
  };

  const toggleTeamRevoke = async (member: AdminTeamMember) => {
    setFormSuccess(null);
    const res = await fetch(`/api/admin/team/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isRevoked: !member.isRevoked }),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal mengubah status akses.");
      return;
    }
    setFormSuccess(
      !member.isRevoked
        ? `Akses admin "${member.fullName}" telah di-REVOKE!`
        : `Akses admin "${member.fullName}" telah dipulihkan (AKTIF)!`
    );
    await loadOverview();
  };

  const deleteTeamMember = async (member: AdminTeamMember) => {
    if (!confirm(`Cabut permanen & hapus akses admin "${member.fullName}" (${member.email})?`)) return;
    const res = await fetch(`/api/admin/team/${member.id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal menghapus akun admin.");
      return;
    }
    if (editingTeamId === member.id) resetTeamForm();
    setFormSuccess(`Akun admin "${member.fullName}" telah dihapus.`);
    await loadOverview();
  };

  const exportSalesCsv = () => {
    if (!data) return;
    const rows = [
      ["Order Code", "Date", "Buyer Name", "Buyer Email", "Items", "Provider", "Total IDR", "Status"],
      ...data.orders.map((o) => [
        o.orderCode,
        new Date(o.createdAt).toISOString(),
        o.user.fullName,
        o.user.email,
        o.items.map((i) => i.video.title).join(" | "),
        o.paymentProvider,
        String(o.totalIdr),
        o.status,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hahaha-digital-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const MEMBER_EXPORT_FIELDS: Array<{
    key: keyof AdminMemberAnalytics | "createdAt";
    label: string;
    getVal: (m: AdminMemberAnalytics) => string;
  }> = [
    { key: "fullName", label: "Nama Lengkap", getVal: (m) => m.fullName },
    { key: "email", label: "Email", getVal: (m) => m.email },
    { key: "phone", label: "No. HP", getVal: (m) => m.phone },
    { key: "accountAgeDays", label: "Umur Akun (Hari)", getVal: (m) => String(m.accountAgeDays) },
    { key: "createdAt", label: "Tanggal Daftar", getVal: (m) => m.createdAt.slice(0, 10) },
    { key: "paidOrdersCount", label: "Jumlah Order", getVal: (m) => String(m.paidOrdersCount) },
    { key: "ownedVideosCount", label: "Jumlah Video Dibeli", getVal: (m) => String(m.ownedVideosCount) },
    { key: "categories", label: "Kategori Produk", getVal: (m) => m.categories.join(" | ") || "-" },
    { key: "totalSpentIdr", label: "Total Pembelian (IDR)", getVal: (m) => String(m.totalSpentIdr) },
  ];

  const downloadCsvRows = (filename: string, headers: string[], rows: string[][]) => {
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const exportMembersCsv = (
    membersList: AdminMemberAnalytics[],
    onlyKey?: string
  ) => {
    const activeFields = onlyKey
      ? MEMBER_EXPORT_FIELDS.filter((f) => f.key === onlyKey)
      : MEMBER_EXPORT_FIELDS.filter((f) => memberExportCols[f.key]);
    if (activeFields.length === 0) return;

    const headers = activeFields.map((f) => f.label);
    const rows = membersList.map((m) => activeFields.map((f) => f.getVal(m)));
    const suffix = onlyKey ? `-${onlyKey}` : "";
    downloadCsvRows(
      `hahaha-members${suffix}-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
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
      {/* Header */}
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

      {/* KPI Strip (Interactive Analytics Cards) */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(() => {
          const now = new Date();
          const todayPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
          const monthPrefix = todayPrefix.slice(0, 7);
          const matchingOrders =
            revenueRange === "all"
              ? data.orders
              : data.orders.filter((o) => {
                  const d = new Date(o.createdAt);
                  const localDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                  return revenueRange === "today"
                    ? localDay === todayPrefix
                    : localDay.slice(0, 7) === monthPrefix;
                });
          const paidOrders = matchingOrders.filter((o) => o.status === "PAID");
          const pendingOrders = matchingOrders.filter((o) => o.status === "PENDING");
          const revTotal =
            revenueRange === "all"
              ? data.stats.totalRevenueIdr
              : paidOrders.reduce((sum, o) => sum + o.totalIdr, 0);
          const paidCount =
            revenueRange === "all" ? data.stats.paidOrdersCount : paidOrders.length;
          const pendingCount =
            revenueRange === "all" ? data.stats.pendingOrdersCount : pendingOrders.length;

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
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center rounded-sm bg-[#111111] p-0.5"
                >
                  {(
                    [
                      { key: "today", label: "Today" },
                      { key: "month", label: "Month" },
                      { key: "all", label: "All" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setRevenueRange(opt.key)}
                      className={`font-heading px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider transition cursor-pointer ${
                        revenueRange === opt.key
                          ? "bg-[#FF6228] text-white"
                          : "text-[#C4C4C4] hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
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

      {/* LIVE REVENUE ANALYTICS WINDOW (MODAL) */}
      {activeKpiPanel === "revenue" && (() => {
        const paid = data.orders.filter((o) => o.status === "PAID");
        const filteredPaid = paid.filter((o) => {
          const d = o.createdAt.slice(0, 10);
          if (revDateFrom && d < revDateFrom) return false;
          if (revDateTo && d > revDateTo) return false;
          return true;
        });

        const uniqueBuyersSet = new Set(
          filteredPaid.map((o) => o.userId || o.user.email)
        );
        const filteredTotalRev = filteredPaid.reduce((s, o) => s + o.totalIdr, 0);
        const avgOrderVal =
          filteredPaid.length > 0
            ? Math.round(filteredTotalRev / filteredPaid.length)
            : 0;

        // Group by Daily or Monthly bucket
        const bucketMap = new Map<
          string,
          { key: string; count: number; buyers: Set<string>; revenue: number }
        >();
        for (const o of filteredPaid) {
          const k =
            revChartMode === "daily"
              ? o.createdAt.slice(0, 10)
              : o.createdAt.slice(0, 7);
          const prev = bucketMap.get(k) || {
            key: k,
            count: 0,
            buyers: new Set<string>(),
            revenue: 0,
          };
          prev.count += 1;
          prev.buyers.add(o.userId || o.user.email);
          prev.revenue += o.totalIdr;
          bucketMap.set(k, prev);
        }

        // Also ensure dates/months with newly deployed promos or newly uploaded videos appear on timeline
        for (const p of data.promos) {
          const pk = (p.startsAt || p.createdAt || "").slice(
            0,
            revChartMode === "daily" ? 10 : 7
          );
          if (!pk) continue;
          if (revChartMode === "daily") {
            if (revDateFrom && pk < revDateFrom) continue;
            if (revDateTo && pk > revDateTo) continue;
          }
          if (!bucketMap.has(pk)) {
            bucketMap.set(pk, {
              key: pk,
              count: 0,
              buyers: new Set<string>(),
              revenue: 0,
            });
          }
        }
        for (const v of data.videos) {
          const vk = (v.createdAt || "").slice(
            0,
            revChartMode === "daily" ? 10 : 7
          );
          if (!vk) continue;
          if (revChartMode === "daily") {
            if (revDateFrom && vk < revDateFrom) continue;
            if (revDateTo && vk > revDateTo) continue;
          }
          if (!bucketMap.has(vk)) {
            bucketMap.set(vk, {
              key: vk,
              count: 0,
              buyers: new Set<string>(),
              revenue: 0,
            });
          }
        }

        const chartRows = Array.from(bucketMap.values())
          .sort((a, b) => a.key.localeCompare(b.key))
          .slice(-16);
        const maxBucketRev = Math.max(1, ...chartRows.map((r) => r.revenue));

        const getDeployedPromosAt = (bucketKey: string) =>
          data.promos.filter((p) => {
            const dk = (p.startsAt || p.createdAt || "").slice(
              0,
              revChartMode === "daily" ? 10 : 7
            );
            return dk === bucketKey;
          });

        const getUploadedVideosAt = (bucketKey: string) =>
          data.videos.filter(
            (v) =>
              (v.createdAt || "").slice(0, revChartMode === "daily" ? 10 : 7) ===
              bucketKey
          );

        // Monthly sales summary
        const monthlyMap = new Map<
          string,
          { month: string; orders: number; buyers: Set<string>; revenue: number }
        >();
        for (const o of filteredPaid) {
          const m = o.createdAt.slice(0, 7);
          const prev = monthlyMap.get(m) || {
            month: m,
            orders: 0,
            buyers: new Set<string>(),
            revenue: 0,
          };
          prev.orders += 1;
          prev.buyers.add(o.userId || o.user.email);
          prev.revenue += o.totalIdr;
          monthlyMap.set(m, prev);
        }
        const monthlySummary = Array.from(monthlyMap.values()).sort((a, b) =>
          b.month.localeCompare(a.month)
        );

        // Top ranking per video product
        const videoRankMap = new Map<
          string,
          {
            key: string;
            title: string;
            category: string;
            thumbnailUrl?: string;
            buyers: Set<string>;
            units: number;
            revenue: number;
          }
        >();
        for (const o of filteredPaid) {
          const buyerKey = o.userId || o.user.email;
          for (const item of o.items) {
            const vKey = item.video.id || item.video.title;
            const prev = videoRankMap.get(vKey) || {
              key: vKey,
              title: item.video.title,
              category: item.video.category || "Video",
              thumbnailUrl: item.video.thumbnailUrl,
              buyers: new Set<string>(),
              units: 0,
              revenue: 0,
            };
            prev.buyers.add(buyerKey);
            prev.units += 1;
            prev.revenue += item.priceIdr ?? Math.round(o.totalIdr / Math.max(1, o.items.length));
            videoRankMap.set(vKey, prev);
          }
        }
        const topVideos = Array.from(videoRankMap.values()).sort(
          (a, b) => b.revenue - a.revenue
        );
        const maxVideoRev = Math.max(1, ...topVideos.map((v) => v.revenue));

        // Total revenue per HAHAHA Corp talent
        const talentMap = new Map<
          string,
          {
            talent: string;
            buyers: Set<string>;
            units: number;
            revenue: number;
          }
        >();
        for (const o of filteredPaid) {
          const buyerKey = o.userId || o.user.email;
          for (const item of o.items) {
            const hay = `${item.video.title} ${item.video.subtitle || ""}`.toLowerCase();
            const matchedTalents = HAHAHA_TALENT_LIST.filter((t) =>
              hay.includes(t.toLowerCase())
            );
            const itemRev =
              item.priceIdr ?? Math.round(o.totalIdr / Math.max(1, o.items.length));
            for (const t of matchedTalents) {
              const prev = talentMap.get(t) || {
                talent: t,
                buyers: new Set<string>(),
                units: 0,
                revenue: 0,
              };
              prev.buyers.add(buyerKey);
              prev.units += 1;
              prev.revenue += itemRev;
              talentMap.set(t, prev);
            }
          }
        }
        const talentRanking = Array.from(talentMap.values()).sort(
          (a, b) => b.revenue - a.revenue
        );
        const maxTalentRev = Math.max(1, ...talentRanking.map((t) => t.revenue));

        return (
          <div
            onClick={() => setActiveKpiPanel("none")}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92vh] w-full max-w-6xl overflow-y-auto border border-[#000000] bg-[#FFFFFF] shadow-2xl"
            >
              {/* Window Top Bar */}
              <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 bg-[#111111] px-5 py-4 text-[#FDFDFD] border-b border-white/15">
                <div>
                  <p className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF6228]">
                    Live Analytics Window
                  </p>
                  <h2 className="font-heading text-base font-bold uppercase tracking-wider sm:text-lg">
                    ANALYTIC CENTRE
                  </h2>
                </div>
                <div className="ml-auto flex flex-wrap items-center gap-2.5">
                  {revAnalyticsTier === "lite" && (
                    <>
                  <div className="flex border border-white/20 bg-black p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setRevChartMode("daily")}
                      className={`font-heading px-3 py-1 font-bold uppercase cursor-pointer ${
                        revChartMode === "daily"
                          ? "bg-[#FDFDFD] text-[#060606]"
                          : "text-[#C4C4C4] hover:text-white"
                      }`}
                    >
                      Harian
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevChartMode("monthly")}
                      className={`font-heading px-3 py-1 font-bold uppercase cursor-pointer ${
                        revChartMode === "monthly"
                          ? "bg-[#FDFDFD] text-[#060606]"
                          : "text-[#C4C4C4] hover:text-white"
                      }`}
                    >
                      Bulanan
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvRows(
                        `hahaha-revenue-${revChartMode}-${new Date().toISOString().slice(0, 10)}.csv`,
                        [
                          "Periode",
                          "Order Paid",
                          "Unique Buyers",
                          "Revenue (IDR)",
                          "Promo Baru Deploy",
                          "Video Baru Rilis",
                        ],
                        chartRows.map((r) => [
                          r.key,
                          String(r.count),
                          String(r.buyers.size),
                          String(r.revenue),
                          getDeployedPromosAt(r.key)
                            .map((p) => `${p.name} (${p.discountPercent}%)`)
                            .join(" | ") || "-",
                          getUploadedVideosAt(r.key)
                            .map((v) => v.title)
                            .join(" | ") || "-",
                        ])
                      )
                    }
                    className="font-heading inline-flex items-center gap-1.5 bg-[#FDFDFD] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#060606] hover:bg-[#E5E5E5] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export CSV</span>
                  </button>
                    </>
                  )}

                  {/* Sleek Bold Black-Orange Pill Lite / Pro Switch on Right */}
                  <div className="inline-flex items-center rounded-full border-2 border-[#FF6228]/70 bg-[#080808] p-1 shadow-[0_0_20px_rgba(255,98,40,0.28)]">
                    <button
                      type="button"
                      onClick={() => setRevAnalyticsTier("lite")}
                      className={`font-heading rounded-full px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                        revAnalyticsTier === "lite"
                          ? "border border-white/25 bg-[#1F1F1F] text-white shadow-sm"
                          : "text-white/55 hover:text-white"
                      }`}
                    >
                      Lite
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevAnalyticsTier("pro")}
                      className={`font-heading inline-flex items-center gap-1 rounded-full px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                        revAnalyticsTier === "pro"
                          ? "bg-gradient-to-r from-[#FF5500] via-[#FF6228] to-[#FF7F32] text-[#0A0A0A] shadow-[0_0_18px_rgba(255,98,40,0.75)]"
                          : "text-[#FF6228] hover:text-[#FF8A3D]"
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Pro</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveKpiPanel("none")}
                    className="border border-white/25 px-3 py-1.5 text-xs font-bold text-[#FDFDFD] hover:bg-white/10 cursor-pointer"
                  >
                    Tutup ✕
                  </button>
                </div>
              </div>

              {revAnalyticsTier === "pro" ? (
                <div className="flex min-h-[340px] flex-col items-center justify-center p-8 text-center">
                  <span className="font-heading bg-[#FF6228]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF6228]">
                    PRO MODE · WORKSPACE READY
                  </span>
                  <h3 className="font-heading mt-4 text-xl font-bold uppercase text-[#121212]">
                    Analytic Centre Pro
                  </h3>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-[#646463]">
                    Slot khusus mode Pro disiapkan kosong dan siap dibangun untuk metrik lanjutan.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRevAnalyticsTier("lite")}
                    className="font-heading mt-5 border border-[#000000] bg-[#000000] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#292929] cursor-pointer"
                  >
                    Kembali ke Analisa Lite
                  </button>
                </div>
              ) : (
                <>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-3 border-b border-[#EEEEEE] bg-[#F5F5F5] px-5 py-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-heading text-[10px] font-bold uppercase text-[#646463]">
                    Dari:
                  </span>
                  <input
                    type="date"
                    value={revDateFrom}
                    onChange={(e) => setRevDateFrom(e.target.value)}
                    className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-xs"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-heading text-[10px] font-bold uppercase text-[#646463]">
                    Sampai:
                  </span>
                  <input
                    type="date"
                    value={revDateTo}
                    onChange={(e) => setRevDateTo(e.target.value)}
                    className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRevDateFrom("");
                    setRevDateTo("");
                  }}
                  className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-[#000000] cursor-pointer"
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    const from = new Date(now.getTime() - 6 * 86_400_000);
                    setRevDateFrom(from.toISOString().slice(0, 10));
                    setRevDateTo(now.toISOString().slice(0, 10));
                  }}
                  className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-[#000000] cursor-pointer"
                >
                  7 Hari
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    const from = new Date(now.getTime() - 29 * 86_400_000);
                    setRevDateFrom(from.toISOString().slice(0, 10));
                    setRevDateTo(now.toISOString().slice(0, 10));
                  }}
                  className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-[#000000] cursor-pointer"
                >
                  30 Hari
                </button>
              </div>

              <div className="space-y-6 p-5 sm:p-6">
                {/* 4 Mini Summary KPI */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="border border-[#EEEEEE] bg-[#FAFAFA] p-4">
                    <p className="font-heading text-[10px] font-bold uppercase text-[#757575]">
                      Total Revenue (Filtered)
                    </p>
                    <p className="font-heading mt-1 text-xl font-bold text-[#000000]">
                      {formatIdr(filteredTotalRev)}
                    </p>
                  </div>
                  <div className="border border-[#EEEEEE] bg-[#FAFAFA] p-4">
                    <p className="font-heading text-[10px] font-bold uppercase text-[#757575]">
                      Transaksi Sukses
                    </p>
                    <p className="font-heading mt-1 text-xl font-bold text-[#000000]">
                      {filteredPaid.length} order
                    </p>
                  </div>
                  <div className="border border-[#EEEEEE] bg-[#FAFAFA] p-4">
                    <p className="font-heading text-[10px] font-bold uppercase text-[#757575]">
                      Unique User Membeli
                    </p>
                    <p className="font-heading mt-1 text-xl font-bold text-[#000000]">
                      {uniqueBuyersSet.size} user
                    </p>
                  </div>
                  <div className="border border-[#EEEEEE] bg-[#FAFAFA] p-4">
                    <p className="font-heading text-[10px] font-bold uppercase text-[#757575]">
                      Rata-Rata Pembelian / Order
                    </p>
                    <p className="font-heading mt-1 text-xl font-bold text-[#FF6228]">
                      {formatIdr(avgOrderVal)}
                    </p>
                  </div>
                </div>

                {/* SVG Bar Chart + Promo/Catalog Event Markers */}
                <div className="border border-[#EEEEEE] bg-[#FFFFFF] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#121212]">
                      Grafik Penjualan {revChartMode === "daily" ? "Harian" : "Bulanan"} &amp; Event Deploy Promo / Katalog
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#646463]">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 bg-[#FF6228]" /> Revenue
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#111111]" /> Promo Baru Deploy
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Video Baru Rilis
                      </span>
                    </div>
                  </div>

                  {chartRows.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#757575]">
                      Belum ada data penjualan atau event pada rentang tanggal ini.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <div className="min-w-[560px]">
                        <svg viewBox="0 0 760 220" className="h-52 w-full">
                          {[0.25, 0.5, 0.75, 1].map((g) => (
                            <line
                              key={g}
                              x1="40"
                              x2="740"
                              y1={170 - g * 135}
                              y2={170 - g * 135}
                              stroke="#EEEEEE"
                              strokeDasharray="3 3"
                            />
                          ))}
                          <line x1="40" x2="740" y1="170" y2="170" stroke="#CFCFCF" />
                          {chartRows.map((row, idx) => {
                            const slotW = 700 / chartRows.length;
                            const barW = Math.min(34, slotW * 0.56);
                            const x = 40 + idx * slotW + (slotW - barW) / 2;
                            const h =
                              row.revenue > 0
                                ? Math.max(8, (row.revenue / maxBucketRev) * 130)
                                : 2;
                            const y = 170 - h;
                            const deployedPromos = getDeployedPromosAt(row.key);
                            const uploadedVids = getUploadedVideosAt(row.key);

                            return (
                              <g key={row.key}>
                                <rect
                                  x={x}
                                  y={y}
                                  width={barW}
                                  height={h}
                                  fill={row.revenue > 0 ? "#FF6228" : "#DDDDDD"}
                                />
                                {row.revenue > 0 && (
                                  <text
                                    x={x + barW / 2}
                                    y={y - 6}
                                    textAnchor="middle"
                                    fontSize="9"
                                    fontWeight="700"
                                    fill="#121212"
                                  >
                                    {Math.round(row.revenue / 1000)}rb
                                  </text>
                                )}
                                {deployedPromos.length > 0 && (
                                  <circle
                                    cx={x + barW / 2 - (uploadedVids.length > 0 ? 5 : 0)}
                                    cy={184}
                                    r="4"
                                    fill="#111111"
                                  />
                                )}
                                {uploadedVids.length > 0 && (
                                  <circle
                                    cx={x + barW / 2 + (deployedPromos.length > 0 ? 5 : 0)}
                                    cy={184}
                                    r="4"
                                    fill="#059669"
                                  />
                                )}
                                <text
                                  x={x + barW / 2}
                                  y={204}
                                  textAnchor="middle"
                                  fontSize="9"
                                  fill="#646463"
                                >
                                  {revChartMode === "daily" ? row.key.slice(5) : row.key}
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    </div>
                  )}

                  {/* Event Timeline Breakdown */}
                  {chartRows.length > 0 && (
                    <div className="mt-3 max-h-44 overflow-y-auto border-t border-[#EEEEEE] pt-3 space-y-1.5 text-xs">
                      {[...chartRows].reverse().map((row) => {
                        const deployedPromos = getDeployedPromosAt(row.key);
                        const uploadedVids = getUploadedVideosAt(row.key);
                        if (
                          row.revenue === 0 &&
                          deployedPromos.length === 0 &&
                          uploadedVids.length === 0
                        ) {
                          return null;
                        }
                        return (
                          <div
                            key={row.key}
                            className="flex flex-wrap items-center justify-between gap-2 bg-[#FAFAFA] px-3 py-2"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-[#121212]">
                                {row.key}
                              </span>
                              <span className="font-heading font-bold text-[#FF6228]">
                                {formatIdr(row.revenue)}
                              </span>
                              <span className="text-[11px] text-[#646463]">
                                ({row.count} order · {row.buyers.size} user)
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {deployedPromos.map((p) => (
                                <span
                                  key={p.id}
                                  className="font-heading bg-[#111111] px-2 py-0.5 text-[10px] font-bold uppercase text-[#FDFDFD]"
                                >
                                  Promo: {p.name} ({p.discountPercent}%)
                                </span>
                              ))}
                              {uploadedVids.map((v) => (
                                <span
                                  key={v.id}
                                  className="font-heading bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-900"
                                >
                                  Rilis: {v.title}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Monthly Sales Summary */}
                {monthlySummary.length > 0 && (
                  <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
                    <div className="bg-[#F5F5F5] px-4 py-2.5 border-b border-[#EEEEEE]">
                      <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#121212]">
                        Ringkasan Penjualan Tiap Bulan
                      </h3>
                    </div>
                    <div className="grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
                      {monthlySummary.map((m) => (
                        <div key={m.month} className="border border-[#EEEEEE] p-3">
                          <p className="font-mono text-xs font-bold text-[#646463]">
                            {m.month}
                          </p>
                          <p className="font-heading mt-1 text-lg font-bold text-[#000000]">
                            {formatIdr(m.revenue)}
                          </p>
                          <p className="text-[11px] text-[#646463]">
                            {m.orders} order · {m.buyers.size} user
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2-Column Top Ranking: Video Product & Talent */}
                <div className="grid gap-6 lg:grid-cols-2">
                  {/* Left: Top Ranking per Video Product */}
                  <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
                    <div className="bg-[#1A1A1A] px-4 py-3 text-[#FDFDFD]">
                      <h3 className="font-heading text-xs font-bold uppercase tracking-wider">
                        Top Ranking Penjualan per Produk Video
                      </h3>
                    </div>
                    {topVideos.length === 0 ? (
                      <p className="p-6 text-center text-xs text-[#757575]">
                        Belum ada penjualan video.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#EEEEEE]">
                        {topVideos.map((v, idx) => (
                          <div key={v.key} className="p-3.5">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="font-heading flex h-6 w-6 shrink-0 items-center justify-center bg-[#111111] text-[11px] font-bold text-[#FF6228]">
                                  #{idx + 1}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-heading truncate text-xs font-bold uppercase text-[#121212]">
                                    {v.title}
                                  </p>
                                  <p className="text-[10px] text-[#646463]">
                                    {v.category} · {v.buyers.size} user beli · {v.units}× terjual
                                  </p>
                                </div>
                              </div>
                              <p className="font-heading shrink-0 text-sm font-bold text-[#000000]">
                                {formatIdr(v.revenue)}
                              </p>
                            </div>
                            <div className="mt-2 h-1.5 w-full bg-[#EEEEEE]">
                              <div
                                className="h-full bg-[#FF6228]"
                                style={{
                                  width: `${Math.max(5, Math.round((v.revenue / maxVideoRev) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right: Total Revenue per Talent */}
                  <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
                    <div className="bg-[#1A1A1A] px-4 py-3 text-[#FDFDFD]">
                      <h3 className="font-heading text-xs font-bold uppercase tracking-wider">
                        Total Revenue per Talent HAHAHA Corp
                      </h3>
                    </div>
                    {talentRanking.length === 0 ? (
                      <p className="p-6 text-center text-xs text-[#757575]">
                        Belum ada transaksi yang terhubung dengan talent.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#EEEEEE]">
                        {talentRanking.map((t, idx) => (
                          <div key={t.talent} className="p-3.5">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <span className="font-heading flex h-6 w-6 shrink-0 items-center justify-center bg-[#F5F5F5] border border-[#DDDDDD] text-[11px] font-bold text-[#121212]">
                                  #{idx + 1}
                                </span>
                                <div>
                                  <p className="font-heading text-xs font-bold uppercase text-[#121212]">
                                    {t.talent}
                                  </p>
                                  <p className="text-[10px] text-[#646463]">
                                    {t.buyers.size} user beli · {t.units} show terjual
                                  </p>
                                </div>
                              </div>
                              <p className="font-heading shrink-0 text-sm font-bold text-[#000000]">
                                {formatIdr(t.revenue)}
                              </p>
                            </div>
                            <div className="mt-2 h-1.5 w-full bg-[#EEEEEE]">
                              <div
                                className="h-full bg-[#111111]"
                                style={{
                                  width: `${Math.max(5, Math.round((t.revenue / maxTalentRev) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {activeKpiPanel === "storage" && (() => {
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
        const blobCap = data.storage.blobCapacityMb || 1000;
        const dbCap = data.storage.dbCapacityMb || 512;
        const totalCapMb = blobCap + dbCap;
        const dbMb = data.storage.dbSizeMb ?? 0;
        const miscMb = data.storage.miscMb ?? 0;
        const videoList = data.storage.videoBreakdown ?? [];
        const videoSumMb = videoList.reduce((sum, v) => sum + v.sizeMb, 0);
        const totalUsedMb = Number((videoSumMb + dbMb + miscMb).toFixed(2));
        const freeMb = Math.max(0, Number((totalCapMb - totalUsedMb).toFixed(2)));

        const segments: Array<{
          key: string;
          label: string;
          sizeMb: number;
          color: string;
          detail: string;
        }> = [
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
          segments.find((s) => s.key === hoveredStorageKey) ||
          (hoveredStorageKey === "free-space"
            ? {
                key: "free-space",
                label: "Ruang Tersedia (Free)",
                sizeMb: freeMb,
                color: "#D4D4D8",
                detail: `Sisa kapasitas staging (Blob ${blobCap} MB + DB ${dbCap} MB)`,
              }
            : null);

        const formatMbOrGb = (mb: number) =>
          mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(2)} MB`;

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
                onClick={() => setActiveKpiPanel("none")}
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

              {/* Laptop-Style Segmented Storage Progress Bar */}
              <div className="relative">
                <div className="flex h-8 w-full overflow-hidden rounded-md border border-[#CCCCCC] bg-[#E5E7EB]">
                  {segments.map((seg) => {
                    if (seg.sizeMb <= 0) return null;
                    const pct = (seg.sizeMb / totalCapMb) * 100;
                    const isHovered = hoveredStorageKey === seg.key;
                    return (
                      <div
                        key={seg.key}
                        onMouseEnter={() => setHoveredStorageKey(seg.key)}
                        onMouseLeave={() => setHoveredStorageKey(null)}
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
                    onMouseEnter={() => setHoveredStorageKey("free-space")}
                    onMouseLeave={() => setHoveredStorageKey(null)}
                    className="flex-1 h-full bg-[#E5E7EB] cursor-pointer"
                  />
                </div>

                {/* Hover Tooltip Callout */}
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

              {/* Compact Color Legend */}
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
                    onMouseEnter={() => setHoveredStorageKey(seg.key)}
                    onMouseLeave={() => setHoveredStorageKey(null)}
                    className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                      hoveredStorageKey === seg.key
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
      })()}

      {activeKpiPanel === "members" && (() => {
        const q = memberSearch.trim().toLowerCase();
        const availableCategories = Array.from(
          new Set([
            ...data.videos.map((v) => v.category),
            ...(data.members || []).flatMap((m) => m.categories),
          ])
        );

        const filteredMembers = (data.members || [])
          .filter((m) => {
            if (
              q &&
              !m.fullName.toLowerCase().includes(q) &&
              !m.email.toLowerCase().includes(q) &&
              !m.phone.toLowerCase().includes(q)
            ) {
              return false;
            }
            if (
              memberCategoryFilter &&
              !m.categories.some(
                (c) => c.toLowerCase() === memberCategoryFilter.toLowerCase()
              )
            ) {
              return false;
            }
            if (memberMinSpent !== "" && m.totalSpentIdr < Number(memberMinSpent)) {
              return false;
            }
            if (memberMinOrders === "0" && m.paidOrdersCount !== 0) {
              return false;
            }
            if (
              memberMinOrders !== "" &&
              memberMinOrders !== "0" &&
              m.paidOrdersCount < Number(memberMinOrders)
            ) {
              return false;
            }
            if (memberAgeFilter === "7d" && m.accountAgeDays > 7) return false;
            if (memberAgeFilter === "30d" && m.accountAgeDays > 30) return false;
            if (memberAgeFilter === "30d_plus" && m.accountAgeDays <= 30) return false;
            return true;
          })
          .sort((a, b) => {
            if (memberSort === "spent") return b.totalSpentIdr - a.totalSpentIdr;
            if (memberSort === "orders") return b.paidOrdersCount - a.paidOrdersCount;
            if (memberSort === "age") return b.accountAgeDays - a.accountAgeDays;
            return b.createdAt.localeCompare(a.createdAt);
          });

        const selectedColCount = Object.values(memberExportCols).filter(Boolean).length;

        return (
          <div className="mt-5 border border-[#000000] bg-[#FFFFFF] shadow-[0_10px_28px_rgba(0,0,0,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD]">
              <div>
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                  CRM Audience Segmentation &amp; WA Blast ({filteredMembers.length} Member)
                </h2>
                <p className="text-[11px] text-[#C4C4C4]">
                  Filter audiens berdasarkan kategori pembelian, total belanja, frekuensi order &amp; umur akun untuk WA Blast / Gala Premiere.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveKpiPanel("none")}
                className="text-xs text-[#C4C4C4] hover:text-white cursor-pointer"
              >
                Tutup ✕
              </button>
            </div>

            {/* Quick Audience Presets + Filters + Clean Export Bar */}
            <div className="space-y-4 border-b border-[#EEEEEE] bg-[#F5F5F5] p-4">
              {/* 1-Click Audience Segments */}
              <div>
                <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                  Quick Segmen Campaign
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMemberCategoryFilter("");
                      setMemberMinSpent("");
                      setMemberMinOrders("");
                      setMemberAgeFilter("all");
                      setMemberSort("spent");
                    }}
                    className={`font-heading border px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                      !memberCategoryFilter &&
                      !memberMinSpent &&
                      !memberMinOrders &&
                      memberAgeFilter === "all"
                        ? "border-[#000000] bg-[#000000] text-white"
                        : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
                    }`}
                  >
                    Semua Member
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMemberCategoryFilter("Open Mic");
                      setMemberMinSpent("");
                      setMemberMinOrders("1");
                      setMemberAgeFilter("all");
                      setMemberSort("orders");
                    }}
                    className={`font-heading border px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                      memberCategoryFilter === "Open Mic" && memberMinOrders === "1"
                        ? "border-[#000000] bg-[#FF6228] text-white"
                        : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
                    }`}
                  >
                    🔥 Fans Open Mic
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMemberCategoryFilter("");
                      setMemberMinSpent("300000");
                      setMemberMinOrders("1");
                      setMemberAgeFilter("all");
                      setMemberSort("spent");
                    }}
                    className={`font-heading border px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                      memberMinSpent === "300000"
                        ? "border-[#000000] bg-[#FF6228] text-white"
                        : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
                    }`}
                  >
                    👑 High Spender
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMemberCategoryFilter("");
                      setMemberMinSpent("");
                      setMemberMinOrders("2");
                      setMemberAgeFilter("all");
                      setMemberSort("orders");
                    }}
                    className={`font-heading border px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                      memberMinOrders === "2" && !memberCategoryFilter
                        ? "border-[#000000] bg-[#FF6228] text-white"
                        : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
                    }`}
                  >
                    🎟️ Repeat Buyer (≥ 2 Order)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMemberCategoryFilter("");
                      setMemberMinSpent("");
                      setMemberMinOrders("0");
                      setMemberAgeFilter("all");
                      setMemberSort("newest");
                    }}
                    className={`font-heading border px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                      memberMinOrders === "0"
                        ? "border-[#000000] bg-[#FF6228] text-white"
                        : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
                    }`}
                  >
                    🆕 Belum Pernah Beli (Retarget)
                  </button>
                </div>
              </div>

              {/* Structured Filters */}
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
                <input
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Cari nama / email / HP..."
                  className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                />
                <select
                  value={memberCategoryFilter}
                  onChange={(e) => setMemberCategoryFilter(e.target.value)}
                  className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                >
                  <option value="">Kategori: Semua</option>
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      Beli: {cat}
                    </option>
                  ))}
                </select>
                <select
                  value={memberMinSpent}
                  onChange={(e) => setMemberMinSpent(e.target.value)}
                  className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                >
                  <option value="">Min. Belanja: Semua</option>
                  <option value="150000">≥ Rp 150.000</option>
                  <option value="300000">≥ Rp 300.000 (VIP)</option>
                  <option value="500000">≥ Rp 500.000</option>
                  <option value="1000000">≥ Rp 1.000.000</option>
                </select>
                <select
                  value={memberMinOrders}
                  onChange={(e) => setMemberMinOrders(e.target.value)}
                  className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                >
                  <option value="">Frekuensi: Semua</option>
                  <option value="0">Belum Pernah Beli (0)</option>
                  <option value="1">Pernah Beli (≥ 1 order)</option>
                  <option value="2">Repeat Buyer (≥ 2 order)</option>
                  <option value="3">Loyal (≥ 3 order)</option>
                </select>
                <select
                  value={memberAgeFilter}
                  onChange={(e) =>
                    setMemberAgeFilter(
                      e.target.value as "all" | "7d" | "30d" | "30d_plus"
                    )
                  }
                  className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                >
                  <option value="all">Umur Akun: Semua</option>
                  <option value="7d">Baru ≤ 7 Hari</option>
                  <option value="30d">≤ 30 Hari</option>
                  <option value="30d_plus">&gt; 30 Hari (Lama)</option>
                </select>
                <select
                  value={memberSort}
                  onChange={(e) =>
                    setMemberSort(
                      e.target.value as "spent" | "orders" | "age" | "newest"
                    )
                  }
                  className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                >
                  <option value="spent">Sort: Belanja Tertinggi</option>
                  <option value="orders">Sort: Order Terbanyak</option>
                  <option value="age">Sort: Akun Terlama</option>
                  <option value="newest">Sort: Terbaru Daftar</option>
                </select>
              </div>

              {/* Clean Action Export Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-[#4A4A4A]">
                  Menampilkan <strong>{filteredMembers.length}</strong> member sesuai segmen
                </p>

                {can("members:export") && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const headers = ["Nama Lengkap", "No. HP"];
                      const rows = filteredMembers.map((m) => [m.fullName, m.phone]);
                      downloadCsvRows(
                        `hahaha-wa-blast-${new Date().toISOString().slice(0, 10)}.csv`,
                        headers,
                        rows
                      );
                    }}
                    className="font-heading inline-flex items-center gap-1.5 bg-emerald-700 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export WA Blast (Nama + HP)</span>
                  </button>

                  <button
                    type="button"
                    disabled={selectedColCount === 0}
                    onClick={() => exportMembersCsv(filteredMembers)}
                    className="font-heading inline-flex items-center gap-1.5 bg-[#000000] px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[#FDFDFD] hover:bg-[#292929] disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export Full CSV ({selectedColCount} Kolom)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCustomExportCols((v) => !v)}
                    className="font-heading border border-[#CFCFCF] bg-white px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#121212] hover:border-[#000000] cursor-pointer"
                  >
                    {showCustomExportCols ? "Tutup Kolom ▴" : "Custom Kolom ▾"}
                  </button>
                </div>
                )}
              </div>

              {showCustomExportCols && (
                <div className="space-y-2.5 border-t border-[#DDDDDD] pt-3">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="font-heading mr-1 font-bold uppercase text-[#646463]">
                      Pilih Variabel CSV:
                    </span>
                    {MEMBER_EXPORT_FIELDS.map((f) => {
                      const active = Boolean(memberExportCols[f.key]);
                      return (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() =>
                            setMemberExportCols((prev) => ({
                              ...prev,
                              [f.key]: !prev[f.key],
                            }))
                          }
                          className={`font-heading border px-2 py-1 font-bold uppercase transition cursor-pointer ${
                            active
                              ? "border-[#000000] bg-[#000000] text-[#FDFDFD]"
                              : "border-[#CFCFCF] bg-white text-[#646463]"
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() =>
                        setMemberExportCols({
                          fullName: true,
                          email: true,
                          phone: true,
                          accountAgeDays: true,
                          createdAt: true,
                          paidOrdersCount: true,
                          ownedVideosCount: true,
                          categories: true,
                          totalSpentIdr: true,
                        })
                      }
                      className="ml-1 text-[10px] font-semibold text-[#FF6228] hover:underline cursor-pointer"
                    >
                      Pilih Semua
                    </button>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-heading text-[10px] font-bold uppercase text-[#646463]">
                      Export 1 Variabel Saja:
                    </span>
                    <select
                      value={singleVarExport}
                      onChange={(e) => setSingleVarExport(e.target.value)}
                      className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-[11px]"
                    >
                      {MEMBER_EXPORT_FIELDS.map((f) => (
                        <option key={f.key} value={f.key}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => exportMembersCsv(filteredMembers, singleVarExport)}
                      className="font-heading border border-[#000000] bg-white px-3 py-1 text-[10px] font-bold uppercase text-[#121212] hover:bg-[#000000] hover:text-white cursor-pointer"
                    >
                      Download
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EEEEEE] bg-[#FAFAFA] font-heading uppercase tracking-wider text-[#646463]">
                  <tr>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-4 py-3">No. HP</th>
                    <th className="px-4 py-3">Umur Akun</th>
                    <th className="px-4 py-3">Pembelian</th>
                    <th className="px-4 py-3">Kategori Produk</th>
                    <th className="px-4 py-3 text-right">Total Belanja</th>
                    {can("catalog:edit") && (
                      <th className="px-4 py-3 text-right">Aksi</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEE]">
                  {filteredMembers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={can("catalog:edit") ? 7 : 6}
                        className="px-4 py-8 text-center text-xs text-[#757575]"
                      >
                        Tidak ada member yang cocok dengan filter segmen ini.
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((m) => (
                      <tr
                        key={m.id}
                        className={
                          m.isRevoked
                            ? "bg-red-50/40 hover:bg-red-50/70"
                            : "hover:bg-[#FAFAFA]"
                        }
                      >
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-heading font-bold text-[#121212]">
                              {m.fullName}
                            </p>
                            {m.isRevoked && (
                              <span className="font-heading bg-red-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                                REVOKED
                              </span>
                            )}
                          </div>
                          <p className="font-mono text-[11px] text-[#757575]">
                            {m.email}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-[#121212]">
                          {m.phone}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#121212]">
                            {m.accountAgeDays} hari
                          </p>
                          <p className="text-[10px] text-[#757575]">
                            Sejak {m.createdAt.slice(0, 10)}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-[#4A4A4A]">
                          <strong>{m.paidOrdersCount}</strong> order ·{" "}
                          <span>{m.ownedVideosCount} video</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {m.categories.length > 0 ? (
                              m.categories.map((cat) => (
                                <span
                                  key={cat}
                                  className="font-heading bg-[#F5F5F5] border border-[#DDDDDD] px-2 py-0.5 text-[10px] font-bold uppercase text-[#121212]"
                                >
                                  {cat}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-[#9A9A9A]">
                                Belum ada transaksi
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-heading font-bold text-[#000000]">
                          {formatIdr(m.totalSpentIdr)}
                        </td>
                        {can("catalog:edit") && (
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setManagingMember(m)}
                              className={`font-heading border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                                m.isRevoked
                                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white"
                                  : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000] hover:bg-[#000000] hover:text-white"
                              }`}
                            >
                              {m.isRevoked ? "Restore / Kelola" : "Kelola"}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Navigation Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#DDDDDD] pb-4">
        {[
          { key: "overview", label: "Penjualan & Audit", icon: ShoppingBag },
          { key: "catalog", label: "Katalog Video", icon: Film },
          { key: "labels", label: `Label Otomatis (${data.labelRules.length})`, icon: Sparkles },
          { key: "promos", label: `Promo & Diskon (${data.promos.length})`, icon: Tag },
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
              onClick={() => setTab(item.key as TabKey)}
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

      {formSuccess && (
        <div className="mt-5 border border-emerald-500/50 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          {formSuccess}
        </div>
      )}

      {/* TAB 1: OVERVIEW & SALES */}
      {tab === "overview" && (
        <div className="mt-6 space-y-8">
          <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("overviewOrders")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("overviewOrders");
                }
              }}
              className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                Update Penjualan Terbaru ({data.orders.length})
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    exportSalesCsv();
                  }}
                  className="font-heading inline-flex items-center gap-1.5 bg-[#FDFDFD] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#060606] hover:bg-[#E5E5E5] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
                <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                  {minimizedPanels.overviewOrders ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>

            {!minimizedPanels.overviewOrders && (
              <>
            {data.orders.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#757575]">
                Belum ada transaksi tercatat. Coba checkout dengan akun member untuk melihat live update di sini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#EEEEEE] bg-[#F5F5F5] font-heading uppercase tracking-wider text-[#646463]">
                    <tr>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Pembeli</th>
                      <th className="px-4 py-3">Produk</th>
                      <th className="px-4 py-3">Gateway</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEEEEE]">
                    {data.orders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#FAFAFA]">
                        <td className="px-4 py-3 font-mono font-semibold text-[#121212]">
                          {order.orderCode}
                          <div className="text-[10px] font-normal text-[#757575]">
                            {new Date(order.createdAt).toLocaleString("en-GB")}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#121212]">{order.user.fullName}</div>
                          <div className="text-[11px] text-[#757575]">{order.user.email}</div>
                        </td>
                        <td className="px-4 py-3 max-w-xs truncate text-[#4A4A4A]">
                          {order.items.map((i) => i.video.title).join(", ")}
                        </td>
                        <td className="px-4 py-3 font-heading uppercase text-[#646463]">
                          {order.paymentProvider}
                        </td>
                        <td className="px-4 py-3 font-heading font-bold text-[#000000]">
                          {formatIdr(order.totalIdr)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-heading inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                              order.status === "PAID"
                                ? "bg-emerald-100 text-emerald-800"
                                : order.status === "FAILED"
                                ? "bg-red-100 text-red-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
              </>
            )}
          </div>

          {/* Anti-Piracy Audit Log */}
          <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("overviewWatermarkLogs")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("overviewWatermarkLogs");
                }
              }}
              className="flex items-center justify-between gap-2 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#FF6228]" />
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                  Log Forensik Watermark (Stream &amp; Download)
                </h2>
              </div>
              <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                {minimizedPanels.overviewWatermarkLogs ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
              </span>
            </div>
            {!minimizedPanels.overviewWatermarkLogs && (
              <>
            {data.playbackLogs.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#757575]">
                Belum ada aktivitas pemutaran atau download ber-watermark.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#EEEEEE] bg-[#F5F5F5] font-heading uppercase tracking-wider text-[#646463]">
                    <tr>
                      <th className="px-4 py-2.5">Kode Watermark</th>
                      <th className="px-4 py-2.5">Member</th>
                      <th className="px-4 py-2.5">Video</th>
                      <th className="px-4 py-2.5">IP</th>
                      <th className="px-4 py-2.5">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEEEEE]">
                    {data.playbackLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-2.5 font-mono font-bold text-[#121212]">
                          <span
                            className={
                              log.watermarkCode.startsWith("DL-")
                                ? "text-[#FF6228]"
                                : "text-[#121212]"
                            }
                          >
                            {log.watermarkCode}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-[#4A4A4A]">{log.user.email}</td>
                        <td className="px-4 py-2.5 text-[#121212]">{log.video.title}</td>
                        <td className="px-4 py-2.5 font-mono text-[#757575]">
                          {log.ipAddress || "-"}
                        </td>
                        <td className="px-4 py-2.5 text-[#757575]">
                          {new Date(log.createdAt).toLocaleString("en-GB")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CATALOG MANAGEMENT */}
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

                  {/* Multi-Resolution Master Video Slots + Default Tickbox + Optional .VTT Subtitle */}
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

                {/* Live Poster Preview */}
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

          {/* Product List Table */}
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

      {/* TAB 3: LABEL OTOMATIS KATALOG */}
      {tab === "labels" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleSaveLabelRule}
            className="border border-[#000000] bg-[#FFFFFF] shadow-[0_10px_28px_rgba(0,0,0,0.06)]"
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("labelForm")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("labelForm");
                }
              }}
              className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <div>
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                  {editingLabelId ? "Edit Rule Label Otomatis" : "Buat Rule Label Otomatis Baru"}
                </h2>
                <p className="mt-0.5 text-[11px] text-[#C4C4C4]">
                  Setiap video live dievaluasi berdasarkan urutan prioritas (#1 paling tinggi). Semua kondisi yang diisi bersifat AND.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {editingLabelId && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetLabelForm();
                    }}
                    className="text-xs text-[#C4C4C4] hover:text-white cursor-pointer"
                  >
                    Batal Edit ✕
                  </button>
                )}
                <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                  {minimizedPanels.labelForm ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>

            {!minimizedPanels.labelForm && (
            <div className="space-y-5 p-6">
              {labelError && (
                <div className="border border-red-400 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {labelError}
                </div>
              )}

              {/* Quick Presets */}
              <div>
                <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#757575]">
                  Quick Preset Nama Label
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[
                    "NEW RELEASE",
                    "MOST POPULAR",
                    "FAN FAVORITE",
                    "TOUR EDITION",
                    "FULL SHOW 4K",
                    "BEST VALUE",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => applyLabelPreset(preset)}
                      className={`font-heading border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                        labelName.toUpperCase() === preset
                          ? "border-[#000000] bg-[#000000] text-[#FDFDFD]"
                          : "border-[#DDDDDD] bg-[#F5F5F5] text-[#121212] hover:border-[#000000]"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Nama Label Tampil di Katalog *
                  </label>
                  <input
                    required
                    value={labelName}
                    onChange={(e) => setLabelName(e.target.value)}
                    placeholder="Contoh: MOST POPULAR"
                    className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm uppercase focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <div className="border border-dashed border-[#CCCCCC] bg-[#F8F8F8] px-3 py-2 text-[11px] text-[#646463]">
                    <span className="font-heading font-bold uppercase text-[#121212]">
                      Prioritas:
                    </span>{" "}
                    Atur urutan dengan drag &amp; drop pada daftar rule di bawah.
                  </div>
                </div>
                <div className="flex flex-col justify-end gap-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#121212] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={labelActive}
                      onChange={(e) => setLabelActive(e.target.checked)}
                      className="h-4 w-4 accent-[#000000]"
                    />
                    <span>Rule Aktif</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#121212] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={labelShowAsPopup}
                      onChange={(e) => setLabelShowAsPopup(e.target.checked)}
                      className="h-4 w-4 accent-[#FF6228]"
                    />
                    <span>Jadikan Pop-Up Kanan Bawah</span>
                  </label>
                </div>
              </div>

              {labelShowAsPopup && (
                <div className="flex flex-wrap items-center gap-4 border border-[#FF6228]/40 bg-[#FF6228]/5 px-4 py-3">
                  <div>
                    <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                      Interval Muncul Pop-Up (Menit)
                    </label>
                    <p className="text-[11px] text-[#646463]">
                      0 = tampil sekali saja setelah ditutup · 5 = muncul lagi tiap 5 menit
                    </p>
                  </div>
                  <div className="flex items-center border border-[#CFCFCF] bg-white">
                    <input
                      type="number"
                      min={0}
                      max={1440}
                      value={labelPopupInterval}
                      onChange={(e) => setLabelPopupInterval(e.target.value)}
                      className="w-20 px-3 py-1.5 text-sm font-semibold focus:outline-none"
                    />
                    <span className="bg-[#F5F5F5] px-3 py-1.5 font-mono text-xs text-[#646463]">
                      menit
                    </span>
                  </div>
                </div>
              )}

              {/* Condition Variables */}
              <div className="border border-[#EEEEEE] bg-[#F5F5F5] p-4">
                <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Variabel Kondisi (Kosongkan yang tidak dipakai)
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  <div>
                    <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                      Keyword Otomatis (Pisahkan Koma)
                    </label>
                    <input
                      type="text"
                      value={labelKeywords}
                      onChange={(e) => setLabelKeywords(e.target.value)}
                      placeholder="Contoh: open mic, ernest, 4k"
                      className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                      Top N Pembelian Terbanyak
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={labelTopSales}
                      onChange={(e) => setLabelTopSales(e.target.value)}
                      placeholder="Contoh: 1 (Juara 1)"
                      className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                      Min. Pembelian (Qty)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={labelMinSales}
                      onChange={(e) => setLabelMinSales(e.target.value)}
                      placeholder="Contoh: 1"
                      className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                      Top N Klik User Terbanyak
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={labelTopClicks}
                      onChange={(e) => setLabelTopClicks(e.target.value)}
                      placeholder="Contoh: 1"
                      className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                      Min. Klik User
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={labelMinClicks}
                      onChange={(e) => setLabelMinClicks(e.target.value)}
                      placeholder="Contoh: 5"
                      className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                      Date Release (Hari)
                    </label>
                    <div className="mt-1 flex">
                      <select
                        value={labelReleaseOp}
                        onChange={(e) =>
                          setLabelReleaseOp(e.target.value === "GTE" ? "GTE" : "LTE")
                        }
                        className="border border-r-0 border-[#CFCFCF] bg-[#F5F5F5] px-2 py-2 text-xs font-semibold text-[#121212] focus:border-[#000000] focus:outline-none"
                      >
                        <option value="LTE">≤ Kurang dari</option>
                        <option value="GTE">≥ Lebih dari</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={labelReleaseDays}
                        onChange={(e) => setLabelReleaseDays(e.target.value)}
                        placeholder="30 hari"
                        className="w-full min-w-0 border border-[#CFCFCF] bg-white px-2.5 py-2 text-xs focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                      Rentang Harga Min — Max (IDR)
                    </label>
                    <div className="mt-1 grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={0}
                        value={labelMinPrice}
                        onChange={(e) => setLabelMinPrice(e.target.value)}
                        placeholder="Min (cth: 50000)"
                        className="w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                      />
                      <input
                        type="number"
                        min={1000}
                        value={labelMaxPrice}
                        onChange={(e) => setLabelMaxPrice(e.target.value)}
                        placeholder="Max (cth: 150000)"
                        className="w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Scope Filter */}
              <div className="border border-[#EEEEEE] bg-[#F5F5F5] p-4">
                <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Cakupan Video yang Masuk ke Filter
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(
                    [
                      { key: "ALL", label: "Semua Video Live" },
                      { key: "CATEGORY", label: "Kategori Tertentu" },
                      { key: "SELECTED_VIDEOS", label: "Pilih Video Tertentu" },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setLabelScopeType(s.key)}
                      className={`font-heading border px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                        labelScopeType === s.key
                          ? "border-[#000000] bg-[#000000] text-[#FDFDFD]"
                          : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {labelScopeType === "CATEGORY" && (
                  <div className="mt-3 max-w-xs">
                    <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                      Pilih / Ketik Kategori
                    </label>
                    <select
                      value={labelScopeCategory}
                      onChange={(e) => setLabelScopeCategory(e.target.value)}
                      className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                    >
                      <option value="">-- Pilih Kategori --</option>
                      {Array.from(new Set(data.videos.map((v) => v.category))).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {labelScopeType === "SELECTED_VIDEOS" && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {data.videos.map((v) => {
                      const checked = labelScopeVideoIds.includes(v.id);
                      return (
                        <label
                          key={v.id}
                          className={`flex items-center gap-2 border px-3 py-2 text-xs cursor-pointer ${
                            checked
                              ? "border-[#000000] bg-white font-semibold text-[#121212]"
                              : "border-[#DDDDDD] bg-white/70 text-[#646463]"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setLabelScopeVideoIds((prev) =>
                                prev.includes(v.id)
                                  ? prev.filter((id) => id !== v.id)
                                  : [...prev, v.id]
                              )
                            }
                            className="h-3.5 w-3.5 accent-[#000000]"
                          />
                          <span className="truncate">{v.title}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={labelSubmitting}
                className="font-heading inline-flex items-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-[#FF6228]" />
                <span>
                  {labelSubmitting
                    ? "MENYIMPAN..."
                    : editingLabelId
                    ? "SIMPAN PERUBAHAN RULE"
                    : "SIMPAN RULE LABEL OTOMATIS"}
                </span>
              </button>
            </div>
            )}
          </form>

          {/* Active Label Rules Table (Drag-and-Drop Priority) */}
          <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("labelList")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("labelList");
                }
              }}
              className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <div>
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                  Daftar Rule Label Otomatis ({data.labelRules.length})
                </h2>
                <p className="text-[11px] text-[#B8B8B8]">
                  Tarik (drag &amp; drop) ke atas/bawah atau gunakan panah ↑↓ untuk mengatur prioritas (#1 paling tinggi).
                </p>
              </div>
              <div className="flex items-center gap-2">
                {reorderingRules && (
                  <span className="font-heading inline-flex items-center gap-1.5 bg-[#FF6228] px-2.5 py-1 text-[10px] font-bold uppercase text-white">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Menyimpan Urutan...
                  </span>
                )}
                <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                  {minimizedPanels.labelList ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>

            {!minimizedPanels.labelList && (
            <div className="divide-y divide-[#EEEEEE]">
              {data.labelRules.map((rule, ruleIdx) => {
                const matchedIds = data.ruleMatches?.[rule.id] || [];
                const displayedCount = rule.isActive
                  ? Object.values(data.videoBadges || {}).filter(
                      (b) => b === rule.label
                    ).length
                  : 0;
                const conds: string[] = [];
                if (rule.keywordContains) conds.push(`Keyword: "${rule.keywordContains}"`);
                else if (rule.resolutionContains) conds.push(`Resolusi: "${rule.resolutionContains}"`);
                if (rule.topSalesRank) conds.push(`Top ${rule.topSalesRank} Penjualan`);
                if (rule.minSales !== null) conds.push(`Min. ${rule.minSales} Terjual`);
                if (rule.topClicksRank) conds.push(`Top ${rule.topClicksRank} Klik`);
                if (rule.minClicks !== null) conds.push(`Min. ${rule.minClicks} Klik`);
                if (rule.releasedWithinDays) {
                  conds.push(
                    `Rilis ${rule.releaseDaysOp === "GTE" ? "≥" : "≤"} ${rule.releasedWithinDays} hari`
                  );
                }
                if (rule.minPriceIdr && rule.maxPriceIdr) {
                  conds.push(`Harga ${formatIdr(rule.minPriceIdr)} – ${formatIdr(rule.maxPriceIdr)}`);
                } else if (rule.minPriceIdr) {
                  conds.push(`Harga ≥ ${formatIdr(rule.minPriceIdr)}`);
                } else if (rule.maxPriceIdr) {
                  conds.push(`Harga ≤ ${formatIdr(rule.maxPriceIdr)}`);
                }

                const scopeText =
                  rule.scopeType === "CATEGORY"
                    ? `Kategori: ${rule.scopeCategory || "-"}`
                    : rule.scopeType === "SELECTED_VIDEOS"
                    ? "Video Terpilih"
                    : "Semua Video Live";

                const isDragged = draggingRuleId === rule.id;
                const isDropTarget = dragOverRuleId === rule.id && draggingRuleId !== rule.id;

                return (
                  <div
                    key={rule.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggingRuleId(rule.id);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", rule.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverRuleId !== rule.id) setDragOverRuleId(rule.id);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const fromId = draggingRuleId || e.dataTransfer.getData("text/plain");
                      setDraggingRuleId(null);
                      setDragOverRuleId(null);
                      if (!fromId || fromId === rule.id) return;
                      const list = [...data.labelRules];
                      const fromIdx = list.findIndex((r) => r.id === fromId);
                      const toIdx = list.findIndex((r) => r.id === rule.id);
                      if (fromIdx < 0 || toIdx < 0) return;
                      const [moved] = list.splice(fromIdx, 1);
                      list.splice(toIdx, 0, moved);
                      void handleReorderLabelRules(list);
                    }}
                    onDragEnd={() => {
                      setDraggingRuleId(null);
                      setDragOverRuleId(null);
                    }}
                    className={`flex flex-wrap items-center justify-between gap-4 p-4 transition-all ${
                      isDropTarget
                        ? "border-t-2 border-t-[#FF6228] bg-[#FF6228]/5"
                        : ""
                    } ${isDragged ? "opacity-45 bg-[#F5F5F5]" : ""} ${
                      rule.isActive ? "" : "bg-[#FAFAFA] opacity-65"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex flex-col items-center gap-0.5 pt-0.5">
                        <span
                          title="Drag ke atas atau bawah untuk ubah prioritas"
                          className="cursor-grab active:cursor-grabbing text-[#9A9A9A] hover:text-[#121212]"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={ruleIdx === 0 || reorderingRules}
                            onClick={() => moveLabelRule(rule.id, -1)}
                            title="Naikkan prioritas"
                            className="p-0.5 text-[#757575] hover:text-[#FF6228] disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={ruleIdx === data.labelRules.length - 1 || reorderingRules}
                            onClick={() => moveLabelRule(rule.id, 1)}
                            title="Turunkan prioritas"
                            className="p-0.5 text-[#757575] hover:text-[#FF6228] disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#646463]">
                            #{ruleIdx + 1}
                          </span>
                          <span className="font-heading bg-[#111111] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[#FF6228]">
                            {rule.label}
                          </span>
                          <span className="border border-[#DDDDDD] bg-[#F5F5F5] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#121212]">
                            {scopeText}
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-700">
                            {matchedIds.length} cocok · {displayedCount} tampil di katalog
                          </span>
                          {rule.isActive && matchedIds.length > 0 && displayedCount === 0 && (
                            <span className="text-[10px] font-medium text-amber-700">
                              (ketimpa prioritas lebih tinggi)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#646463]">
                          {conds.length > 0 ? conds.join(" · ") : "Tanpa syarat tambahan (semua video di cakupan)"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleLabelRulePopup(rule)}
                        title="Tampilkan / sembunyikan sebagai pop-up kanan bawah di katalog"
                        className={`font-heading px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                          rule.showAsPopup
                            ? "bg-[#FF6228] text-white"
                            : "border border-[#DDDDDD] bg-[#F5F5F5] text-[#646463] hover:border-[#000000]"
                        }`}
                      >
                        {rule.showAsPopup
                          ? `Pop-Up ON · ${
                              rule.popupIntervalMin > 0
                                ? `Tiap ${rule.popupIntervalMin}m`
                                : "1x sesi"
                            }`
                          : "Pop-Up OFF"}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleLabelRuleActive(rule)}
                        className={`font-heading px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                          rule.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-zinc-200 text-zinc-700"
                        }`}
                      >
                        {rule.isActive ? "Aktif" : "Nonaktif"}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditLabelRule(rule)}
                        title="Edit rule"
                        className="p-1.5 text-[#121212] hover:bg-[#F5F5F5] hover:text-[#FF6228] cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLabelRule(rule)}
                        title="Hapus rule"
                        className="p-1.5 text-[#757575] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>

          {/* Live Catalog Evaluation Preview */}
          <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("labelPreview")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("labelPreview");
                }
              }}
              className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                Preview Label Pemenang di Katalog Live
              </h2>
              <div className="flex items-center gap-2.5">
                <span className="font-heading text-[11px] uppercase tracking-wider text-[#C4C4C4]">
                  Pop-Up Kanan Bawah:{" "}
                  <strong className="text-[#FF6228]">
                    {data.popupMatch
                      ? `${data.popupMatch.label} (${
                          data.videos.find((v) => v.id === data.popupMatch?.videoId)?.title || "-"
                        })`
                      : "Nonaktif"}
                  </strong>
                </span>
                <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                  {minimizedPanels.labelPreview ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>
            {!minimizedPanels.labelPreview && (
            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.videos
                .filter((v) => v.isPublished)
                .map((v) => {
                  const wonBadge = data.videoBadges?.[v.id];
                  return (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-3 border border-[#EEEEEE] bg-[#F5F5F5] p-3"
                    >
                      <div className="min-w-0">
                        <p className="font-heading truncate text-xs font-bold uppercase text-[#121212]">
                          {v.title}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#646463]">
                          {v.salesCount} terjual · {v.shortClicks} klik · {v.resolution}
                        </p>
                      </div>
                      <span
                        className={`font-heading shrink-0 px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          wonBadge
                            ? "bg-[#111111] text-[#FF6228]"
                            : "bg-zinc-200 text-zinc-600"
                        }`}
                      >
                        {wonBadge || "No Label"}
                      </span>
                    </div>
                  );
                })}
            </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PROMO & DISKON */}
      {tab === "promos" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleSavePromo}
            className="border border-[#000000] bg-[#FFFFFF] shadow-[0_10px_28px_rgba(0,0,0,0.06)]"
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("promoForm")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("promoForm");
                }
              }}
              className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                {editingPromoId ? "Edit Promo & Diskon" : "Buat Promo Produk Baru"}
              </h2>
              <div className="flex items-center gap-2.5">
                {editingPromoId && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetPromoForm();
                    }}
                    className="text-xs text-[#C4C4C4] hover:text-white cursor-pointer"
                  >
                    Batal Edit ✕
                  </button>
                )}
                <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                  {minimizedPanels.promoForm ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>

            {!minimizedPanels.promoForm && (
            <div className="space-y-5 p-6">
              {promoError && (
                <div className="border border-red-400 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {promoError}
                </div>
              )}

              {/* 5 Promo Type Selector Cards */}
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  {
                    type: "DATE_BASED" as const,
                    label: "Based on Date",
                    desc: "Flash sale rentang tanggal",
                    icon: Calendar,
                  },
                  {
                    type: "PURCHASE_NTH" as const,
                    label: "Pembelian ke-N",
                    desc: "Order ke-1, ke-2, dst.",
                    icon: Hash,
                  },
                  {
                    type: "REFERRAL_CODE" as const,
                    label: "Referral Code",
                    desc: "Kode promo / komika",
                    icon: Tag,
                  },
                  {
                    type: "RANDOM_USER" as const,
                    label: "Random User",
                    desc: "X dari tiap 100 user baru",
                    icon: Dices,
                  },
                  {
                    type: "BUNDLE" as const,
                    label: "Bundle Show",
                    desc: "Diskon beli 2+ / semua",
                    icon: ShoppingBag,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = promoType === opt.type;
                  return (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() => setPromoType(opt.type)}
                      className={`border p-3.5 text-left transition cursor-pointer ${
                        active
                          ? "border-[#000000] bg-[#111111] text-[#FDFDFD]"
                          : "border-[#DDDDDD] bg-[#F5F5F5] text-[#121212] hover:border-[#000000]"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${
                          active ? "text-[#FF6228]" : "text-[#121212]"
                        }`}
                      />
                      <p className="font-heading mt-2 text-xs font-bold uppercase tracking-wider">
                        {opt.label}
                      </p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          active ? "text-[#C4C4C4]" : "text-[#646463]"
                        }`}
                      >
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Fields */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Nama Promo *
                  </label>
                  <input
                    required
                    value={promoName}
                    onChange={(e) => setPromoName(e.target.value)}
                    placeholder={
                      promoType === "DATE_BASED"
                        ? "Payday Flash Sale"
                        : promoType === "PURCHASE_NTH"
                        ? "Diskon Pembelian Pertama"
                        : promoType === "REFERRAL_CODE"
                        ? "Referral Ernest Prakasa"
                        : "Lucky Friday Member Drop"
                    }
                    className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Diskon (%) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={90}
                    value={promoDiscount}
                    onChange={(e) => setPromoDiscount(e.target.value)}
                    className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Target Produk
                  </label>
                  <select
                    value={promoVideoId}
                    onChange={(e) => setPromoVideoId(e.target.value)}
                    className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                  >
                    <option value="">Semua Produk Katalog</option>
                    {data.videos.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Type-specific inputs */}
              <div className="grid gap-4 sm:grid-cols-3">
                {promoType === "DATE_BASED" && (
                  <>
                    <div>
                      <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                        Tanggal Mulai *
                      </label>
                      <input
                        type="date"
                        required
                        value={promoStartsAt}
                        onChange={(e) => setPromoStartsAt(e.target.value)}
                        className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                        Tanggal Berakhir *
                      </label>
                      <input
                        type="date"
                        required
                        value={promoEndsAt}
                        onChange={(e) => setPromoEndsAt(e.target.value)}
                        className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {promoType === "PURCHASE_NTH" && (
                  <div>
                    <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                      Berlaku untuk Pembelian ke- *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      value={promoNth}
                      onChange={(e) => setPromoNth(e.target.value)}
                      className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                )}

                {promoType === "REFERRAL_CODE" && (
                  <div>
                    <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                      Kode Referral *
                    </label>
                    <input
                      required
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      placeholder="BOAH20 / ERNEST15"
                      className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 font-mono text-sm uppercase focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                )}

                {promoType === "RANDOM_USER" && (
                  <div>
                    <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                      Jumlah Lucky User / 100 User Baru *
                    </label>
                    <div className="mt-1 flex items-center border border-[#CFCFCF]">
                      <input
                        type="number"
                        required
                        min={1}
                        max={100}
                        value={promoLuckyPer100}
                        onChange={(e) => setPromoLuckyPer100(e.target.value)}
                        className="w-full px-3 py-2 text-sm focus:outline-none"
                      />
                      <span className="bg-[#F5F5F5] px-3 py-2 font-mono text-xs text-[#646463] whitespace-nowrap">
                        / 100 user ({promoLuckyPer100 || 0}%)
                      </span>
                    </div>
                  </div>
                )}

                {promoType === "BUNDLE" && (
                  <div>
                    <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                      Minimal Jumlah Video *
                    </label>
                    <div className="mt-1 flex items-center border border-[#CFCFCF]">
                      <input
                        type="number"
                        required
                        min={2}
                        max={50}
                        value={promoMinItems}
                        onChange={(e) => setPromoMinItems(e.target.value)}
                        className="w-full px-3 py-2 text-sm focus:outline-none"
                      />
                      <span className="bg-[#F5F5F5] px-3 py-2 font-mono text-xs text-[#646463] whitespace-nowrap">
                        video sekaligus
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Batas Pemakaian (Opsional)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={promoMaxUses}
                    onChange={(e) => setPromoMaxUses(e.target.value)}
                    placeholder="Tanpa batas"
                    className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs font-medium text-[#121212] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={promoIsActive}
                    onChange={(e) => setPromoIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[#000000]"
                  />
                  <span>Promo Aktif (uncheck untuk Archive / Pause promo)</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-[#121212] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={promoStackable}
                    onChange={(e) => setPromoStackable(e.target.checked)}
                    className="h-4 w-4 accent-[#FF6228]"
                  />
                  <span>
                    Bisa digabung dengan promo lain{" "}
                    <span className="text-[#757575]">
                      (uncheck jika promo tidak boleh digabung dengan promo lain)
                    </span>
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={promoSubmitting}
                className="font-heading inline-flex items-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
              >
                {editingPromoId ? (
                  <Check className="h-4 w-4" />
                ) : promoType === "RANDOM_USER" ? (
                  <Dices className="h-4 w-4 text-[#FF6228]" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>
                  {promoSubmitting
                    ? "MENYIMPAN..."
                    : editingPromoId
                    ? "SIMPAN PERUBAHAN PROMO"
                    : promoType === "RANDOM_USER"
                    ? "UNDI RANDOM MEMBER & AKTIFKAN PROMO"
                    : "SIMPAN & AKTIFKAN PROMO"}
                </span>
              </button>
            </div>
            )}
          </form>

          {/* Active & Paused Promos Table */}
          <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("promoList")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("promoList");
                }
              }}
              className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                Daftar Promo Aktif &amp; Archived ({data.promos.length})
              </h2>
              <div className="flex items-center gap-2">
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 bg-black/40 p-1 text-[10px]"
                >
                  {(
                    [
                      { key: "all", label: `Semua (${data.promos.length})` },
                      {
                        key: "active",
                        label: `Aktif (${data.promos.filter((p) => p.isActive).length})`,
                      },
                      {
                        key: "archived",
                        label: `Archived (${data.promos.filter((p) => !p.isActive).length})`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setPromoFilter(f.key)}
                      className={`font-heading px-2.5 py-1 font-bold uppercase tracking-wider transition cursor-pointer ${
                        promoFilter === f.key
                          ? "bg-[#FDFDFD] text-[#060606]"
                          : "text-[#C4C4C4] hover:text-white"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                  {minimizedPanels.promoList ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>

            {!minimizedPanels.promoList && (
              <>
            {data.promos.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#757575]">
                Belum ada promo dibuat.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#EEEEEE] bg-[#F5F5F5] font-heading uppercase tracking-wider text-[#646463]">
                    <tr>
                      <th className="px-4 py-3">Promo</th>
                      <th className="px-4 py-3">Tipe &amp; Aturan</th>
                      <th className="px-4 py-3">Diskon</th>
                      <th className="px-4 py-3">Dipakai</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEEEEE]">
                    {data.promos
                      .filter((p) =>
                        promoFilter === "all"
                          ? true
                          : promoFilter === "active"
                          ? p.isActive
                          : !p.isActive
                      )
                      .map((promo) => {
                      const targetVideo = promo.videoId
                        ? data.videos.find((v) => v.id === promo.videoId)?.title
                        : "Semua Produk";
                      return (
                        <tr
                          key={promo.id}
                          className={
                            promo.isActive
                              ? "hover:bg-[#FAFAFA]"
                              : "bg-[#FAFAFA] opacity-75 hover:opacity-100"
                          }
                        >
                          <td className="px-4 py-3">
                            <p className="font-heading font-bold uppercase text-[#121212]">
                              {promo.name}
                            </p>
                            <p className="text-[11px] text-[#757575]">
                              Target: {targetVideo}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-heading inline-block bg-[#111111] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                {promo.type.replace("_", " ")}
                              </span>
                              <span
                                className={`font-heading inline-block px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                  promo.isStackable
                                    ? "bg-emerald-100 text-emerald-900"
                                    : "bg-[#EEEEEE] text-[#646463]"
                                }`}
                              >
                                {promo.isStackable
                                  ? "BISA DIGABUNG"
                                  : "TIDAK DIGABUNG"}
                              </span>
                            </div>
                            <div className="mt-1 text-[11px] text-[#4A4A4A]">
                              {promo.type === "REFERRAL_CODE" && (
                                <span className="font-mono font-bold text-[#FF6228]">
                                  CODE: {promo.code}
                                </span>
                              )}
                              {promo.type === "DATE_BASED" && (
                                <span>
                                  {promo.startsAt?.slice(0, 10)} →{" "}
                                  {promo.endsAt?.slice(0, 10)}
                                </span>
                              )}
                              {promo.type === "PURCHASE_NTH" && (
                                <span>Order ke-{promo.nthPurchase}</span>
                              )}
                              {promo.type === "BUNDLE" && (
                                <span>Minimal beli {promo.minItems || 2}+ video</span>
                              )}
                              {promo.type === "RANDOM_USER" && (
                                <div>
                                  <span className="font-semibold text-[#121212]">
                                    {promo.luckyPer100 || 1} dari setiap 100 user baru (
                                    {promo.luckyPer100 || 1}%)
                                  </span>
                                  {promo.targetUserEmail && (
                                    <span className="block font-mono text-[10px] text-[#757575]">
                                      Sample winner: {promo.targetUserEmail}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-heading text-base font-bold text-[#FF6228]">
                            {promo.discountPercent}% OFF
                          </td>
                          <td className="px-4 py-3 text-[#4A4A4A]">
                            <strong>{promo.usageCount}</strong>
                            {promo.maxUses ? ` / ${promo.maxUses}` : "×"}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => togglePromoActive(promo)}
                              title={
                                promo.isActive
                                  ? "Klik untuk Archive (pause promo)"
                                  : "Klik untuk Aktifkan promo"
                              }
                              className={`font-heading inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                                promo.isActive
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {promo.isActive ? "Aktif" : "Archived"}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              {promo.type === "RANDOM_USER" && (
                                <button
                                  type="button"
                                  onClick={() => rerollLuckyUser(promo)}
                                  title="Undi ulang random member"
                                  className="border border-[#CFCFCF] px-2 py-1 font-heading text-[10px] font-bold uppercase text-[#121212] hover:border-[#000000] cursor-pointer"
                                >
                                  Re-roll 🎲
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => startEditPromo(promo)}
                                title="Edit promo"
                                className="p-1.5 text-[#121212] hover:bg-[#F5F5F5] hover:text-[#FF6228] cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => togglePromoActive(promo)}
                                title={
                                  promo.isActive
                                    ? "Archive (pause promo)"
                                    : "Aktifkan promo"
                                }
                                className="p-1.5 text-[#646463] hover:bg-[#F5F5F5] hover:text-[#121212] cursor-pointer"
                              >
                                {promo.isActive ? (
                                  <Archive className="h-4 w-4" />
                                ) : (
                                  <ArchiveRestore className="h-4 w-4 text-emerald-700" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => deletePromo(promo)}
                                title="Hapus promo"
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
              </>
            )}
          </div>

          <AdminSiteSettingsPanel
            canEdit={can("promos:edit") || can("catalog:edit")}
            section="promo"
          />
        </div>
      )}

      {/* TAB 5: TIM & AKSES ADMIN (RBAC) */}
      {tab === "team" && can("team:manage") && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleSaveTeamMember}
            className="border border-[#000000] bg-[#FFFFFF] shadow-[0_10px_28px_rgba(0,0,0,0.06)]"
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("teamForm")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("teamForm");
                }
              }}
              className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <div>
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                  {editingTeamId ? "Edit Role & Izin Akun Admin" : "Buat Akun Admin Baru"}
                </h2>
                <p className="mt-0.5 text-[11px] text-[#C4C4C4]">
                  Atur role preset (Super Admin / Editor / Viewer) atau pilih izin granular per modul.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {editingTeamId && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetTeamForm();
                    }}
                    className="text-xs text-[#C4C4C4] hover:text-white cursor-pointer"
                  >
                    Batal Edit ✕
                  </button>
                )}
                <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                  {minimizedPanels.teamForm ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>

            {!minimizedPanels.teamForm && (
            <div className="space-y-5 p-6">
              {teamError && (
                <div className="border border-red-400 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {teamError}
                </div>
              )}

              {/* 3 Role Presets */}
              <div>
                <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                  Pilih Role Preset
                </p>
                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  {(["ADMIN_VIEWER", "ADMIN_EDITOR", "ADMIN"] as const).map((r) => {
                    const info = ROLE_PRESETS[r];
                    const active = teamRole === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => applyRolePreset(r)}
                        className={`border p-3.5 text-left transition cursor-pointer ${
                          active
                            ? "border-[#000000] bg-[#111111] text-[#FDFDFD]"
                            : "border-[#DDDDDD] bg-[#F5F5F5] text-[#121212] hover:border-[#000000]"
                        }`}
                      >
                        <p className="font-heading text-xs font-bold uppercase tracking-wider">
                          {info.label}
                        </p>
                        <p
                          className={`mt-1 text-[11px] ${
                            active ? "text-[#C4C4C4]" : "text-[#646463]"
                          }`}
                        >
                          {info.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Account Credentials */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Nama Lengkap *
                  </label>
                  <input
                    required
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Contoh: Raka Marketing"
                    className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Email Login *
                  </label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingTeamId)}
                    value={teamEmail}
                    onChange={(e) => setTeamEmail(e.target.value)}
                    placeholder="raka@hahahacorp.com"
                    className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm disabled:bg-[#F5F5F5] focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    {editingTeamId ? "Reset Password (Opsional)" : "Password Awal *"}
                  </label>
                  <input
                    type="password"
                    required={!editingTeamId}
                    minLength={editingTeamId ? 0 : 8}
                    value={teamPassword}
                    onChange={(e) => setTeamPassword(e.target.value)}
                    placeholder={editingTeamId ? "Kosongkan jika tidak ubah" : "Minimal 8 karakter"}
                    className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    No. HP (Opsional)
                  </label>
                  <input
                    value={teamPhone}
                    onChange={(e) => setTeamPhone(e.target.value)}
                    placeholder="+62812..."
                    className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                  />
                </div>
              </div>

              {/* Granular Permissions */}
              <div className="border border-[#EEEEEE] bg-[#F5F5F5] p-4">
                <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Izin Akses Granular (Custom per Akun)
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {PERMISSION_OPTIONS.map((perm) => {
                    const checked = teamPerms.includes(perm.key);
                    return (
                      <label
                        key={perm.key}
                        className={`flex items-center gap-2 border px-3 py-2 text-xs cursor-pointer ${
                          checked
                            ? "border-[#000000] bg-white font-semibold text-[#121212]"
                            : "border-[#DDDDDD] bg-white/70 text-[#646463]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setTeamPerms((prev) =>
                              prev.includes(perm.key)
                                ? prev.filter((p) => p !== perm.key)
                                : [...prev, perm.key]
                            )
                          }
                          className="h-3.5 w-3.5 accent-[#000000]"
                        />
                        <span>{perm.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={teamSubmitting || teamPerms.length === 0}
                className="font-heading inline-flex items-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4 text-[#FF6228]" />
                <span>
                  {teamSubmitting
                    ? "MENYIMPAN..."
                    : editingTeamId
                    ? "SIMPAN PERUBAHAN AKSES"
                    : "BUAT AKUN ADMIN"}
                </span>
              </button>
            </div>
            )}
          </form>

          {/* Team Members Table */}
          <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("teamList")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("teamList");
                }
              }}
              className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                Daftar Akun Admin &amp; Kontrol Akses ({data.teamMembers?.length ?? 0})
              </h2>
              <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                {minimizedPanels.teamList ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
              </span>
            </div>

            {!minimizedPanels.teamList && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EEEEEE] bg-[#F5F5F5] font-heading uppercase tracking-wider text-[#646463]">
                  <tr>
                    <th className="px-4 py-3">Admin</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Izin Aktif</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEE]">
                  {(data.teamMembers || []).map((m) => {
                    const isSelf = m.id === currentAdminId;
                    return (
                      <tr
                        key={m.id}
                        className={m.isRevoked ? "bg-red-50/40 opacity-75" : "hover:bg-[#FAFAFA]"}
                      >
                        <td className="px-4 py-3">
                          <p className="font-heading font-bold text-[#121212]">
                            {m.fullName} {isSelf && <span className="text-[10px] text-[#FF6228]">(Kamu)</span>}
                          </p>
                          <p className="font-mono text-[11px] text-[#757575]">
                            {m.email}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-heading px-2 py-0.5 text-[10px] font-bold uppercase ${
                              m.role === "ADMIN"
                                ? "bg-[#111111] text-[#FF6228]"
                                : m.role === "ADMIN_EDITOR"
                                ? "bg-emerald-100 text-emerald-900"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {m.role === "ADMIN"
                              ? "SUPER ADMIN"
                              : m.role === "ADMIN_EDITOR"
                              ? "EDITOR"
                              : "VIEWER"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {m.permissions.map((p) => (
                              <span
                                key={p}
                                className="border border-[#DDDDDD] bg-[#F5F5F5] px-1.5 py-0.5 font-mono text-[10px] text-[#121212]"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-heading px-2.5 py-1 text-[10px] font-bold uppercase ${
                              m.isRevoked
                                ? "bg-red-100 text-red-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {m.isRevoked ? "REVOKED" : "AKTIF"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {isSelf ? (
                            <span className="text-[11px] text-[#9A9A9A]">Owner Aktif</span>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEditTeamMember(m)}
                                title="Edit role & izin"
                                className="p-1.5 text-[#121212] hover:bg-[#F5F5F5] hover:text-[#FF6228] cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleTeamRevoke(m)}
                                className={`font-heading px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                                  m.isRevoked
                                    ? "bg-emerald-700 text-white hover:bg-emerald-800"
                                    : "bg-red-700 text-white hover:bg-red-800"
                                }`}
                              >
                                {m.isRevoked ? "Restore Access" : "Revoke Access"}
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteTeamMember(m)}
                                title="Cabut permanen"
                                className="p-1.5 text-[#757575] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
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

      {/* TAB INBOX PESAN CONTACT US */}
      {tab === "inbox" && (
        <AdminInboxPanel
          canEdit={can("catalog:edit")}
          onUnreadCountChange={setUnreadMessagesCount}
        />
      )}

      {/* TAB 6: KONTAK & AKUN OTP */}
      {tab === "settings" && (
        <AdminSiteSettingsPanel canEdit={can("catalog:edit")} section="contact" />
      )}

      {/* TAB 4: SHORT URL & EXTERNAL PLATFORM API */}
      {tab === "api" && (
        <div className="mt-6 space-y-6">
          {/* Short URLs & JSON Endpoints */}
          <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("apiShortUrls")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("apiShortUrls");
                }
              }}
              className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-[#FF6228]" />
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                  Short URL Produk &amp; Feed API (Jual di IG / TikTok / Goers / Web Lain)
                </h2>
              </div>
              <div className="flex items-center gap-2.5">
                <a
                  href="/api/public/products"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="font-heading inline-flex items-center gap-1 text-[11px] font-bold uppercase text-[#C4C4C4] hover:text-white"
                >
                  <span>Open Feed JSON</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                  {minimizedPanels.apiShortUrls ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>

            {!minimizedPanels.apiShortUrls && (
            <div className="divide-y divide-[#EEEEEE]">
              {data.videos.map((v) => {
                const code = v.shortCode || v.slug;
                const shortUrl = `${origin}/v/${code}`;
                const apiUrl = `${origin}/api/public/products/${code}`;
                return (
                  <div
                    key={v.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-heading text-sm font-bold uppercase text-[#121212]">
                        {v.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#646463]">
                        {formatIdr(v.priceIdr)} · {v.shortClicks} external clicks
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => copyText(shortUrl, `url-${v.id}`)}
                        className="font-heading inline-flex items-center gap-1.5 bg-[#000000] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#292929] cursor-pointer"
                      >
                        {copiedId === `url-${v.id}` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>Copy /v/{code}</span>
                      </button>
                      <button
                        onClick={() => copyText(apiUrl, `api-${v.id}`)}
                        className="font-heading inline-flex items-center gap-1.5 border border-[#CFCFCF] bg-[#FFFFFF] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#121212] hover:border-[#000000] cursor-pointer"
                      >
                        {copiedId === `api-${v.id}` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Code2 className="h-3.5 w-3.5" />
                        )}
                        <span>Copy Product API</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>

          {/* External Platform Fulfillment Webhook / API */}
          <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => togglePanel("apiExternalFulfillment")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePanel("apiExternalFulfillment");
                }
              }}
              className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
            >
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                External Platform Fulfillment API (Auto-Unlock Setelah Beli di Platform Lain)
              </h2>
              <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
                {minimizedPanels.apiExternalFulfillment ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
              </span>
            </div>
            {!minimizedPanels.apiExternalFulfillment && (
            <div className="space-y-4 p-6 text-xs text-[#4A4A4A]">
              <p>
                Jika kamu menjual tiket/video di platform eksternal (misal{" "}
                <strong>Goers, Lynk.id, Tokopedia, atau hahahacorp.com</strong>),
                hubungkan webhook platform tersebut ke endpoint di bawah untuk otomatis
                membuka akses video di akun member:
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#DDDDDD] bg-[#F5F5F5] px-4 py-3">
                <div>
                  <span className="font-heading text-[10px] font-bold uppercase text-[#757575]">
                    API Key (Header: x-api-key)
                  </span>
                  <p className="font-mono text-xs font-bold text-[#121212]">
                    {data.externalApiKey}
                  </p>
                </div>
                <button
                  onClick={() => copyText(data.externalApiKey, "apikey")}
                  className="font-heading inline-flex items-center gap-1 border border-[#121212] bg-white px-3 py-1.5 text-[11px] font-bold uppercase cursor-pointer"
                >
                  {copiedId === "apikey" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>Copy Key</span>
                </button>
              </div>

              <pre className="overflow-x-auto bg-[#111111] p-4 font-mono text-[11px] leading-relaxed text-[#FDFDFD]">
{`curl -X POST "${origin || "https://your-domain.com"}/api/public/grant-access" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${data.externalApiKey}" \\
  -d '{
    "email": "member@videovault.demo",
    "shortCode": "${data.videos[0]?.shortCode || "vol11"}",
    "externalOrderRef": "GOERS-INV-9901"
  }'`}
              </pre>
            </div>
            )}
          </div>
        </div>
      )}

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
