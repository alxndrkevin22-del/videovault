"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Infinity as InfinityIcon,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { formatIdr } from "@/lib/format";
import type { OverviewData } from "@/components/admin/types";
import {
  TIMEFRAME_OPTIONS,
  filterOrdersByTimeframe,
  type TimeframeKey,
} from "@/components/admin/timeframes";

export function AdminOverviewTab({
  data,
  refreshStatus,
  onManualRefresh,
}: {
  data: OverviewData;
  refreshStatus: "idle" | "loading" | "done";
  onManualRefresh: () => void;
}) {
  const [salesRange, setSalesRange] = useState<TimeframeKey>("ALL");
  const [minOrders, setMinOrders] = useState(true);
  const [minLogs, setMinLogs] = useState(true);

  const filteredSalesOrders = filterOrdersByTimeframe(data.orders, salesRange);

  const exportSalesCsv = () => {
    const rows = [
      [
        "Order Code",
        "Date",
        "Buyer Name",
        "Buyer Email",
        "Items",
        "Provider",
        "Total IDR",
        "Status",
      ],
      ...filteredSalesOrders.map((o) => [
        o.orderCode,
        new Date(o.createdAt).toISOString(),
        o.user.fullName,
        o.user.email,
        o.items.map((i) => i.video.title).join(" | "),
        o.paymentProvider,
        String(o.totalIdr),
        o.status,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const rangeTag = salesRange === "ALL" ? "all" : salesRange.toLowerCase();
    a.download = `hahaha-digital-sales-${rangeTag}-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  return (
    <div className="mt-6 space-y-8">
      <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinOrders((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinOrders((p) => !p);
            }
          }}
          className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
            Update Penjualan Terbaru ({filteredSalesOrders.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center divide-x divide-white/10 border border-white/25 bg-[#0A0A0A]"
            >
              {TIMEFRAME_OPTIONS.map((r) => {
                const active = salesRange === r.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    title={r.label}
                    onClick={() =>
                      setSalesRange((prev) =>
                        prev === r.key && r.key !== "ALL" ? "ALL" : r.key
                      )
                    }
                    className={`font-heading inline-flex h-8 min-w-[30px] items-center justify-center px-2.5 text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
                      active
                        ? "bg-[#FF6228] text-[#0A0A0A]"
                        : "text-[#E5E5E5] hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {r.key === "ALL" ? (
                      <InfinityIcon className="h-4 w-4" />
                    ) : (
                      r.code
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              disabled={refreshStatus === "loading"}
              onClick={(e) => {
                e.stopPropagation();
                onManualRefresh();
              }}
              title={
                refreshStatus === "loading"
                  ? "Mengambil data penjualan..."
                  : refreshStatus === "done"
                  ? "Data penjualan diperbarui!"
                  : "Refresh / Sync Penjualan"
              }
              aria-label="Refresh Penjualan Terbaru"
              className={`inline-flex h-8 w-8 items-center justify-center border transition-all duration-200 cursor-pointer active:scale-90 disabled:opacity-70 ${
                refreshStatus === "done"
                  ? "border-emerald-500 bg-emerald-600 text-white scale-105"
                  : refreshStatus === "loading"
                  ? "border-[#FF6228] bg-[#FF6228]/20 text-[#FF6228]"
                  : "border-white/25 bg-[#2A2A2A] text-[#FDFDFD] hover:border-[#FF6228] hover:text-[#FF6228]"
              }`}
            >
              {refreshStatus === "done" ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    refreshStatus === "loading" ? "animate-spin" : ""
                  }`}
                />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                exportSalesCsv();
              }}
              className="font-heading inline-flex items-center gap-1.5 bg-[#FDFDFD] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#060606] hover:bg-[#E5E5E5] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minOrders ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </span>
          </div>
        </div>

        {!minOrders && (
          <>
            {filteredSalesOrders.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#757575]">
                {salesRange === "ALL"
                  ? "Belum ada transaksi tercatat. Coba checkout dengan akun member untuk melihat live update di sini."
                  : `Tidak ada transaksi pada rentang ${salesRange}.`}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#EEEEEE] bg-[#F5F5F5] font-heading uppercase tracking-wider text-[#646463]">
                    <tr>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Pembeli</th>
                      <th className="px-4 py-3">Produk</th>
                      <th className="px-4 py-3">Gateway</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEEEEE]">
                    {filteredSalesOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#FAFAFA]">
                        <td className="px-4 py-3 font-mono font-semibold text-[#121212]">
                          {order.orderCode}
                          <div className="text-[10px] font-normal text-[#757575]">
                            {new Date(order.createdAt).toLocaleString("en-GB")}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#121212]">
                            {order.user.fullName}
                          </div>
                          <div className="text-[11px] text-[#757575]">
                            {order.user.email}
                          </div>
                        </td>
                        <td className="px-4 py-3 max-w-xs truncate text-[#4A4A4A]">
                          {order.items.map((i) => i.video.title).join(", ")}
                        </td>
                        <td className="px-4 py-3 font-heading uppercase text-[#646463]">
                          {order.paymentProvider}
                        </td>
                        <td className="px-4 py-3 font-heading font-bold text-[#000000]">
                          {formatIdr(order.totalIdr)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-heading inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                              order.status === "PAID"
                                ? "bg-emerald-100 text-emerald-800"
                                : order.status === "FAILED"
                                ? "bg-red-100 text-red-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinLogs((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinLogs((p) => !p);
            }
          }}
          className="flex items-center justify-between gap-2 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#FF6228]" />
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
              Log Forensik Watermark (Stream &amp; Download)
            </h2>
          </div>
          <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
            {minLogs ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </span>
        </div>

        {!minLogs && (
          <>
            {data.playbackLogs.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#757575]">
                Belum ada aktivitas pemutaran atau download ber-watermark.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#EEEEEE] bg-[#F5F5F5] font-heading uppercase tracking-wider text-[#646463]">
                    <tr>
                      <th className="px-4 py-2.5">Kode Watermark</th>
                      <th className="px-4 py-2.5">Member</th>
                      <th className="px-4 py-2.5">Video</th>
                      <th className="px-4 py-2.5">IP</th>
                      <th className="px-4 py-2.5">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEEEEE]">
                    {data.playbackLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-2.5 font-mono font-bold text-[#121212]">
                          <span
                            className={
                              log.watermarkCode.startsWith("DL-")
                                ? "text-[#FF6228]"
                                : "text-[#121212]"
                            }
                          >
                            {log.watermarkCode}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-[#4A4A4A]">
                          {log.user.email}
                        </td>
                        <td className="px-4 py-2.5 text-[#121212]">
                          {log.video.title}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#757575]">
                          {log.ipAddress || "-"}
                        </td>
                        <td className="px-4 py-2.5 text-[#757575]">
                          {new Date(log.createdAt).toLocaleString("en-GB")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
