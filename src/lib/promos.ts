import crypto from "crypto";
import { prisma } from "./prisma";

export interface AppliedDiscountResult {
  subtotalIdr: number;
  discountPercent: number;
  discountIdr: number;
  finalTotalIdr: number;
  appliedLabel: string | null;
  appliedPromoId: string | null;
  promoError?: string;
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
 * (BUNDLE, DATE_BASED, PURCHASE_NTH, REFERRAL_CODE, RANDOM_USER)
 * and picks the single highest discount for the buyer.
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
  let bestPromo: { id: string; name: string; discountPercent: number } | null =
    null;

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
      bestPromo = {
        id: matched.id,
        name: `Referral ${matched.code}`,
        discountPercent: matched.discountPercent,
      };
    }
  }

  // Evaluate automatic DB promos (BUNDLE, DATE_BASED, PURCHASE_NTH, RANDOM_USER)
  for (const promo of activePromos) {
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

    if (
      eligible &&
      (!bestPromo || promo.discountPercent > bestPromo.discountPercent)
    ) {
      bestPromo = {
        id: promo.id,
        name: label,
        discountPercent: promo.discountPercent,
      };
    }
  }

  if (bestPromo) {
    const discountIdr = Math.round(
      (subtotalIdr * bestPromo.discountPercent) / 100
    );
    return {
      subtotalIdr,
      discountPercent: bestPromo.discountPercent,
      discountIdr,
      finalTotalIdr: subtotalIdr - discountIdr,
      appliedLabel: bestPromo.name,
      appliedPromoId: bestPromo.id,
      promoError,
    };
  }

  return {
    subtotalIdr,
    discountPercent: 0,
    discountIdr: 0,
    finalTotalIdr: subtotalIdr,
    appliedLabel: null,
    appliedPromoId: null,
    promoError,
  };
}
