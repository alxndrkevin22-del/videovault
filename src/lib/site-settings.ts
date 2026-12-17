import { prisma } from "./prisma";

export interface SiteSettingsData {
  bgmEnabled: boolean;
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
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  bgmEnabled: false,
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
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}
