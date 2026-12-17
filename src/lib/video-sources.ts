export interface VideoSourceVariant {
  label: string;
  url: string;
  fileSizeMb?: number;
  isDefault?: boolean;
}

export const VIDEO_RESOLUTION_SLOTS = [
  "4K UHD (2160p)",
  "1080p Full HD",
  "720p HD",
  "480p SD",
] as const;

export function normalizeVideoSources(
  items: VideoSourceVariant[]
): VideoSourceVariant[] {
  const valid = items
    .filter(
      (item) =>
        item &&
        typeof item.label === "string" &&
        item.label.trim().length > 0 &&
        typeof item.url === "string" &&
        item.url.trim().length > 0
    )
    .map((item) => ({
      label: item.label.trim(),
      url: item.url.trim(),
      ...(typeof item.fileSizeMb === "number" && Number.isFinite(item.fileSizeMb)
        ? { fileSizeMb: Math.max(1, Math.round(item.fileSizeMb)) }
        : {}),
      isDefault: Boolean(item.isDefault),
    }));

  if (valid.length === 0) return [];

  const firstDefaultIdx = valid.findIndex((item) => item.isDefault);
  const activeIdx = firstDefaultIdx >= 0 ? firstDefaultIdx : 0;

  return valid.map((item, idx) => ({
    ...item,
    isDefault: idx === activeIdx,
  }));
}

export function parseVideoSources(raw?: string | null): VideoSourceVariant[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return normalizeVideoSources(parsed as VideoSourceVariant[]);
  } catch {
    return [];
  }
}

export function getDefaultVideoSource(
  sources: VideoSourceVariant[]
): VideoSourceVariant | null {
  if (sources.length === 0) return null;
  return sources.find((s) => s.isDefault) || sources[0];
}
