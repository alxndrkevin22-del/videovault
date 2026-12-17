"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Ban,
  Loader2,
  Mail,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { formatIdr } from "@/lib/format";

export interface ManagedMemberInfo {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  isRevoked?: boolean;
  paidOrdersCount: number;
  ownedVideosCount: number;
  totalSpentIdr: number;
}

const ACTION_REASONS = [
  "Pelanggaran Anti-Piracy / Rekaman Ilegal",
  "Permintaan Penghapusan Akun oleh Pengguna",
  "Akun Spam / Testing / Duplikat",
  "Transaksi Fraud / Chargeback",
  "Pelanggaran Syarat & Ketentuan",
  "Lainnya",
] as const;

export function AdminMemberActionModal({
  member,
  onClose,
  onCompleted,
}: {
  member: ManagedMemberInfo;
  onClose: () => void;
  onCompleted: (summary: string) => void;
}) {
  const isPaidMember =
    member.paidOrdersCount > 0 || member.ownedVideosCount > 0;
  const [mode, setMode] = useState<"revoke" | "delete">("revoke");
  const [reason, setReason] = useState<string>(ACTION_REASONS[0]);
  const [customReason, setCustomReason] = useState("");
  const [detail, setDetail] = useState("");
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [forcePaidDelete, setForcePaidDelete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveReason =
    reason === "Lainnya" ? customReason.trim() : reason;

  const handleRevokeOrRestore = async (action: "revoke" | "restore") => {
    setError(null);
    if (action === "revoke" && effectiveReason.length < 3) {
      setError("Pilih atau isi alasan revoke minimal 3 karakter.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason:
            action === "restore"
              ? effectiveReason || "Akses akun dipulihkan oleh admin"
              : effectiveReason,
          detail: detail.trim() || undefined,
          notifyEmail,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memproses akun.");
        setSubmitting(false);
        return;
      }
      const mailNote = notifyEmail
        ? json.emailDelivered
          ? " Email notifikasi terkirim."
          : " (Email sandbox tidak terkirim ke alamat eksternal)."
        : "";
      onCompleted(
        action === "revoke"
          ? `Akun ${member.email} berhasil di-revoke.${mailNote}`
          : `Akun ${member.email} berhasil diaktifkan kembali.${mailNote}`
      );
    } catch {
      setError("Terjadi kesalahan jaringan.");
      setSubmitting(false);
    }
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (effectiveReason.length < 3) {
      setError("Pilih atau isi alasan penghapusan minimal 3 karakter.");
      return;
    }
    if (confirmEmail.trim().toLowerCase() !== member.email.toLowerCase()) {
      setError("Email konfirmasi harus sama persis dengan email akun ini.");
      return;
    }
    if (isPaidMember && !forcePaidDelete) {
      setError(
        "Centang konfirmasi penghapusan akun berbayar terlebih dahulu."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/members/${member.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: effectiveReason,
          detail: detail.trim() || undefined,
          confirmEmail: confirmEmail.trim(),
          forcePaidDelete,
          notifyEmail,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menghapus akun.");
        setSubmitting(false);
        return;
      }
      const mailNote = notifyEmail
        ? json.emailDelivered
          ? " Email konfirmasi penghapusan terkirim ke user."
          : " (Email sandbox tidak terkirim ke alamat eksternal)."
        : "";
      onCompleted(
        `Akun ${member.email} telah dihapus permanen.${mailNote}`
      );
    } catch {
      setError("Terjadi kesalahan jaringan.");
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-[#222222] bg-[#FFFFFF] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#000000] px-5 py-4 text-[#FDFDFD]">
          <div>
            <p className="font-heading text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF6228]">
              KELOLA AKUN MEMBER
            </p>
            <h2 className="font-heading mt-0.5 text-base font-bold text-white">
              {member.fullName}
            </h2>
            <p className="font-mono text-[11px] text-white/60">
              {member.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="text-white/60 transition hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Paid Customer Safeguard Banner */}
          {isPaidMember && (
            <div className="border border-amber-400 bg-amber-50 p-3.5 text-xs text-amber-950">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p className="font-heading font-bold uppercase tracking-wider text-amber-900">
                    Member Berbayar ({member.paidOrdersCount} Order ·{" "}
                    {member.ownedVideosCount} Video ·{" "}
                    {formatIdr(member.totalSpentIdr)})
                  </p>
                  <p className="mt-1 leading-relaxed">
                    Disarankan gunakan <strong>Revoke Akses</strong> daripada
                    Hapus Permanen agar riwayat transaksi &amp; keuangan tidak
                    hilang.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border border-[#DDDDDD] bg-[#F5F5F5] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("revoke");
                setError(null);
              }}
              className={`font-heading inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                mode === "revoke"
                  ? "bg-[#000000] text-white"
                  : "text-[#646463] hover:text-[#121212]"
              }`}
            >
              {member.isRevoked ? (
                <RotateCcw className="h-3.5 w-3.5" />
              ) : (
                <Ban className="h-3.5 w-3.5" />
              )}
              <span>{member.isRevoked ? "Restore / Revoke" : "Revoke Akses"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("delete");
                setError(null);
              }}
              className={`font-heading inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                mode === "delete"
                  ? "bg-red-600 text-white"
                  : "text-[#646463] hover:text-red-700"
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus Permanen</span>
            </button>
          </div>

          {/* Reason Selector (shared for Revoke & Delete) */}
          <div>
            <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#525252]">
              Alasan {mode === "delete" ? "Penghapusan" : member.isRevoked ? "Tindakan" : "Revoke"}
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1.5 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
            >
              {ACTION_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            {reason === "Lainnya" && (
              <input
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Tulis alasan spesifik..."
                maxLength={160}
                className="mt-2 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
              />
            )}
          </div>

          {/* Optional Admin Note */}
          <div>
            <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#525252]">
              Catatan Tambahan ke Member (Opsional)
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="Penjelasan tambahan yang akan dicantumkan di email..."
              className="mt-1.5 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
            />
          </div>

          {/* Email Notification Toggle */}
          <label className="flex items-start gap-2.5 border border-[#EEEEEE] bg-[#FAFAFA] px-3.5 py-2.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={notifyEmail}
              onChange={(e) => setNotifyEmail(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 accent-[#FF6228]"
            />
            <span className="text-[#4A4A4A]">
              <strong className="inline-flex items-center gap-1 text-[#121212]">
                <Mail className="h-3 w-3 text-[#FF6228]" /> Kirim email konfirmasi
                &amp; alasan ke{" "}
                <span className="font-mono">{member.email}</span>
              </strong>
            </span>
          </label>

          {error && (
            <div className="border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {mode === "revoke" ? (
            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              {member.isRevoked ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleRevokeOrRestore("restore")}
                  className="font-heading inline-flex w-full items-center justify-center gap-2 bg-emerald-600 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RotateCcw className="h-4 w-4" />
                  )}
                  <span>Aktifkan Kembali Akun</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleRevokeOrRestore("revoke")}
                  className="font-heading inline-flex w-full items-center justify-center gap-2 bg-[#FF6228] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#e5521c] disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Ban className="h-4 w-4" />
                  )}
                  <span>Revoke Akses Akun (Nonaktifkan)</span>
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleDelete} className="space-y-3 border-t border-[#EEEEEE] pt-3">
              {isPaidMember && (
                <label className="flex items-start gap-2.5 border border-red-300 bg-red-50 px-3 py-2.5 text-xs text-red-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forcePaidDelete}
                    onChange={(e) => setForcePaidDelete(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 accent-red-600"
                  />
                  <span>
                    Saya paham akun ini memiliki{" "}
                    <strong>{member.paidOrdersCount} order berbayar</strong> dan
                    tetap ingin menghapusnya permanen beserta seluruh riwayatnya.
                  </span>
                </label>
              )}

              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-red-800">
                  Ketik Email Akun untuk Konfirmasi Hapus
                </label>
                <input
                  type="email"
                  required
                  value={confirmEmail}
                  onChange={(e) => setConfirmEmail(e.target.value)}
                  placeholder={member.email}
                  className="mt-1.5 w-full border border-red-300 bg-white px-3 py-2 font-mono text-xs text-[#121212] focus:border-red-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={
                  submitting ||
                  confirmEmail.trim().toLowerCase() !==
                    member.email.toLowerCase() ||
                  (isPaidMember && !forcePaidDelete)
                }
                className="font-heading inline-flex w-full items-center justify-center gap-2 bg-red-600 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                <span>Hapus Akun Permanen &amp; Kirim Email</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
