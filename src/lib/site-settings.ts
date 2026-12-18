import { prisma } from "./prisma";

export interface TextStyleConfig {
  font?: "heading" | "body" | "serif" | "mono";
  size?: "sm" | "md" | "lg" | "xl";
  bold?: boolean;
  italic?: boolean;
  color?: string;
}

export interface HomepageStylesConfig {
  promoPill: TextStyleConfig;
  headingMain: TextStyleConfig;
  headingAccentText: string;
  headingAccent: TextStyleConfig;
  subtitle: TextStyleConfig;
  marquee: TextStyleConfig;
}

export const DEFAULT_HOMEPAGE_STYLES: HomepageStylesConfig = {
  promoPill: { font: "heading", size: "sm", bold: true, italic: false, color: "#FF6228" },
  headingMain: { font: "heading", size: "lg", bold: true, italic: false, color: "#121212" },
  headingAccentText: "DI DIGITAL VAULT",
  headingAccent: { font: "heading", size: "lg", bold: false, italic: true, color: "#757575" },
  subtitle: { font: "body", size: "md", bold: false, italic: false, color: "#646463" },
  marquee: { font: "heading", size: "sm", bold: true, italic: false, color: "#FDFDFD" },
};

export function getFontClass(font?: TextStyleConfig["font"]): string {
  switch (font) {
    case "body":
      return "font-sans";
    case "serif":
      return "font-serif";
    case "mono":
      return "font-mono";
    case "heading":
    default:
      return "font-heading";
  }
}

export function parseHomepageStyles(raw?: string | null): HomepageStylesConfig {
  if (!raw || raw.trim() === "") return DEFAULT_HOMEPAGE_STYLES;
  try {
    const parsed = JSON.parse(raw) as Partial<HomepageStylesConfig>;
    return {
      promoPill: { ...DEFAULT_HOMEPAGE_STYLES.promoPill, ...(parsed.promoPill || {}) },
      headingMain: { ...DEFAULT_HOMEPAGE_STYLES.headingMain, ...(parsed.headingMain || {}) },
      headingAccentText:
        typeof parsed.headingAccentText === "string"
          ? parsed.headingAccentText
          : DEFAULT_HOMEPAGE_STYLES.headingAccentText,
      headingAccent: {
        ...DEFAULT_HOMEPAGE_STYLES.headingAccent,
        ...(parsed.headingAccent || {}),
      },
      subtitle: { ...DEFAULT_HOMEPAGE_STYLES.subtitle, ...(parsed.subtitle || {}) },
      marquee: { ...DEFAULT_HOMEPAGE_STYLES.marquee, ...(parsed.marquee || {}) },
    };
  } catch {
    return DEFAULT_HOMEPAGE_STYLES;
  }
}

export interface SiteSettingsData {
  bgmEnabled: boolean;
  bgmAutoplay: boolean;
  bgmCaption: string;
  bgmTitle: string;
  bgmAudioUrl: string | null;
  bgmLogoUrl: string | null;
  otpEmailSenderName: string;
  otpEmailSenderAddress: string;
  otpWhatsappSenderName: string;
  otpWhatsappNumber: string;
  maintenanceEnabled: boolean;
  maintenanceUntil: string | null;
  maintenanceMessage: string;
  heroVideoUrl: string | null;
  marqueeItems: string | null;
  catalogPromoPill: string;
  catalogHeading: string;
  catalogSubtitle: string;
  instagramUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
  homepageStyles: string | null;
  surveyConfig: string | null;
  securityConfig: string | null;
}

export const DEFAULT_MARQUEE_ITEMS = [
  "HAHAHA DIGITAL VAULT",
  "STAND-UP COMEDY SPECIALS",
  "ERNEST PRAKASA",
  "ARIE KRITING",
  "BOAH SARTIKA",
  "PRISKA BARU SEGU",
  "GE PAMUNGKAS",
  "SOLEH SOLIHUN",
  "OPEN MIC EKSKLUSIF",
];

