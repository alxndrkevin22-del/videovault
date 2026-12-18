export interface SecurityConfig {
  fullscreenOnly: boolean;
  watermarkEnabled: boolean;
  antiCaptureShield: boolean;
  rateLimitEnabled: boolean;
  emailOtpRequired: boolean;
}

export const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  fullscreenOnly: true,
  watermarkEnabled: true,
  antiCaptureShield: true,
  rateLimitEnabled: true,
  emailOtpRequired: true,
};

export function parseSecurityConfig(raw?: string | null): SecurityConfig {
  if (!raw || !raw.trim()) return DEFAULT_SECURITY_CONFIG;
  try {
    const parsed = JSON.parse(raw) as Partial<SecurityConfig>;
    return {
      fullscreenOnly:
        typeof parsed.fullscreenOnly === "boolean"
          ? parsed.fullscreenOnly
          : DEFAULT_SECURITY_CONFIG.fullscreenOnly,
      watermarkEnabled:
        typeof parsed.watermarkEnabled === "boolean"
          ? parsed.watermarkEnabled
          : DEFAULT_SECURITY_CONFIG.watermarkEnabled,
      antiCaptureShield:
        typeof parsed.antiCaptureShield === "boolean"
          ? parsed.antiCaptureShield
          : DEFAULT_SECURITY_CONFIG.antiCaptureShield,
      rateLimitEnabled:
        typeof parsed.rateLimitEnabled === "boolean"
          ? parsed.rateLimitEnabled
          : DEFAULT_SECURITY_CONFIG.rateLimitEnabled,
      emailOtpRequired:
        typeof parsed.emailOtpRequired === "boolean"
          ? parsed.emailOtpRequired
          : DEFAULT_SECURITY_CONFIG.emailOtpRequired,
    };
  } catch {
    return DEFAULT_SECURITY_CONFIG;
  }
}
