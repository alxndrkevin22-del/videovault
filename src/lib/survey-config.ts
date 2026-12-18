export interface SurveyAgeOption {
  value: string;
  desc: string;
}

export interface SurveyConfig {
  enabled: boolean;
  logoUrl: string;
  badgeText: string;
  headingTemplate: string;
  subtitle: string;
  genderOptions: string[];
  ageGroups: SurveyAgeOption[];
}

export const DEFAULT_SURVEY_CONFIG: SurveyConfig = {
  enabled: true,
  logoUrl: "/hahaha-corp-logo-white.png",
  badgeText: "BANTU KAMI MENGENAL KAMU!",
  headingTemplate: "Halo {name}! Kenalan Dulu Yuk",
  subtitle:
    "Bantu tim HAHAHA Corp nyiapin rekomendasi show & info tur yang paling pas buat kamu. Sifatnya sukarela kok — cuma 10 detik!",
  genderOptions: [
    "Laki-laki",
    "Perempuan",
    "Memilih tidak menyebutkan",
  ],
  ageGroups: [
    { value: "Gen Alpha", desc: "< 13 tahun" },
    { value: "Kaum Gen Z", desc: "13 – 22 tahun" },
    { value: "Milenial Gank", desc: "23 – 30 tahun" },
    { value: "Budak Korporat", desc: "31 – 59 tahun" },
    { value: "Menolak Tua", desc: "60+ tahun" },
  ],
};

export function parseSurveyConfig(raw?: string | null): SurveyConfig {
  if (!raw || !raw.trim()) return DEFAULT_SURVEY_CONFIG;
  try {
    const parsed = JSON.parse(raw) as Partial<SurveyConfig>;
    const genderOptions = Array.isArray(parsed.genderOptions)
      ? parsed.genderOptions.map((g) => String(g).trim()).filter(Boolean)
      : DEFAULT_SURVEY_CONFIG.genderOptions;
    const ageGroups = Array.isArray(parsed.ageGroups)
      ? parsed.ageGroups
          .map((item) => ({
            value: String(item?.value || "").trim(),
            desc: String(item?.desc || "").trim(),
          }))
          .filter((item) => item.value.length > 0)
      : DEFAULT_SURVEY_CONFIG.ageGroups;

    return {
      enabled:
        typeof parsed.enabled === "boolean"
          ? parsed.enabled
          : DEFAULT_SURVEY_CONFIG.enabled,
      logoUrl:
        typeof parsed.logoUrl === "string" && parsed.logoUrl.trim()
          ? parsed.logoUrl.trim()
          : DEFAULT_SURVEY_CONFIG.logoUrl,
      badgeText:
        typeof parsed.badgeText === "string" && parsed.badgeText.trim()
          ? parsed.badgeText.trim()
          : DEFAULT_SURVEY_CONFIG.badgeText,
      headingTemplate:
        typeof parsed.headingTemplate === "string" &&
        parsed.headingTemplate.trim()
          ? parsed.headingTemplate.trim()
          : DEFAULT_SURVEY_CONFIG.headingTemplate,
      subtitle:
        typeof parsed.subtitle === "string" && parsed.subtitle.trim()
          ? parsed.subtitle.trim()
          : DEFAULT_SURVEY_CONFIG.subtitle,
      genderOptions:
        genderOptions.length > 0
          ? genderOptions
          : DEFAULT_SURVEY_CONFIG.genderOptions,
      ageGroups:
        ageGroups.length > 0 ? ageGroups : DEFAULT_SURVEY_CONFIG.ageGroups,
    };
  } catch {
    return DEFAULT_SURVEY_CONFIG;
  }
}
