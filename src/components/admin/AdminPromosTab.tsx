"use client";

import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Dices,
  Hash,
  Pencil,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from "lucide-react";
import { AdminSiteSettingsPanel } from "@/components/AdminSiteSettingsPanel";
import type { AdminPromo, AdminVideo } from "@/components/admin/types";

export function AdminPromosTab({
  promos,
  videos,
  canEditPromoSettings,
  onReload,
  onSuccess,
}: {
  promos: AdminPromo[];
  videos: AdminVideo[];
  canEditPromoSettings: boolean;
  onReload: () => Promise<void>;
  onSuccess: (msg: string | null) => void;
}) {
  const [minForm, setMinForm] = useState(true);
  const [minList, setMinList] = useState(true);
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [promoFilter, setPromoFilter] = useState<"all" | "active" | "archived">(
    "all"
  );
  const [promoIsActive, setPromoIsActive] = useState(true);
  const [promoStackable, setPromoStackable] = useState(false);
  const [promoName, setPromoName] = useState("");
  const [promoType, setPromoType] = useState<AdminPromo["type"]>(
    "REFERRAL_CODE"
  );
  const [promoDiscount, setPromoDiscount] = useState("15");
  const [promoCode, setPromoCode] = useState("");
  const [promoStartsAt, setPromoStartsAt] = useState("");
  const [promoEndsAt, setPromoEndsAt] = useState("");
  const [promoNth, setPromoNth] = useState("1");
  const [promoMinItems, setPromoMinItems] = useState("2");
  const [promoLuckyPer100, setPromoLuckyPer100] = useState("5");
  const [promoVideoId, setPromoVideoId] = useState("");
  const [promoMaxUses, setPromoMaxUses] = useState("");
  const [promoSubmitting, setPromoSubmitting] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  const resetPromoForm = () => {
    setEditingPromoId(null);
    setPromoName("");
    setPromoType("REFERRAL_CODE");
    setPromoDiscount("15");
    setPromoCode("");
    setPromoStartsAt("");
    setPromoEndsAt("");
    setPromoNth("1");
    setPromoMinItems("2");
    setPromoLuckyPer100("5");
    setPromoVideoId("");
    setPromoMaxUses("");
    setPromoIsActive(true);
    setPromoStackable(false);
    setPromoError(null);
  };

  const startEditPromo = (promo: AdminPromo) => {
    setEditingPromoId(promo.id);
    setPromoName(promo.name);
    setPromoType(promo.type);
    setPromoDiscount(String(promo.discountPercent));
    setPromoCode(promo.code || "");
    setPromoStartsAt(promo.startsAt ? promo.startsAt.slice(0, 10) : "");
    setPromoEndsAt(promo.endsAt ? promo.endsAt.slice(0, 10) : "");
    setPromoNth(promo.nthPurchase ? String(promo.nthPurchase) : "1");
    setPromoMinItems(promo.minItems ? String(promo.minItems) : "2");
    setPromoLuckyPer100(promo.luckyPer100 ? String(promo.luckyPer100) : "5");
    setPromoVideoId(promo.videoId || "");
    setPromoMaxUses(promo.maxUses ? String(promo.maxUses) : "");
    setPromoIsActive(promo.isActive);
    setPromoStackable(Boolean(promo.isStackable));
    setPromoError(null);
    onSuccess(null);
    setMinForm(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError(null);
    onSuccess(null);
    setPromoSubmitting(true);
    try {
      const isEditing = Boolean(editingPromoId);
      const endpoint = isEditing
        ? `/api/admin/promos/${editingPromoId}`
        : "/api/admin/promos";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: promoName,
          type: promoType,
          discountPercent: Number(promoDiscount),
          code: promoType === "REFERRAL_CODE" ? promoCode : null,
          startsAt: promoType === "DATE_BASED" ? promoStartsAt || null : null,
          endsAt: promoType === "DATE_BASED" ? promoEndsAt || null : null,
          nthPurchase: promoType === "PURCHASE_NTH" ? Number(promoNth) : null,
          minItems: promoType === "BUNDLE" ? Number(promoMinItems) : null,
          luckyPer100:
            promoType === "RANDOM_USER" ? Number(promoLuckyPer100) : null,
          videoId: promoVideoId || null,
          maxUses: promoMaxUses ? Number(promoMaxUses) : null,
          isStackable: promoStackable,
          isActive: promoIsActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPromoError(json.error || "Gagal menyimpan promo.");
        setPromoSubmitting(false);
        return;
      }
      onSuccess(
        isEditing
          ? `Promo "${json.promo.name}" (${json.promo.discountPercent}% OFF) berhasil diperbarui!`
          : json.promo.type === "RANDOM_USER"
          ? `Lucky Drop "${json.promo.name}" aktif (${json.promo.luckyPer100} dari setiap 100 user baru)!`
          : `Promo "${json.promo.name}" (${json.promo.discountPercent}% OFF) berhasil dibuat!`
      );
      resetPromoForm();
      await onReload();
    } catch {
      setPromoError("Terjadi kesalahan jaringan.");
    } finally {
      setPromoSubmitting(false);
    }
  };

  const togglePromoActive = async (promo: AdminPromo) => {
    await fetch(`/api/admin/promos/${promo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !promo.isActive }),
    });
    onSuccess(
      promo.isActive
        ? `Promo "${promo.name}" di-archive (pause).`
        : `Promo "${promo.name}" diaktifkan kembali.`
    );
    await onReload();
  };

  const rerollLuckyUser = async (promo: AdminPromo) => {
    await fetch(`/api/admin/promos/${promo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rerollRandomUser: true }),
    });
    await onReload();
  };

  const deletePromo = async (promo: AdminPromo) => {
    if (!confirm(`Hapus promo "${promo.name}"?`)) return;
    await fetch(`/api/admin/promos/${promo.id}`, { method: "DELETE" });
    await onReload();
  };

  return (
    <div className="mt-6 space-y-6">
      <form
        onSubmit={handleSavePromo}
        className="border border-[#000000] bg-[#FFFFFF] shadow-[0_10px_28px_rgba(0,0,0,0.06)]"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinForm((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinForm((p) => !p);
            }
          }}
          className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
            {editingPromoId ? "Edit Promo & Diskon" : "Buat Promo Produk Baru"}
          </h2>
          <div className="flex items-center gap-2.5">
            {editingPromoId && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  resetPromoForm();
                }}
                className="text-xs text-[#C4C4C4] hover:text-white cursor-pointer"
              >
                Batal Edit ✕
              </button>
            )}
            <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minForm ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </span>
          </div>
        </div>

        {!minForm && (
          <div className="space-y-5 p-6">
            {promoError && (
              <div className="border border-red-400 bg-red-50 px-3 py-2 text-xs text-red-800">
                {promoError}
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {[
                {
                  type: "DATE_BASED" as const,
                  label: "Based on Date",
                  desc: "Flash sale rentang tanggal",
                  icon: Calendar,
                },
                {
                  type: "PURCHASE_NTH" as const,
                  label: "Pembelian ke-N",
                  desc: "Order ke-1, ke-2, dst.",
                  icon: Hash,
                },
                {
                  type: "REFERRAL_CODE" as const,
                  label: "Referral Code",
                  desc: "Kode promo / komika",
                  icon: Tag,
                },
                {
                  type: "RANDOM_USER" as const,
                  label: "Random User",
                  desc: "X dari tiap 100 user baru",
                  icon: Dices,
                },
                {
                  type: "BUNDLE" as const,
                  label: "Bundle Show",
                  desc: "Diskon beli 2+ / semua",
                  icon: ShoppingBag,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = promoType === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => setPromoType(opt.type)}
                    className={`border p-3.5 text-left transition cursor-pointer ${
                      active
                        ? "border-[#000000] bg-[#111111] text-[#FDFDFD]"
                        : "border-[#DDDDDD] bg-[#F5F5F5] text-[#121212] hover:border-[#000000]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        active ? "text-[#FF6228]" : "text-[#121212]"
                      }`}
                    />
                    <p className="font-heading mt-2 text-xs font-bold uppercase tracking-wider">
                      {opt.label}
                    </p>
                    <p
                      className={`mt-0.5 text-[11px] ${
                        active ? "text-[#C4C4C4]" : "text-[#646463]"
                      }`}
                    >
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Nama Promo *
                </label>
                <input
                  required
                  value={promoName}
                  onChange={(e) => setPromoName(e.target.value)}
                  placeholder={
                    promoType === "DATE_BASED"
                      ? "Payday Flash Sale"
                      : promoType === "PURCHASE_NTH"
                      ? "Diskon Pembelian Pertama"
                      : promoType === "REFERRAL_CODE"
                      ? "Referral Ernest Prakasa"
                      : "Lucky Friday Member Drop"
                  }
                  className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Diskon (%) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={90}
                  value={promoDiscount}
                  onChange={(e) => setPromoDiscount(e.target.value)}
                  className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Target Produk
                </label>
                <select
                  value={promoVideoId}
                  onChange={(e) => setPromoVideoId(e.target.value)}
                  className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                >
                  <option value="">Semua Produk Katalog</option>
                  {videos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {promoType === "DATE_BASED" && (
                <>
                  <div>
                    <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                      Tanggal Mulai *
                    </label>
                    <input
                      type="date"
                      required
                      value={promoStartsAt}
                      onChange={(e) => setPromoStartsAt(e.target.value)}
                      className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                      Tanggal Berakhir *
                    </label>
                    <input
                      type="date"
                      required
                      value={promoEndsAt}
                      onChange={(e) => setPromoEndsAt(e.target.value)}
                      className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                </>
              )}

              {promoType === "PURCHASE_NTH" && (
                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Berlaku untuk Pembelian ke- *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={promoNth}
                    onChange={(e) => setPromoNth(e.target.value)}
                    className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                  />
                </div>
              )}

              {promoType === "REFERRAL_CODE" && (
                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Kode Referral *
                  </label>
                  <input
                    required
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="BOAH20 / ERNEST15"
                    className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 font-mono text-sm uppercase focus:border-[#000000] focus:outline-none"
                  />
                </div>
              )}

              {promoType === "RANDOM_USER" && (
                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Jumlah Lucky User / 100 User Baru *
                  </label>
                  <div className="mt-1 flex items-center border border-[#CFCFCF]">
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      value={promoLuckyPer100}
                      onChange={(e) => setPromoLuckyPer100(e.target.value)}
                      className="w-full px-3 py-2 text-sm focus:outline-none"
                    />
                    <span className="bg-[#F5F5F5] px-3 py-2 font-mono text-xs text-[#646463] whitespace-nowrap">
                      / 100 user ({promoLuckyPer100 || 0}%)
                    </span>
                  </div>
                </div>
              )}

              {promoType === "BUNDLE" && (
                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Minimal Jumlah Video *
                  </label>
                  <div className="mt-1 flex items-center border border-[#CFCFCF]">
                    <input
                      type="number"
                      required
                      min={2}
                      max={50}
                      value={promoMinItems}
                      onChange={(e) => setPromoMinItems(e.target.value)}
                      className="w-full px-3 py-2 text-sm focus:outline-none"
                    />
                    <span className="bg-[#F5F5F5] px-3 py-2 font-mono text-xs text-[#646463] whitespace-nowrap">
                      video sekaligus
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Batas Pemakaian (Opsional)
                </label>
                <input
                  type="number"
                  min={1}
                  value={promoMaxUses}
                  onChange={(e) => setPromoMaxUses(e.target.value)}
                  placeholder="Tanpa batas"
                  className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-[#121212] cursor-pointer">
                <input
                  type="checkbox"
                  checked={promoIsActive}
                  onChange={(e) => setPromoIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#000000]"
                />
                <span>Promo Aktif (uncheck untuk Archive / Pause promo)</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-medium text-[#121212] cursor-pointer">
                <input
                  type="checkbox"
                  checked={promoStackable}
                  onChange={(e) => setPromoStackable(e.target.checked)}
                  className="h-4 w-4 accent-[#FF6228]"
                />
                <span>
                  Bisa digabung dengan promo lain{" "}
                  <span className="text-[#757575]">
                    (uncheck jika promo tidak boleh digabung dengan promo lain)
                  </span>
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={promoSubmitting}
              className="font-heading inline-flex items-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
            >
              {editingPromoId ? (
                <Check className="h-4 w-4" />
              ) : promoType === "RANDOM_USER" ? (
                <Dices className="h-4 w-4 text-[#FF6228]" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>
                {promoSubmitting
                  ? "MENYIMPAN..."
                  : editingPromoId
                  ? "SIMPAN PERUBAHAN PROMO"
                  : promoType === "RANDOM_USER"
                  ? "UNDI RANDOM MEMBER & AKTIFKAN PROMO"
                  : "SIMPAN & AKTIFKAN PROMO"}
              </span>
            </button>
          </div>
        )}
      </form>

      <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinList((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinList((p) => !p);
            }
          }}
          className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
            Daftar Promo Aktif &amp; Archived ({promos.length})
          </h2>
          <div className="flex items-center gap-2">
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 bg-black/40 p-1 text-[10px]"
            >
              {(
                [
                  { key: "all", label: `Semua (${promos.length})` },
                  {
                    key: "active",
                    label: `Aktif (${promos.filter((p) => p.isActive).length})`,
                  },
                  {
                    key: "archived",
                    label: `Archived (${promos.filter((p) => !p.isActive).length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setPromoFilter(f.key)}
                  className={`font-heading px-2.5 py-1 font-bold uppercase tracking-wider transition cursor-pointer ${
                    promoFilter === f.key
                      ? "bg-[#FDFDFD] text-[#060606]"
                      : "text-[#C4C4C4] hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minList ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </span>
          </div>
        </div>

        {!minList && (
          <>
            {promos.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#757575]">
                Belum ada promo dibuat.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#EEEEEE] bg-[#F5F5F5] font-heading uppercase tracking-wider text-[#646463]">
                    <tr>
                      <th className="px-4 py-3">Promo</th>
                      <th className="px-4 py-3">Tipe &amp; Aturan</th>
                      <th className="px-4 py-3">Diskon</th>
                      <th className="px-4 py-3">Dipakai</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEEEEE]">
                    {promos
                      .filter((p) =>
                        promoFilter === "all"
                          ? true
                          : promoFilter === "active"
                          ? p.isActive
                          : !p.isActive
                      )
                      .map((promo) => {
                        const targetVideo = promo.videoId
                          ? videos.find((v) => v.id === promo.videoId)?.title
                          : "Semua Produk";
                        return (
                          <tr
                            key={promo.id}
                            className={
                              promo.isActive
                                ? "hover:bg-[#FAFAFA]"
                                : "bg-[#FAFAFA] opacity-75 hover:opacity-100"
                            }
                          >
                            <td className="px-4 py-3">
                              <p className="font-heading font-bold uppercase text-[#121212]">
                                {promo.name}
                              </p>
                              <p className="text-[11px] text-[#757575]">
                                Target: {targetVideo}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-heading inline-block bg-[#111111] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                  {promo.type.replace("_", " ")}
                                </span>
                                <span
                                  className={`font-heading inline-block px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                    promo.isStackable
                                      ? "bg-emerald-100 text-emerald-900"
                                      : "bg-[#EEEEEE] text-[#646463]"
                                  }`}
                                >
                                  {promo.isStackable
                                    ? "BISA DIGABUNG"
                                    : "TIDAK DIGABUNG"}
                                </span>
                              </div>
                              <div className="mt-1 text-[11px] text-[#4A4A4A]">
                                {promo.type === "REFERRAL_CODE" && (
                                  <span className="font-mono font-bold text-[#FF6228]">
                                    CODE: {promo.code}
                                  </span>
                                )}
                                {promo.type === "DATE_BASED" && (
                                  <span>
                                    {promo.startsAt?.slice(0, 10)} →{" "}
                                    {promo.endsAt?.slice(0, 10)}
                                  </span>
                                )}
                                {promo.type === "PURCHASE_NTH" && (
                                  <span>Order ke-{promo.nthPurchase}</span>
                                )}
                                {promo.type === "BUNDLE" && (
                                  <span>
                                    Minimal beli {promo.minItems || 2}+ video
                                  </span>
                                )}
                                {promo.type === "RANDOM_USER" && (
                                  <div>
                                    <span className="font-semibold text-[#121212]">
                                      {promo.luckyPer100 || 1} dari setiap 100
                                      user baru ({promo.luckyPer100 || 1}%)
                                    </span>
                                    {promo.targetUserEmail && (
                                      <span className="block font-mono text-[10px] text-[#757575]">
                                        Sample winner: {promo.targetUserEmail}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 font-heading text-base font-bold text-[#FF6228]">
                              {promo.discountPercent}% OFF
                            </td>
                            <td className="px-4 py-3 text-[#4A4A4A]">
                              <strong>{promo.usageCount}</strong>
                              {promo.maxUses ? ` / ${promo.maxUses}` : "×"}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => togglePromoActive(promo)}
                                title={
                                  promo.isActive
                                    ? "Klik untuk Archive (pause promo)"
                                    : "Klik untuk Aktifkan promo"
                                }
                                className={`font-heading inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                                  promo.isActive
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {promo.isActive ? "Aktif" : "Archived"}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                {promo.type === "RANDOM_USER" && (
                                  <button
                                    type="button"
                                    onClick={() => rerollLuckyUser(promo)}
                                    title="Undi ulang random member"
                                    className="border border-[#CFCFCF] px-2 py-1 font-heading text-[10px] font-bold uppercase text-[#121212] hover:border-[#000000] cursor-pointer"
                                  >
                                    Re-roll 🎲
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => startEditPromo(promo)}
                                  title="Edit promo"
                                  className="p-1.5 text-[#121212] hover:bg-[#F5F5F5] hover:text-[#FF6228] cursor-pointer"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => togglePromoActive(promo)}
                                  title={
                                    promo.isActive
                                      ? "Archive (pause promo)"
                                      : "Aktifkan promo"
                                  }
                                  className="p-1.5 text-[#646463] hover:bg-[#F5F5F5] hover:text-[#121212] cursor-pointer"
                                >
                                  {promo.isActive ? (
                                    <Archive className="h-4 w-4" />
                                  ) : (
                                    <ArchiveRestore className="h-4 w-4 text-emerald-700" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deletePromo(promo)}
                                  title="Hapus promo"
                                  className="p-1.5 text-[#757575] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      <AdminSiteSettingsPanel canEdit={canEditPromoSettings} section="promo" />
    </div>
  );
}
