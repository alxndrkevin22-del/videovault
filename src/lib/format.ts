export function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}h ${mins.toString().padStart(2, "0")}m`;
  }
  return `${mins}m ${secs.toString().padStart(2, "0")}s`;
}

export function formatFileSize(mb: number): string {
  if (mb >= 1000) {
    return `${(mb / 1000).toFixed(1)} GB`;
  }
  return `${mb} MB`;
}

/**
 * Tiered bundle discount to encourage multi-video purchases:
 * - 2 videos: 10% OFF
 * - 3+ videos: 20% OFF
 */
export function calculateBundlePricing(prices: number[]): {
  subtotalIdr: number;
  discountPercent: number;
  discountIdr: number;
  finalTotalIdr: number;
} {
  const subtotalIdr = prices.reduce((sum, p) => sum + p, 0);
  const count = prices.length;
  const discountPercent = count >= 3 ? 20 : count === 2 ? 10 : 0;
  const discountIdr = Math.round((subtotalIdr * discountPercent) / 100);
  const finalTotalIdr = subtotalIdr - discountIdr;
  return { subtotalIdr, discountPercent, discountIdr, finalTotalIdr };
}

