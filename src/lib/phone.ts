export function normalizePhone(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[\s\-().]/g, "");
  if (!cleaned) return null;
  if (cleaned.startsWith("08")) {
    return `+62${cleaned.slice(1)}`;
  }
  if (cleaned.startsWith("62") && !cleaned.startsWith("+")) {
    return `+${cleaned}`;
  }
  return cleaned;
}

export function phoneLookupVariants(raw: string): string[] {
  const trimmed = raw.trim();
  const digitsOnly = trimmed.replace(/[\s\-().]/g, "");
  const variants = new Set<string>([trimmed, digitsOnly]);

  const normalized = normalizePhone(trimmed);
  if (normalized) {
    variants.add(normalized);
    if (normalized.startsWith("+62")) {
      variants.add(normalized.slice(1)); // 628...
      variants.add(`0${normalized.slice(3)}`); // 08...
    }
  }

  return Array.from(variants).filter(Boolean);
}
