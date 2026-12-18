import { NextResponse } from "next/server";
import { getSiteSettings, isMaintenanceActive } from "@/lib/site-settings";
import { parseSurveyConfig } from "@/lib/survey-config";
import { parseSecurityConfig } from "@/lib/security-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json({
    bgmEnabled: settings.bgmEnabled,
    bgmAutoplay: settings.bgmAutoplay,
    bgmCaption: settings.bgmCaption,
    bgmTitle: settings.bgmTitle,
    bgmAudioUrl: settings.bgmAudioUrl,
    bgmLogoUrl: settings.bgmLogoUrl,
    otpEmailSenderName: settings.otpEmailSenderName,
    otpEmailSenderAddress: settings.otpEmailSenderAddress,
    otpWhatsappSenderName: settings.otpWhatsappSenderName,
    otpWhatsappNumber: settings.otpWhatsappNumber,
    maintenanceEnabled: settings.maintenanceEnabled,
    maintenanceUntil: settings.maintenanceUntil,
    maintenanceMessage: settings.maintenanceMessage,
    maintenanceActive: isMaintenanceActive(settings),
    surveyConfig: parseSurveyConfig(settings.surveyConfig),
    securityConfig: parseSecurityConfig(settings.securityConfig),
  });
}
