export interface AdminVideo {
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

export interface AdminOrder {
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

export interface AdminPlaybackLog {
  id: string;
  watermarkCode: string;
  ipAddress: string | null;
  createdAt: string;
  user: { email: string; fullName: string };
  video: { title: string };
}

export interface AdminPromo {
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

export interface AdminLabelRule {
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

export interface AdminMemberAnalytics {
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

export interface AdminTeamMember {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: "ADMIN" | "ADMIN_EDITOR" | "ADMIN_VIEWER";
  permissions: string[];
  isRevoked: boolean;
  createdAt: string;
}

export interface OverviewData {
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

export const HAHAHA_TALENT_LIST = [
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

export function composeSubtitle(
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

export function parseSubtitleToFields(raw: string): {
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

export type TabKey =
  | "overview"
  | "catalog"
  | "labels"
  | "promos"
  | "survey"
  | "security"
  | "team"
  | "inbox"
  | "settings"
  | "api";

export const PERMISSION_OPTIONS = [
  { key: "analytics:view", label: "Analisa & Laporan (Read)" },
  { key: "catalog:edit", label: "Kelola Katalog & Upload Video" },
  { key: "labels:edit", label: "Kelola Label Otomatis & Pop-Up" },
  { key: "promos:edit", label: "Kelola Promo & Diskon" },
  { key: "members:export", label: "CRM Member & Export CSV" },
  { key: "team:manage", label: "Kelola Tim & Revoke Akses" },
] as const;

export const ROLE_PRESETS: Record<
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
