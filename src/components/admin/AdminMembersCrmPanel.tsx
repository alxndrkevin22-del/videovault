"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { formatIdr } from "@/lib/format";
import { downloadCsvRows, MEMBER_EXPORT_FIELDS } from "./csv";
import type { AdminMemberAnalytics, OverviewData } from "./types";

const ALL_EXPORT_COLS: Record<string, boolean> = {
  fullName: true,
  email: true,
  phone: true,
  accountAgeDays: true,
  createdAt: true,
  paidOrdersCount: true,
  ownedVideosCount: true,
  categories: true,
  totalSpentIdr: true,
};

export function AdminMembersCrmPanel({
  data,
  canExport,
  canEditCatalog,
  onManageMember,
  onClose,
}: {
  data: OverviewData;
  canExport: boolean;
  canEditCatalog: boolean;
  onManageMember: (member: AdminMemberAnalytics) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [minSpent, setMinSpent] = useState("");
  const [minOrders, setMinOrders] = useState("");
  const [ageFilter, setAgeFilter] = useState<"all" | "7d" | "30d" | "30d_plus">("all");
  const [sort, setSort] = useState<"spent" | "orders" | "age" | "newest">("spent");
  const [showCustomCols, setShowCustomCols] = useState(false);
  const [exportCols, setExportCols] = useState<Record<string, boolean>>(ALL_EXPORT_COLS);
  const [singleVarExport, setSingleVarExport] = useState("phone");

  const q = search.trim().toLowerCase();
  const availableCategories = Array.from(
    new Set([
      ...data.videos.map((v) => v.category),
      ...(data.members || []).flatMap((m) => m.categories),
    ])
  );

  const filteredMembers = (data.members || [])
    .filter((m) => {
      if (
        q &&
        !m.fullName.toLowerCase().includes(q) &&
        !m.email.toLowerCase().includes(q) &&
        !m.phone.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (
        categoryFilter &&
        !m.categories.some((c) => c.toLowerCase() === categoryFilter.toLowerCase())
      ) {
        return false;
      }
      if (minSpent !== "" && m.totalSpentIdr < Number(minSpent)) return false;
      if (minOrders === "0" && m.paidOrdersCount !== 0) return false;
      if (
        minOrders !== "" &&
        minOrders !== "0" &&
        m.paidOrdersCount < Number(minOrders)
      ) {
        return false;
      }
      if (ageFilter === "7d" && m.accountAgeDays > 7) return false;
      if (ageFilter === "30d" && m.accountAgeDays > 30) return false;
      if (ageFilter === "30d_plus" && m.accountAgeDays <= 30) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === "spent") return b.totalSpentIdr - a.totalSpentIdr;
      if (sort === "orders") return b.paidOrdersCount - a.paidOrdersCount;
      if (sort === "age") return b.accountAgeDays - a.accountAgeDays;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const selectedColCount = Object.values(exportCols).filter(Boolean).length;

  const exportMembersCsv = (
    membersList: AdminMemberAnalytics[],
    onlyKey?: string
  ) => {
    const activeFields = onlyKey
      ? MEMBER_EXPORT_FIELDS.filter((f) => f.key === onlyKey)
      : MEMBER_EXPORT_FIELDS.filter((f) => exportCols[f.key]);
    if (activeFields.length === 0) return;

    const headers = activeFields.map((f) => f.label);
    const rows = membersList.map((m) => activeFields.map((f) => f.getVal(m)));
    const suffix = onlyKey ? `-${onlyKey}` : "";
    downloadCsvRows(
      `hahaha-members${suffix}-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
  };

  return (
    <div className="mt-5 border border-[#000000] bg-[#FFFFFF] shadow-[0_10px_28px_rgba(0,0,0,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD]">
        <div>
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
            CRM Audience Segmentation &amp; WA Blast ({filteredMembers.length} Member)
          </h2>
          <p className="text-[11px] text-[#C4C4C4]">
            Filter audiens berdasarkan kategori pembelian, total belanja, frekuensi order &amp; umur akun untuk WA Blast / Gala Premiere.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-[#C4C4C4] hover:text-white cursor-pointer"
        >
          Tutup ✕
        </button>
      </div>

      <div className="space-y-4 border-b border-[#EEEEEE] bg-[#F5F5F5] p-4">
        <div>
          <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#646463]">
            Quick Segmen Campaign
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("");
                setMinSpent("");
                setMinOrders("");
                setAgeFilter("all");
                setSort("spent");
              }}
              className={`font-heading border px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                !categoryFilter && !minSpent && !minOrders && ageFilter === "all"
                  ? "border-[#000000] bg-[#000000] text-white"
                  : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
              }`}
            >
              Semua Member
            </button>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("Open Mic");
                setMinSpent("");
                setMinOrders("1");
                setAgeFilter("all");
                setSort("orders");
              }}
              className={`font-heading border px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                categoryFilter === "Open Mic" && minOrders === "1"
                  ? "border-[#000000] bg-[#FF6228] text-white"
                  : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
              }`}
            >
              🔥 Fans Open Mic
            </button>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("");
                setMinSpent("300000");
                setMinOrders("1");
                setAgeFilter("all");
                setSort("spent");
              }}
              className={`font-heading border px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                minSpent === "300000"
                  ? "border-[#000000] bg-[#FF6228] text-white"
                  : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
              }`}
            >
              👑 High Spender
            </button>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("");
                setMinSpent("");
                setMinOrders("2");
                setAgeFilter("all");
                setSort("orders");
              }}
              className={`font-heading border px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                minOrders === "2" && !categoryFilter
                  ? "border-[#000000] bg-[#FF6228] text-white"
                  : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
              }`}
            >
              🎟️ Repeat Buyer (≥ 2 Order)
            </button>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("");
                setMinSpent("");
                setMinOrders("0");
                setAgeFilter("all");
                setSort("newest");
              }}
              className={`font-heading border px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                minOrders === "0"
                  ? "border-[#000000] bg-[#FF6228] text-white"
                  : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
              }`}
            >
              🆕 Belum Pernah Beli (Retarget)
            </button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama / email / HP..."
            className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
          >
            <option value="">Kategori: Semua</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                Beli: {cat}
              </option>
            ))}
          </select>
          <select
            value={minSpent}
            onChange={(e) => setMinSpent(e.target.value)}
            className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
          >
            <option value="">Min. Belanja: Semua</option>
            <option value="150000">≥ Rp 150.000</option>
            <option value="300000">≥ Rp 300.000 (VIP)</option>
            <option value="500000">≥ Rp 500.000</option>
            <option value="1000000">≥ Rp 1.000.000</option>
          </select>
          <select
            value={minOrders}
            onChange={(e) => setMinOrders(e.target.value)}
            className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
          >
            <option value="">Frekuensi: Semua</option>
            <option value="0">Belum Pernah Beli (0)</option>
            <option value="1">Pernah Beli (≥ 1 order)</option>
            <option value="2">Repeat Buyer (≥ 2 order)</option>
            <option value="3">Loyal (≥ 3 order)</option>
          </select>
          <select
            value={ageFilter}
            onChange={(e) =>
              setAgeFilter(e.target.value as "all" | "7d" | "30d" | "30d_plus")
            }
            className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
          >
            <option value="all">Umur Akun: Semua</option>
            <option value="7d">Baru ≤ 7 Hari</option>
            <option value="30d">≤ 30 Hari</option>
            <option value="30d_plus">&gt; 30 Hari (Lama)</option>
          </select>
          <select
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as "spent" | "orders" | "age" | "newest")
            }
            className="border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
          >
            <option value="spent">Sort: Belanja Tertinggi</option>
            <option value="orders">Sort: Order Terbanyak</option>
            <option value="age">Sort: Akun Terlama</option>
            <option value="newest">Sort: Terbaru Daftar</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#4A4A4A]">
            Menampilkan <strong>{filteredMembers.length}</strong> member sesuai segmen
          </p>

          {canExport && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadCsvRows(
                    `hahaha-wa-blast-${new Date().toISOString().slice(0, 10)}.csv`,
                    ["Nama Lengkap", "No. HP"],
                    filteredMembers.map((m) => [m.fullName, m.phone])
                  )
                }
                className="font-heading inline-flex items-center gap-1.5 bg-emerald-700 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-emerald-800 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export WA Blast (Nama + HP)</span>
              </button>

              <button
                type="button"
                disabled={selectedColCount === 0}
                onClick={() => exportMembersCsv(filteredMembers)}
                className="font-heading inline-flex items-center gap-1.5 bg-[#000000] px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[#FDFDFD] hover:bg-[#292929] disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Full CSV ({selectedColCount} Kolom)</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCustomCols((v) => !v)}
                className="font-heading border border-[#CFCFCF] bg-white px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#121212] hover:border-[#000000] cursor-pointer"
              >
                {showCustomCols ? "Tutup Kolom ▴" : "Custom Kolom ▾"}
              </button>
            </div>
          )}
        </div>

        {showCustomCols && (
          <div className="space-y-2.5 border-t border-[#DDDDDD] pt-3">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="font-heading mr-1 font-bold uppercase text-[#646463]">
                Pilih Variabel CSV:
              </span>
              {MEMBER_EXPORT_FIELDS.map((f) => {
                const active = Boolean(exportCols[f.key]);
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() =>
                      setExportCols((prev) => ({
                        ...prev,
                        [f.key]: !prev[f.key],
                      }))
                    }
                    className={`font-heading border px-2 py-1 font-bold uppercase transition cursor-pointer ${
                      active
                        ? "border-[#000000] bg-[#000000] text-[#FDFDFD]"
                        : "border-[#CFCFCF] bg-white text-[#646463]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setExportCols(ALL_EXPORT_COLS)}
                className="ml-1 text-[10px] font-semibold text-[#FF6228] hover:underline cursor-pointer"
              >
                Pilih Semua
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-heading text-[10px] font-bold uppercase text-[#646463]">
                Export 1 Variabel Saja:
              </span>
              <select
                value={singleVarExport}
                onChange={(e) => setSingleVarExport(e.target.value)}
                className="border border-[#CFCFCF] bg-white px-2.5 py-1 text-[11px]"
              >
                {MEMBER_EXPORT_FIELDS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => exportMembersCsv(filteredMembers, singleVarExport)}
                className="font-heading border border-[#000000] bg-white px-3 py-1 text-[10px] font-bold uppercase text-[#121212] hover:bg-[#000000] hover:text-white cursor-pointer"
              >
                Download
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#EEEEEE] bg-[#FAFAFA] font-heading uppercase tracking-wider text-[#646463]">
            <tr>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">No. HP</th>
              <th className="px-4 py-3">Umur Akun</th>
              <th className="px-4 py-3">Pembelian</th>
              <th className="px-4 py-3">Kategori Produk</th>
              <th className="px-4 py-3 text-right">Total Belanja</th>
              {canEditCatalog && <th className="px-4 py-3 text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEEEEE]">
            {filteredMembers.length === 0 ? (
              <tr>
                <td
                  colSpan={canEditCatalog ? 7 : 6}
                  className="px-4 py-8 text-center text-xs text-[#757575]"
                >
                  Tidak ada member yang cocok dengan filter segmen ini.
                </td>
              </tr>
            ) : (
              filteredMembers.map((m) => (
                <tr
                  key={m.id}
                  className={
                    m.isRevoked
                      ? "bg-red-50/40 hover:bg-red-50/70"
                      : "hover:bg-[#FAFAFA]"
                  }
                >
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-heading font-bold text-[#121212]">
                        {m.fullName}
                      </p>
                      {m.isRevoked && (
                        <span className="font-heading bg-red-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                          REVOKED
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-[#757575]">
                      {m.email}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-[#121212]">
                    {m.phone}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#121212]">
                      {m.accountAgeDays} hari
                    </p>
                    <p className="text-[10px] text-[#757575]">
                      Sejak {m.createdAt.slice(0, 10)}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-[#4A4A4A]">
                    <strong>{m.paidOrdersCount}</strong> order ·{" "}
                    <span>{m.ownedVideosCount} video</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {m.categories.length > 0 ? (
                        m.categories.map((cat) => (
                          <span
                            key={cat}
                            className="font-heading bg-[#F5F5F5] border border-[#DDDDDD] px-2 py-0.5 text-[10px] font-bold uppercase text-[#121212]"
                          >
                            {cat}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-[#9A9A9A]">
                          Belum ada transaksi
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-heading font-bold text-[#000000]">
                    {formatIdr(m.totalSpentIdr)}
                  </td>
                  {canEditCatalog && (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onManageMember(m)}
                        className={`font-heading border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                          m.isRevoked
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white"
                            : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000] hover:bg-[#000000] hover:text-white"
                        }`}
                      >
                        {m.isRevoked ? "Restore / Kelola" : "Kelola"}
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
