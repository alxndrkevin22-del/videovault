import type { AdminOrder } from "@/components/admin/types";

export type TimeframeKey =
  | "ALL"
  | "1H"
  | "12H"
  | "1D"
  | "1W"
  | "1M"
  | "D"
  | "W"
  | "M"
  | "Y";

export const TIMEFRAME_OPTIONS: ReadonlyArray<{
  key: TimeframeKey;
  code: string;
  label: string;
}> = [
  { key: "1H", code: "1H", label: "1 Jam Terakhir" },
  { key: "12H", code: "12H", label: "12 Jam Terakhir" },
  { key: "1D", code: "1D", label: "24 Jam Terakhir" },
  { key: "1W", code: "1W", label: "7 Hari Terakhir" },
  { key: "1M", code: "1M", label: "30 Hari Terakhir" },
  { key: "D", code: "D", label: "Hari Ini" },
  { key: "W", code: "W", label: "Minggu Ini" },
  { key: "M", code: "M", label: "Bulan Ini" },
  { key: "Y", code: "Y", label: "Tahun Ini" },
  { key: "ALL", code: "∞", label: "All Time" },
];

export function filterOrdersByTimeframe(
  orders: AdminOrder[],
  range: TimeframeKey
): AdminOrder[] {
  if (range === "ALL") return orders;
  const now = new Date();
  const nowMs = now.getTime();
  let cutoffMs = 0;

  if (range === "1H") cutoffMs = nowMs - 3_600_000;
  else if (range === "12H") cutoffMs = nowMs - 12 * 3_600_000;
  else if (range === "1D") cutoffMs = nowMs - 24 * 3_600_000;
  else if (range === "1W") cutoffMs = nowMs - 7 * 86_400_000;
  else if (range === "1M") cutoffMs = nowMs - 30 * 86_400_000;
  else if (range === "D") {
    cutoffMs = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
  } else if (range === "W") {
    const day = now.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    cutoffMs = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - diffToMonday
    ).getTime();
  } else if (range === "M") {
    cutoffMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  } else if (range === "Y") {
    cutoffMs = new Date(now.getFullYear(), 0, 1).getTime();
  }

  return orders.filter((o) => new Date(o.createdAt).getTime() >= cutoffMs);
}
