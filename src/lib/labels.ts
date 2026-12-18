export interface LabelCandidateVideo {
  id: string;
  title?: string;
  subtitle?: string;
  description?: string;
  slug?: string;
  category: string;
  resolution: string;
  priceIdr: number;
  shortClicks: number;
  salesCount: number;
  createdAt: Date | string;
}

export interface CatalogLabelRuleInput {
  id: string;
  label: string;
  priority: number;
  isActive: boolean;
  showAsPopup?: boolean;
  popupIntervalMin?: number;
  resolutionContains: string | null;
  keywordContains?: string | null;
  topSalesRank: number | null;
  minSales: number | null;
  topClicksRank: number | null;
  minClicks: number | null;
  releasedWithinDays: number | null;
  releaseDaysOp?: string | null;
  minPriceIdr?: number | null;
  maxPriceIdr: number | null;
  scopeType: string;
  scopeCategory: string | null;
  scopeVideoIds: string | null;
  createdAt?: Date | string;
}

export function parseScopeVideoIds(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function evaluateCatalogLabels(
  videos: LabelCandidateVideo[],
  rules: CatalogLabelRuleInput[]
): {
  badgeByVideoId: Record<string, string>;
  matchedVideoIdsByRule: Record<string, string[]>;
  popupMatch: {
    label: string;
    videoId: string;
    ruleId: string;
    intervalMin: number;
  } | null;
} {
  const sortedRules = [...rules].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return at - bt;
  });

  const nowMs = Date.now();
  const badgeByVideoId: Record<string, string> = {};
  const matchedVideoIdsByRule: Record<string, string[]> = {};
  let popupMatch: {
    label: string;
    videoId: string;
    ruleId: string;
    intervalMin: number;
  } | null = null;

  for (const rule of sortedRules) {
    if (!rule.isActive) {
      matchedVideoIdsByRule[rule.id] = [];
      continue;
    }

    let scopedVideos = videos;
    if (rule.scopeType === "CATEGORY" && rule.scopeCategory) {
      const targetCat = rule.scopeCategory.trim().toLowerCase();
      scopedVideos = videos.filter(
        (v) => v.category.trim().toLowerCase() === targetCat
      );
    } else if (rule.scopeType === "SELECTED_VIDEOS") {
      const allowedIds = new Set(parseScopeVideoIds(rule.scopeVideoIds));
      scopedVideos = videos.filter((v) => allowedIds.has(v.id));
    }

    const salesSorted = [...scopedVideos].sort(
      (a, b) => b.salesCount - a.salesCount
    );
    const salesRankMap = new Map<string, number>();
    salesSorted.forEach((v, idx) => salesRankMap.set(v.id, idx + 1));

    const clicksSorted = [...scopedVideos].sort(
      (a, b) => b.shortClicks - a.shortClicks
    );
    const clicksRankMap = new Map<string, number>();
    clicksSorted.forEach((v, idx) => clicksRankMap.set(v.id, idx + 1));

    const matchedIds: string[] = [];

    for (const v of scopedVideos) {
      if (rule.keywordContains && rule.keywordContains.trim() !== "") {
        const terms = rule.keywordContains
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean);
        if (terms.length > 0) {
          const haystack = `${v.title || ""} ${v.subtitle || ""} ${v.description || ""} ${v.category || ""} ${v.slug || ""}`.toLowerCase();
          const hasMatch = terms.some((term) => haystack.includes(term));
          if (!hasMatch) continue;
        }
      } else if (rule.resolutionContains && rule.resolutionContains.trim() !== "") {
        if (
          !v.resolution
            .toLowerCase()
            .includes(rule.resolutionContains.trim().toLowerCase())
        ) {
          continue;
        }
      }

      if (rule.minSales !== null && rule.minSales !== undefined) {
        if (v.salesCount < rule.minSales) continue;
      }

      if (rule.topSalesRank !== null && rule.topSalesRank !== undefined) {
        const rank = salesRankMap.get(v.id) ?? Infinity;
        if (v.salesCount <= 0 || rank > rule.topSalesRank) continue;
      }

      if (rule.minClicks !== null && rule.minClicks !== undefined) {
        if (v.shortClicks < rule.minClicks) continue;
      }

      if (rule.topClicksRank !== null && rule.topClicksRank !== undefined) {
        const rank = clicksRankMap.get(v.id) ?? Infinity;
        if (v.shortClicks <= 0 || rank > rule.topClicksRank) continue;
      }

      if (
        rule.releasedWithinDays !== null &&
        rule.releasedWithinDays !== undefined
      ) {
        const ageDays = (nowMs - new Date(v.createdAt).getTime()) / 86_400_000;
        if ((rule.releaseDaysOp || "LTE") === "GTE") {
          if (ageDays < rule.releasedWithinDays) continue;
        } else {
          if (ageDays > rule.releasedWithinDays) continue;
        }
      }

      if (rule.minPriceIdr !== null && rule.minPriceIdr !== undefined) {
        if (v.priceIdr < rule.minPriceIdr) continue;
      }

      if (rule.maxPriceIdr !== null && rule.maxPriceIdr !== undefined) {
        if (v.priceIdr > rule.maxPriceIdr) continue;
      }

      matchedIds.push(v.id);
      if (!badgeByVideoId[v.id]) {
        badgeByVideoId[v.id] = rule.label;
      }
    }

    matchedVideoIdsByRule[rule.id] = matchedIds;
    if (rule.showAsPopup && !popupMatch && matchedIds.length > 0) {
      popupMatch = {
        label: rule.label,
        videoId: matchedIds[0],
        ruleId: rule.id,
        intervalMin: rule.popupIntervalMin ?? 5,
      };
    }
  }

  return { badgeByVideoId, matchedVideoIdsByRule, popupMatch };
}
