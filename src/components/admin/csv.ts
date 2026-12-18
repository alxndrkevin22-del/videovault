import type { AdminMemberAnalytics } from "./types";

export const MEMBER_EXPORT_FIELDS: Array<{
  key: keyof AdminMemberAnalytics | "createdAt";
  label: string;
  getVal: (m: AdminMemberAnalytics) => string;
}> = [
  { key: "fullName", label: "Nama Lengkap", getVal: (m) => m.fullName },
  { key: "email", label: "Email", getVal: (m) => m.email },
  { key: "phone", label: "No. HP", getVal: (m) => m.phone },
  { key: "accountAgeDays", label: "Umur Akun (Hari)", getVal: (m) => String(m.accountAgeDays) },
  { key: "createdAt", label: "Tanggal Daftar", getVal: (m) => m.createdAt.slice(0, 10) },
  { key: "paidOrdersCount", label: "Jumlah Order", getVal: (m) => String(m.paidOrdersCount) },
  { key: "ownedVideosCount", label: "Jumlah Video Dibeli", getVal: (m) => String(m.ownedVideosCount) },
  { key: "categories", label: "Kategori Produk", getVal: (m) => m.categories.join(" | ") || "-" },
  { key: "totalSpentIdr", label: "Total Pembelian (IDR)", getVal: (m) => String(m.totalSpentIdr) },
];

export function downloadCsvRows(
  filename: string,
  headers: string[],
  rows: string[][]
) {
  const csv = [headers, ...rows]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
