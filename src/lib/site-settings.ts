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
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  bgmEnabled: true,
  bgmCaption: "PROMO · OFFICIAL SOUNDTRACK",
  bgmTitle: "HAHAHA Corp Theme — Studio Vault Mix",
  bgmAudioUrl: null,
  bgmLogoUrl: null,
  otpEmailSenderName: "HAHAHA Digital",
  otpEmailSenderAddress: "onboarding@resend.dev",
  otpWhatsappSenderName: "HAHAHA Corp Official WA",
  otpWhatsappNumber: "+62 812-3456-7890",
};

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
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}