export function parseMarqueeItems(raw?: string | null): string[] {
  if (!raw || raw.trim() === "") return DEFAULT_MARQUEE_ITEMS;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed
        .map((item) => String(item).trim())
        .filter(Boolean);
      if (cleaned.length > 0) return cleaned;
    }
  } catch {
  }
  const lines = raw
    .split(/\r?\n|\||,/)
    .map((s) => s.trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : DEFAULT_MARQUEE_ITEMS;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  bgmEnabled: false,
  bgmAutoplay: true,
  bgmCaption: "TONTON PULKAM SEKARANG DI BIOSKOP TERDEKAT",
  bgmTitle: "Pulo Samosir — Axelo Nababan (OST Pulang Kampung)",
  bgmAudioUrl:
    "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/54/c6/2a/54c62aa0-7562-75f5-54ac-6b3375e7df97/mzaf_13350326652603089935.plus.aac.p.m4a",
  bgmLogoUrl:
    "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/6a/d4/d7/6ad4d7b6-891f-def3-7171-d8ca997136fd/26UM1IM46598.rgb.jpg/300x300bb.jpg",
  otpEmailSenderName: "HAHAHA Digital",
  otpEmailSenderAddress: "onboarding@resend.dev",
  otpWhatsappSenderName: "HAHAHA Corp Official WA",
  otpWhatsappNumber: "+62 812-3456-7890",
  maintenanceEnabled: false,
  maintenanceUntil: null,
  maintenanceMessage:
    "Kami sedang melakukan pemeliharaan server untuk pengalaman menonton yang lebih baik.",
  heroVideoUrl: null,
  marqueeItems: DEFAULT_MARQUEE_ITEMS.join("\n"),
  catalogPromoPill: "Beli 2 Hemat 10% · Beli 3+ Hemat 20% Otomatis",
  catalogHeading: "YANG SERU-SERU",
  catalogSubtitle:
    "Tonton teaser langsung sebelum beli. Gabungkan beberapa special show sekaligus untuk potongan bundle otomatis di checkout.",
  instagramUrl: "https://www.instagram.com/hahaha_corp/",
  tiktokUrl: "https://www.tiktok.com/@hahaha_corp",
  youtubeUrl: "https://www.youtube.com/@hahaha_tv",
  homepageStyles: null,
  surveyConfig: null,
  securityConfig: null,
};

export function isMaintenanceActive(
  settings: Pick<SiteSettingsData, "maintenanceEnabled" | "maintenanceUntil">,
  nowMs = Date.now()
): boolean {
  if (!settings.maintenanceEnabled) return false;
  if (!settings.maintenanceUntil) return true;
  return new Date(settings.maintenanceUntil).getTime() > nowMs;
}

export async function getSiteSettings(): Promise<SiteSettingsData> {
  try {
    const row = await prisma.siteSettings.findUnique({
      where: { id: "default" },
    });
    if (!row) return DEFAULT_SITE_SETTINGS;
    return {
      bgmEnabled: row.bgmEnabled,
      bgmAutoplay: row.bgmAutoplay,
      bgmCaption: row.bgmCaption,
      bgmTitle: row.bgmTitle,
      bgmAudioUrl: row.bgmAudioUrl,
      bgmLogoUrl: row.bgmLogoUrl,
      otpEmailSenderName: row.otpEmailSenderName,
      otpEmailSenderAddress: row.otpEmailSenderAddress,
      otpWhatsappSenderName: row.otpWhatsappSenderName,
      otpWhatsappNumber: row.otpWhatsappNumber,
      maintenanceEnabled: row.maintenanceEnabled,
      maintenanceUntil: row.maintenanceUntil
        ? row.maintenanceUntil.toISOString()
        : null,
      maintenanceMessage: row.maintenanceMessage,
      heroVideoUrl: row.heroVideoUrl,
      marqueeItems: row.marqueeItems ?? DEFAULT_SITE_SETTINGS.marqueeItems,
      catalogPromoPill: row.catalogPromoPill,
      catalogHeading: row.catalogHeading,
      catalogSubtitle: row.catalogSubtitle,
      instagramUrl: row.instagramUrl,
      tiktokUrl: row.tiktokUrl,
      youtubeUrl: row.youtubeUrl,
      homepageStyles: row.homepageStyles ?? null,
      surveyConfig: row.surveyConfig ?? null,
      securityConfig: row.securityConfig ?? null,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}
