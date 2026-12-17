import crypto from "crypto";
import { prisma } from "./prisma";

export interface AppliedDiscountResult {
  subtotalIdr: number;
  discountPercent: number;
  discountIdr: number;
  finalTotalIdr: number;
  appliedLabel: string | null;
  appliedPromoId: string | null;
  appliedPromoIds: string[];
  promoError?: string;
}

interface EligiblePromoCandidate {
  id: string;
  type: string;
  name: string;
  discountPercent: number;
  isStackable: boolean;
}

/**
 * Deterministic 0..99 bucket for a (userId, promoId) pair so that exactly
 * `luckyPer100` out of every 100 newly registered users win the lucky drop.
 */
function getUserLuckyBucket(userId: string, promoId: string): number {
  const hash = crypto
    .createHash("sha256")
    .update(`${userId}:${promoId}`)
    .digest();
  return hash.readUInt16BE(0) % 100;
}

/**
 * Evaluates ALL active database Promotions
 * (BUNDLE, DATE_BASED, PURCHASE_NTH, REFERRAL_CODE, RANDOM_USER),
 * supporting both stackable (`isStackable = true`, summed up to 90%)
 * and exclusive (`isStackable = false`, single best) promos.
 */
export async function evaluateCheckoutDiscount(params: {
  userId?: string | null;
  videos: Array<{ id: string; priceIdr: number }>;
  referralCode?: string | null;
}): Promise<AppliedDiscountResult> {
  const subtotalIdr = params.videos.reduce((sum, v) => sum + v.priceIdr, 0);
  const videoIdSet = new Set(params.videos.map((v) => v.id));
  const now = new Date();
  const normalizedCode = params.referralCode?.trim().toUpperCase() || null;

  const [activePromos, userPaidCount] = await Promise.all([
    prisma.promotion.findMany({
      where: { isActive: true },
      orderBy: { discountPercent: "desc" },
    }),
    params.userId
      ? prisma.order.count({
          where: { userId: params.userId, status: "PAID" },
        })
      : Promise.resolve(0),
  ]);

  let promoError: string | undefined;
  const eligibleList: EligiblePromoCandidate[] = [];

  // Validate explicitly typed referral code first if provided
  if (normalizedCode) {
    const matched = activePromos.find(
      (p) =>
        p.type === "REFERRAL_CODE" && p.code?.toUpperCase() === normalizedCode
    );
    if (!matched) {
      promoError = `Kode promo "${normalizedCode}" tidak ditemukan atau tidak aktif.`;
    } else if (matched.maxUses && matched.usageCount >= matched.maxUses) {
      promoError = `Kuota kode promo "${normalizedCode}" sudah habis.`;
    } else if (matched.videoId && !videoIdSet.has(matched.videoId)) {
      promoError = `Kode "${normalizedCode}" hanya berlaku untuk produk tertentu.`;
    } else {
      eligibleList.push({
        id: matched.id,
        type: matched.type,
        name: `Referral ${matched.code}`,
        discountPercent: matched.discountPercent,
        isStackable: Boolean(matched.isStackable),
      });
    }
  }

  // Evaluate automatic DB promos (BUNDLE, DATE_BASED, PURCHASE_NTH, RANDOM_USER)
  let bestEligibleBundle: EligiblePromoCandidate | null = null;

  for (const promo of activePromos) {
    if (promo.type === "REFERRAL_CODE") continue;
    if (promo.maxUses && promo.usageCount >= promo.maxUses) continue;
    if (promo.videoId && !videoIdSet.has(promo.videoId)) continue;

    let eligible = false;
    let label = promo.name;

    if (promo.type === "BUNDLE") {
      const required = promo.minItems || 2;
      eligible = params.videos.length >= required;
      label = promo.name;
    } else if (promo.type === "DATE_BASED") {
      const afterStart = !promo.startsAt || now >= promo.startsAt;
      const beforeEnd = !promo.endsAt || now <= promo.endsAt;
      eligible = afterStart && beforeEnd;
      label = `Promo Tanggal: ${promo.name}`;
    } else if (
      promo.type === "PURCHASE_NTH" &&
      params.userId &&
      promo.nthPurchase
    ) {
      eligible = userPaidCount + 1 === promo.nthPurchase;
      label = `Diskon Pembelian ke-${promo.nthPurchase}`;
    } else if (promo.type === "RANDOM_USER" && params.userId) {
      const directWinner =
        Boolean(promo.targetUserId) && promo.targetUserId === params.userId;
      const quotaPer100 = promo.luckyPer100 ?? 0;
      const lotteryWinner =
        quotaPer100 > 0 &&
        getUserLuckyBucket(params.userId, promo.id) < quotaPer100;
      eligible = directWinner || lotteryWinner;
      label = `Lucky Member Drop: ${promo.name}`;
    }

    if (!eligible) continue;

    const candidate: EligiblePromoCandidate = {
      id: promo.id,
      type: promo.type,
      name: label,
      discountPercent: promo.discountPercent,
      isStackable: Boolean(promo.isStackable),
    };

    // Keep only the single highest eligible BUNDLE tier so 2+ vs 3+ bundles don't stack with each other
    if (promo.type === "BUNDLE") {
      if (
        !bestEligibleBundle ||
        candidate.discountPercent > bestEligibleBundle.discountPercent
      ) {
        bestEligibleBundle = candidate;
      }
    } else {
      eligibleList.push(candidate);
    }
  }

  if (bestEligibleBundle) {
    eligibleList.push(bestEligibleBundle);
  }

  if (eligibleList.length === 0) {
    return {
      subtotalIdr,
      discountPercent: 0,
      discountIdr: 0,
      finalTotalIdr: subtotalIdr,
      appliedLabel: null,
      appliedPromoId: null,
      appliedPromoIds: [],
      promoError,
    };
  }

  const stackable = eligibleList.filter((p) => p.isStackable);
  const exclusive = eligibleList.filter((p) => !p.isStackable);

  const stackedPercent =
    stackable.length > 0
      ? Math.min(
          90,
          stackable.reduce((sum, p) => sum + p.discountPercent, 0)
        )
      : 0;
  const stackedIds = stackable.map((p) => p.id);
  const stackedLabel = stackable.map((p) => p.name).join(" + ");

  const bestExclusive = exclusive.sort(
    (a, b) => b.discountPercent - a.discountPercent
  )[0];
  const exclusivePercent = bestExclusive ? bestExclusive.discountPercent : 0;

  let finalPercent = 0;
  let finalLabel: string | null = null;
  let finalIds: string[] = [];

  if (stackedPercent > exclusivePercent) {
    finalPercent = stackedPercent;
    finalLabel = stackedLabel;
    finalIds = stackedIds;
  } else if (bestExclusive) {
    finalPercent = exclusivePercent;
    finalLabel = bestExclusive.name;
    finalIds = [bestExclusive.id];
  }

  if (finalPercent <= 0) {
    return {
      subtotalIdr,
      discountPercent: 0,
      discountIdr: 0,
      finalTotalIdr: subtotalIdr,
      appliedLabel: null,
      appliedPromoId: null,
      appliedPromoIds: [],
      promoError,
    };
  }

  const discountIdr = Math.round((subtotalIdr * finalPercent) / 100);
  return {
    subtotalIdr,
    discountPercent: finalPercent,
    discountIdr,
    finalTotalIdr: subtotalIdr - discountIdr,
    appliedLabel: finalLabel,
    appliedPromoId: finalIds[0] ?? null,
    appliedPromoIds: finalIds,
    promoError,
  };
}
