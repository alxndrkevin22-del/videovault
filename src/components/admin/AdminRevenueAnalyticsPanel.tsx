"use client";

import { useState } from "react";
import { Download, Sparkles } from "lucide-react";
import { formatIdr } from "@/lib/format";
import { downloadCsvRows } from "./csv";
import { HAHAHA_TALENT_LIST, type OverviewData } from "./types";

export function AdminRevenueAnalyticsPanel({
  data,
  onClose,
}: {
  data: OverviewData;
  onClose: () => void;
}) {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [chartMode, setChartMode] = useState<"daily" | "monthly">("daily");
  const [tier, setTier] = useState<"lite" | "pro">("lite");

  const paid = data.orders.filter((o) => o.status === "PAID");
  const filteredPaid = paid.filter((o) => {
    const d = o.createdAt.slice(0, 10);
    if (dateFrom && d < dateFrom) return false;
    if (dateTo && d > dateTo) return false;
    return true;
  });

  const uniqueBuyersSet = new Set(
    filteredPaid.map((o) => o.userId || o.user.email)
  );
  const filteredTotalRev = filteredPaid.reduce((s, o) => s + o.totalIdr, 0);
  const avgOrderVal =
    filteredPaid.length > 0
      ? Math.round(filteredTotalRev / filteredPaid.length)
      : 0;

  const bucketMap = new Map<
    string,
    { key: string; count: number; buyers: Set<string>; revenue: number }
  >();
  for (const o of filteredPaid) {
    const k =
      chartMode === "daily" ? o.createdAt.slice(0, 10) : o.createdAt.slice(0, 7);
    const prev = bucketMap.get(k) || {
      key: k,
      count: 0,
      buyers: new Set<string>(),
      revenue: 0,
    };
    prev.count += 1;
    prev.buyers.add(o.userId || o.user.email);
    prev.revenue += o.totalIdr;
    bucketMap.set(k, prev);
  }

  for (const p of data.promos) {
    const pk = (p.startsAt || p.createdAt || "").slice(
      0,
      chartMode === "daily" ? 10 : 7
    );
    if (!pk) continue;
    if (chartMode === "daily") {
      if (dateFrom && pk < dateFrom) continue;
      if (dateTo && pk > dateTo) continue;
    }
    if (!bucketMap.has(pk)) {
      bucketMap.set(pk, {
        key: pk,
        count: 0,
        buyers: new Set<string>(),
        revenue: 0,
      });
    }
  }
  for (const v of data.videos) {
    const vk = (v.createdAt || "").slice(0, chartMode === "daily" ? 10 : 7);
    if (!vk) continue;
    if (chartMode === "daily") {
      if (dateFrom && vk < dateFrom) continue;
      if (dateTo && vk > dateTo) continue;
    }
    if (!bucketMap.has(vk)) {
      bucketMap.set(vk, {
        key: vk,
        count: 0,
        buyers: new Set<string>(),
        revenue: 0,
      });
    }
  }

  const chartRows = Array.from(bucketMap.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-16);
  const maxBucketRev = Math.max(1, ...chartRows.map((r) => r.revenue));

  const getDeployedPromosAt = (bucketKey: string) =>
    data.promos.filter((p) => {
      const dk = (p.startsAt || p.createdAt || "").slice(
        0,
        chartMode === "daily" ? 10 : 7
      );
      return dk === bucketKey;
    });

  const getUploadedVideosAt = (bucketKey: string) =>
    data.videos.filter(
      (v) =>
        (v.createdAt || "").slice(0, chartMode === "daily" ? 10 : 7) ===
        bucketKey
    );

  const monthlyMap = new Map<
    string,
    { month: string; orders: number; buyers: Set<string>; revenue: number }
  >();
  for (const o of filteredPaid) {
    const m = o.createdAt.slice(0, 7);
    const prev = monthlyMap.get(m) || {
      month: m,
      orders: 0,
      buyers: new Set<string>(),
      revenue: 0,
    };
    prev.orders += 1;
    prev.buyers.add(o.userId || o.user.email);
    prev.revenue += o.totalIdr;
    monthlyMap.set(m, prev);
  }
  const monthlySummary = Array.from(monthlyMap.values()).sort((a, b) =>
    b.month.localeCompare(a.month)
  );

  const videoRankMap = new Map<
    string,
    {
      key: string;
      title: string;
      category: string;
      thumbnailUrl?: string;
      buyers: Set<string>;
      units: number;
      revenue: number;
    }
  >();
  for (const o of filteredPaid) {
    const buyerKey = o.userId || o.user.email;
    for (const item of o.items) {
      const vKey = item.video.id || item.video.title;
      const prev = videoRankMap.get(vKey) || {
        key: vKey,
        title: item.video.title,
        category: item.video.category || "Video",
        thumbnailUrl: item.video.thumbnailUrl,
        buyers: new Set<string>(),
        units: 0,
        revenue: 0,
      };
      prev.buyers.add(buyerKey);
      prev.units += 1;
      prev.revenue +=
        item.priceIdr ?? Math.round(o.totalIdr / Math.max(1, o.items.length));
      videoRankMap.set(vKey, prev);
    }
  }
  const topVideos = Array.from(videoRankMap.values()).sort(
    (a, b) => b.revenue - a.revenue
  );
  const maxVideoRev = Math.max(1, ...topVideos.map((v) => v.revenue));

  const talentMap = new Map<
    string,
    { talent: string; buyers: Set<string>; units: number; revenue: number }
  >();
  for (const o of filteredPaid) {
    const buyerKey = o.userId || o.user.email;
    for (const item of o.items) {
      const hay = `${item.video.title} ${item.video.subtitle || ""}`.toLowerCase();
      const matchedTalents = HAHAHA_TALENT_LIST.filter((t) =>
        hay.includes(t.toLowerCase())
      );
      const itemRev =
        item.priceIdr ?? Math.round(o.totalIdr / Math.max(1, o.items.length));
      for (const t of matchedTalents) {
        const prev = talentMap.get(t) || {
          talent: t,
          buyers: new Set<string>(),
          units: 0,
          revenue: 0,
        };
        prev.buyers.add(buyerKey);
        prev.units += 1;
        prev.revenue += itemRev;
        talentMap.set(t, prev);
      }
    }
  }
  const talentRanking = Array.from(talentMap.values()).sort(
    (a, b) => b.revenue - a.revenue
  );
  const maxTalentRev = Math.max(1, ...talentRanking.map((t) => t.revenue));

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-6xl overflow-y-auto border border-[#000000] bg-[#FFFFFF] shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 bg-[#111111] px-5 py-4 text-[#FDFDFD] border-b border-white/15">
          <div>
            <p className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF6228]">
              Live Analytics Window
            </p>
            <h2 className="font-heading text-base font-bold uppercase tracking-wider sm:text-lg">
              ANALYTIC CENTRE
            </h2>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            {tier === "lite" && (
              <>
                <div className="flex border border-white/20 bg-black p-0.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setChartMode("daily")}
                    className={`font-heading px-3 py-1 font-bold uppercase cursor-pointer ${
                      chartMode === "daily"
                        ? "bg-[#FDFDFD] text-[#060606]"
                        : "text-[#C4C4C4] hover:text-white"
                    }`}
                  >
                    Harian
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode("monthly")}
                    className={`font-heading px-3 py-1 font-bold uppercase cursor-pointer ${
                      chartMode === "monthly"
                        ? "bg-[#FDFDFD] text-[#060606]"
                        : "text-[#C4C4C4] hover:text-white"
                    }`}
                  >
                    Bulanan
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsvRows(
                      `hahaha-revenue-${chartMode}-${new Date().toISOString().slice(0, 10)}.csv`,
                      [
                        "Periode",
                        "Order Paid",
                        "Unique Buyers",
                        "Revenue (IDR)",
                        "Promo Baru Deploy",
                        "Video Baru Rilis",
                      ],
                      chartRows.map((r) => [
                        r.key,
                        String(r.count),
                        String(r.buyers.size),
                        String(r.revenue),
                        getDeployedPromosAt(r.key)
                          .map((p) => `${p.name} (${p.discountPercent}%)`)
                          .join(" | ") || "-",
                        getUploadedVideosAt(r.key)
                          .map((v) => v.title)
                          .join(" | ") || "-",
                      ])
                    )
                  }
                  className="font-heading inline-flex items-center gap-1.5 bg-[#FDFDFD] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#060606] hover:bg-[#E5E5E5] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </>
            )}

            <div className="inline-flex items-center rounded-full border-2 border-[#FF6228]/70 bg-[#080808] p-1 shadow-[0_0_20px_rgba(255,98,40,0.28)]">
              <button
                type="button"
                onClick={() => setTier("lite")}
                className={`font-heading rounded-full px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                  tier === "lite"
                    ? "border border-white/25 bg-[#1F1F1F] text-white shadow-sm"
                    : "text-white/55 hover:text-white"
                }`}
              >
                Lite
              </button>
              <button
                type="button"
                onClick={() => setTier("pro")}
                className={`font-heading inline-flex items-center gap-1 rounded-full px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                  tier === "pro"
                    ? "bg-gradient-to-r from-[#FF5500] via-[#FF6228] to-[#FF7F32] text-[#0A0A0A] shadow-[0_0_18px_rgba(255,98,40,0.75)]"
                    : "text-[#FF6228] hover:text-[#FF8A3D]"
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>Pro</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="border border-white/25 px-3 py-1.5 text-xs font-bold text-[#FDFDFD] hover:bg-white/10 cursor-pointer"
            >
              Tutup ✕
            </button>
          </div>
        </div>

        {tier === "pro" ? (
          <div className="flex min-h-[340px] flex-col items-center justify-center p-8 text-center">
            <span className="font-heading bg-[#FF6228]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF6228]">
              PRO MODE · WORKSPACE READY
            </span>
            <h3 className="font-heading mt-4 text-xl font-bold uppercase text-[#121212]">
              Analytic Centre Pro
            </h3>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#646463]">
              Slot khusus mode Pro disiapkan kosong dan siap dibangun untuk metrik lanjutan.
            </p>
            <button
              type="button"
              onClick={() => setTier("lite")}
              className="font-heading mt-5 border border-[#000000] bg-[#000000] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#292929] cursor-pointer"
            >
              Kembali ke Analisa Lite
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 border-b border-[#EEEEEE] bg-[#F5F5F5] px-5 py-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-heading text-[10px] font-bold uppercase text-[#646463]">
                  Dari:
                </span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-xs"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-heading text-[10px] font-bold uppercase text-[#646463]">
                  Sampai:
                </span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                }}
                className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-[#000000] cursor-pointer"
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const from = new Date(now.getTime() - 6 * 86_400_000);
                  setDateFrom(from.toISOString().slice(0, 10));
                  setDateTo(now.toISOString().slice(0, 10));
                }}
                className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-[#000000] cursor-pointer"
              >
                7 Hari
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const from = new Date(now.getTime() - 29 * 86_400_000);
                  setDateFrom(from.toISOString().slice(0, 10));
                  setDateTo(now.toISOString().slice(0, 10));
                }}
                className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-[#000000] cursor-pointer"
              >
                30 Hari
              </button>
            </div>

            <div className="space-y-6 p-5 sm:p-6">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="border border-[#EEEEEE] bg-[#FAFAFA] p-4">
                  <p className="font-heading text-[10px] font-bold uppercase text-[#757575]">
                    Total Revenue (Filtered)
                  </p>
                  <p className="font-heading mt-1 text-xl font-bold text-[#000000]">
                    {formatIdr(filteredTotalRev)}
                  </p>
                </div>
                <div className="border border-[#EEEEEE] bg-[#FAFAFA] p-4">
                  <p className="font-heading text-[10px] font-bold uppercase text-[#757575]">
                    Transaksi Sukses
                  </p>
                  <p className="font-heading mt-1 text-xl font-bold text-[#000000]">
                    {filteredPaid.length} order
                  </p>
                </div>
                <div className="border border-[#EEEEEE] bg-[#FAFAFA] p-4">
                  <p className="font-heading text-[10px] font-bold uppercase text-[#757575]">
                    Unique User Membeli
                  </p>
                  <p className="font-heading mt-1 text-xl font-bold text-[#000000]">
                    {uniqueBuyersSet.size} user
                  </p>
                </div>
                <div className="border border-[#EEEEEE] bg-[#FAFAFA] p-4">
                  <p className="font-heading text-[10px] font-bold uppercase text-[#757575]">
                    Rata-Rata Pembelian / Order
                  </p>
                  <p className="font-heading mt-1 text-xl font-bold text-[#FF6228]">
                    {formatIdr(avgOrderVal)}
                  </p>
                </div>
              </div>

              <div className="border border-[#EEEEEE] bg-[#FFFFFF] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Grafik Penjualan {chartMode === "daily" ? "Harian" : "Bulanan"} &amp; Event Deploy Promo / Katalog
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#646463]">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 bg-[#FF6228]" /> Revenue
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#111111]" /> Promo Baru Deploy
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Video Baru Rilis
                    </span>
                  </div>
                </div>

                {chartRows.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[#757575]">
                    Belum ada data penjualan atau event pada rentang tanggal ini.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <div className="min-w-[560px]">
                      <svg viewBox="0 0 760 220" className="h-52 w-full">
                        {[0.25, 0.5, 0.75, 1].map((g) => (
                          <line
                            key={g}
                            x1="40"
                            x2="740"
                            y1={170 - g * 135}
                            y2={170 - g * 135}
                            stroke="#EEEEEE"
                            strokeDasharray="3 3"
                          />
                        ))}
                        <line x1="40" x2="740" y1="170" y2="170" stroke="#CFCFCF" />
                        {chartRows.map((row, idx) => {
                          const slotW = 700 / chartRows.length;
                          const barW = Math.min(34, slotW * 0.56);
                          const x = 40 + idx * slotW + (slotW - barW) / 2;
                          const h =
                            row.revenue > 0
                              ? Math.max(8, (row.revenue / maxBucketRev) * 130)
                              : 2;
                          const y = 170 - h;
                          const deployedPromos = getDeployedPromosAt(row.key);
                          const uploadedVids = getUploadedVideosAt(row.key);

                          return (
                            <g key={row.key}>
                              <rect
                                x={x}
                                y={y}
                                width={barW}
                                height={h}
                                fill={row.revenue > 0 ? "#FF6228" : "#DDDDDD"}
                              />
                              {row.revenue > 0 && (
                                <text
                                  x={x + barW / 2}
                                  y={y - 6}
                                  textAnchor="middle"
                                  fontSize="9"
                                  fontWeight="700"
                                  fill="#121212"
                                >
                                  {Math.round(row.revenue / 1000)}rb
                                </text>
                              )}
                              {deployedPromos.length > 0 && (
                                <circle
                                  cx={x + barW / 2 - (uploadedVids.length > 0 ? 5 : 0)}
                                  cy={184}
                                  r="4"
                                  fill="#111111"
                                />
                              )}
                              {uploadedVids.length > 0 && (
                                <circle
                                  cx={x + barW / 2 + (deployedPromos.length > 0 ? 5 : 0)}
                                  cy={184}
                                  r="4"
                                  fill="#059669"
                                />
                              )}
                              <text
                                x={x + barW / 2}
                                y={204}
                                textAnchor="middle"
                                fontSize="9"
                                fill="#646463"
                              >
                                {chartMode === "daily" ? row.key.slice(5) : row.key}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  </div>
                )}

                {chartRows.length > 0 && (
                  <div className="mt-3 max-h-44 overflow-y-auto border-t border-[#EEEEEE] pt-3 space-y-1.5 text-xs">
                    {[...chartRows].reverse().map((row) => {
                      const deployedPromos = getDeployedPromosAt(row.key);
                      const uploadedVids = getUploadedVideosAt(row.key);
                      if (
                        row.revenue === 0 &&
                        deployedPromos.length === 0 &&
                        uploadedVids.length === 0
                      ) {
                        return null;
                      }
                      return (
                        <div
                          key={row.key}
                          className="flex flex-wrap items-center justify-between gap-2 bg-[#FAFAFA] px-3 py-2"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-[#121212]">
                              {row.key}
                            </span>
                            <span className="font-heading font-bold text-[#FF6228]">
                              {formatIdr(row.revenue)}
                            </span>
                            <span className="text-[11px] text-[#646463]">
                              ({row.count} order · {row.buyers.size} user)
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {deployedPromos.map((p) => (
                              <span
                                key={p.id}
                                className="font-heading bg-[#111111] px-2 py-0.5 text-[10px] font-bold uppercase text-[#FDFDFD]"
                              >
                                Promo: {p.name} ({p.discountPercent}%)
                              </span>
                            ))}
                            {uploadedVids.map((v) => (
                              <span
                                key={v.id}
                                className="font-heading bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-900"
                              >
                                Rilis: {v.title}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {monthlySummary.length > 0 && (
                <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
                  <div className="bg-[#F5F5F5] px-4 py-2.5 border-b border-[#EEEEEE]">
                    <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#121212]">
                      Ringkasan Penjualan Tiap Bulan
                    </h3>
                  </div>
                  <div className="grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
                    {monthlySummary.map((m) => (
                      <div key={m.month} className="border border-[#EEEEEE] p-3">
                        <p className="font-mono text-xs font-bold text-[#646463]">
                          {m.month}
                        </p>
                        <p className="font-heading mt-1 text-lg font-bold text-[#000000]">
                          {formatIdr(m.revenue)}
                        </p>
                        <p className="text-[11px] text-[#646463]">
                          {m.orders} order · {m.buyers.size} user
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
                  <div className="bg-[#1A1A1A] px-4 py-3 text-[#FDFDFD]">
                    <h3 className="font-heading text-xs font-bold uppercase tracking-wider">
                      Top Ranking Penjualan per Produk Video
                    </h3>
                  </div>
                  {topVideos.length === 0 ? (
                    <p className="p-6 text-center text-xs text-[#757575]">
                      Belum ada penjualan video.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#EEEEEE]">
                      {topVideos.map((v, idx) => (
                        <div key={v.key} className="p-3.5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="font-heading flex h-6 w-6 shrink-0 items-center justify-center bg-[#111111] text-[11px] font-bold text-[#FF6228]">
                                #{idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="font-heading truncate text-xs font-bold uppercase text-[#121212]">
                                  {v.title}
                                </p>
                                <p className="text-[10px] text-[#646463]">
                                  {v.category} · {v.buyers.size} user beli · {v.units}× terjual
                                </p>
                              </div>
                            </div>
                            <p className="font-heading shrink-0 text-sm font-bold text-[#000000]">
                              {formatIdr(v.revenue)}
                            </p>
                          </div>
                          <div className="mt-2 h-1.5 w-full bg-[#EEEEEE]">
                            <div
                              className="h-full bg-[#FF6228]"
                              style={{
                                width: `${Math.max(5, Math.round((v.revenue / maxVideoRev) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
                  <div className="bg-[#1A1A1A] px-4 py-3 text-[#FDFDFD]">
                    <h3 className="font-heading text-xs font-bold uppercase tracking-wider">
                      Total Revenue per Talent HAHAHA Corp
                    </h3>
                  </div>
                  {talentRanking.length === 0 ? (
                    <p className="p-6 text-center text-xs text-[#757575]">
                      Belum ada transaksi yang terhubung dengan talent.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#EEEEEE]">
                      {talentRanking.map((t, idx) => (
                        <div key={t.talent} className="p-3.5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <span className="font-heading flex h-6 w-6 shrink-0 items-center justify-center bg-[#F5F5F5] border border-[#DDDDDD] text-[11px] font-bold text-[#121212]">
                                #{idx + 1}
                              </span>
                              <div>
                                <p className="font-heading text-xs font-bold uppercase text-[#121212]">
                                  {t.talent}
                                </p>
                                <p className="text-[10px] text-[#646463]">
                                  {t.buyers.size} user beli · {t.units} show terjual
                                </p>
                              </div>
                            </div>
                            <p className="font-heading shrink-0 text-sm font-bold text-[#000000]">
                              {formatIdr(t.revenue)}
                            </p>
                          </div>
                          <div className="mt-2 h-1.5 w-full bg-[#EEEEEE]">
                            <div
                              className="h-full bg-[#111111]"
                              style={{
                                width: `${Math.max(5, Math.round((t.revenue / maxTalentRev) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
