"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Loader2,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatIdr } from "@/lib/format";
import type { AdminLabelRule, OverviewData } from "@/components/admin/types";

export function AdminLabelsTab({
  data,
  onOptimisticReorder,
  onReload,
  onSuccess,
}: {
  data: OverviewData;
  onOptimisticReorder: (rules: AdminLabelRule[]) => void;
  onReload: () => Promise<void>;
  onSuccess: (msg: string | null) => void;
}) {
  const [minForm, setMinForm] = useState(true);
  const [minList, setMinList] = useState(true);
  const [minPreview, setMinPreview] = useState(true);

  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [labelName, setLabelName] = useState("");
  const [labelPriority, setLabelPriority] = useState("1");
  const [labelActive, setLabelActive] = useState(true);
  const [labelShowAsPopup, setLabelShowAsPopup] = useState(false);
  const [labelPopupInterval, setLabelPopupInterval] = useState("5");
  const [labelKeywords, setLabelKeywords] = useState("");
  const [labelTopSales, setLabelTopSales] = useState("");
  const [labelMinSales, setLabelMinSales] = useState("");
  const [labelTopClicks, setLabelTopClicks] = useState("");
  const [labelMinClicks, setLabelMinClicks] = useState("");
  const [labelReleaseDays, setLabelReleaseDays] = useState("");
  const [labelReleaseOp, setLabelReleaseOp] = useState<"LTE" | "GTE">("LTE");
  const [labelMinPrice, setLabelMinPrice] = useState("");
  const [labelMaxPrice, setLabelMaxPrice] = useState("");
  const [labelScopeType, setLabelScopeType] = useState<
    "ALL" | "CATEGORY" | "SELECTED_VIDEOS"
  >("ALL");
  const [labelScopeCategory, setLabelScopeCategory] = useState("");
  const [labelScopeVideoIds, setLabelScopeVideoIds] = useState<string[]>([]);
  const [labelSubmitting, setLabelSubmitting] = useState(false);
  const [labelError, setLabelError] = useState<string | null>(null);
  const [draggingRuleId, setDraggingRuleId] = useState<string | null>(null);
  const [dragOverRuleId, setDragOverRuleId] = useState<string | null>(null);
  const [reorderingRules, setReorderingRules] = useState(false);

  const resetLabelForm = () => {
    setEditingLabelId(null);
    setLabelName("");
    setLabelPriority(String((data.labelRules?.length ?? 0) + 1));
    setLabelActive(true);
    setLabelShowAsPopup(false);
    setLabelPopupInterval("5");
    setLabelKeywords("");
    setLabelTopSales("");
    setLabelMinSales("");
    setLabelTopClicks("");
    setLabelMinClicks("");
    setLabelReleaseDays("");
    setLabelReleaseOp("LTE");
    setLabelMinPrice("");
    setLabelMaxPrice("");
    setLabelScopeType("ALL");
    setLabelScopeCategory("");
    setLabelScopeVideoIds([]);
    setLabelError(null);
  };

  const applyLabelPreset = (preset: string) => {
    setLabelName(preset);
    setLabelKeywords("");
    setLabelTopSales("");
    setLabelMinSales("");
    setLabelTopClicks("");
    setLabelMinClicks("");
    setLabelReleaseDays("");
    setLabelReleaseOp("LTE");
    setLabelMinPrice("");
    setLabelMaxPrice("");
    setLabelScopeType("ALL");
    setLabelScopeCategory("");
    setLabelScopeVideoIds([]);
    setLabelActive(true);

    if (preset === "NEW RELEASE") {
      setLabelReleaseDays("30");
      setLabelReleaseOp("LTE");
      setLabelShowAsPopup(true);
      setLabelPopupInterval("5");
    } else if (preset === "MOST POPULAR") {
      setLabelTopSales("1");
      setLabelMinSales("1");
      setLabelShowAsPopup(false);
    } else if (preset === "FAN FAVORITE") {
      setLabelTopClicks("1");
      setLabelMinClicks("1");
      setLabelShowAsPopup(false);
    } else if (preset === "TOUR EDITION") {
      setLabelScopeType("CATEGORY");
      setLabelScopeCategory("Comedy Tour");
      setLabelShowAsPopup(false);
    } else if (preset === "BEST VALUE") {
      setLabelMaxPrice("150000");
      setLabelShowAsPopup(false);
    } else if (preset === "FULL SHOW 4K") {
      setLabelKeywords("4k, full show");
      setLabelShowAsPopup(false);
    }
  };

  const startEditLabelRule = (rule: AdminLabelRule) => {
    setEditingLabelId(rule.id);
    setLabelName(rule.label);
    setLabelPriority(String(rule.priority));
    setLabelActive(rule.isActive);
    setLabelShowAsPopup(Boolean(rule.showAsPopup));
    setLabelPopupInterval(String(rule.popupIntervalMin ?? 5));
    setLabelKeywords(rule.keywordContains || rule.resolutionContains || "");
    setLabelTopSales(rule.topSalesRank ? String(rule.topSalesRank) : "");
    setLabelMinSales(rule.minSales !== null ? String(rule.minSales) : "");
    setLabelTopClicks(rule.topClicksRank ? String(rule.topClicksRank) : "");
    setLabelMinClicks(rule.minClicks !== null ? String(rule.minClicks) : "");
    setLabelReleaseDays(
      rule.releasedWithinDays ? String(rule.releasedWithinDays) : ""
    );
    setLabelReleaseOp(rule.releaseDaysOp === "GTE" ? "GTE" : "LTE");
    setLabelMinPrice(rule.minPriceIdr ? String(rule.minPriceIdr) : "");
    setLabelMaxPrice(rule.maxPriceIdr ? String(rule.maxPriceIdr) : "");
    setLabelScopeType(rule.scopeType);
    setLabelScopeCategory(rule.scopeCategory || "");
    try {
      const parsed = rule.scopeVideoIds ? JSON.parse(rule.scopeVideoIds) : [];
      setLabelScopeVideoIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setLabelScopeVideoIds([]);
    }
    setLabelError(null);
    onSuccess(null);
    setMinForm(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSaveLabelRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setLabelError(null);
    onSuccess(null);
    setLabelSubmitting(true);

    try {
      const isEditing = Boolean(editingLabelId);
      const endpoint = isEditing
        ? `/api/admin/labels/${editingLabelId}`
        : "/api/admin/labels";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: labelName,
          ...(isEditing ? { priority: Number(labelPriority) || 1 } : {}),
          isActive: labelActive,
          showAsPopup: labelShowAsPopup,
          popupIntervalMin:
            labelPopupInterval !== "" ? Number(labelPopupInterval) : 5,
          keywordContains: labelKeywords.trim() || null,
          resolutionContains: null,
          topSalesRank: labelTopSales ? Number(labelTopSales) : null,
          minSales: labelMinSales !== "" ? Number(labelMinSales) : null,
          topClicksRank: labelTopClicks ? Number(labelTopClicks) : null,
          minClicks: labelMinClicks !== "" ? Number(labelMinClicks) : null,
          releasedWithinDays: labelReleaseDays
            ? Number(labelReleaseDays)
            : null,
          releaseDaysOp: labelReleaseOp,
          minPriceIdr: labelMinPrice !== "" ? Number(labelMinPrice) : null,
          maxPriceIdr: labelMaxPrice ? Number(labelMaxPrice) : null,
          scopeType: labelScopeType,
          scopeCategory:
            labelScopeType === "CATEGORY" ? labelScopeCategory || null : null,
          scopeVideoIds:
            labelScopeType === "SELECTED_VIDEOS" ? labelScopeVideoIds : [],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLabelError(json.error || "Gagal menyimpan rule label.");
        setLabelSubmitting(false);
        return;
      }

      onSuccess(
        isEditing
          ? `Rule label "${json.rule.label}" berhasil diperbarui & langsung diterapkan ke katalog!`
          : `Rule label "${json.rule.label}" berhasil dibuat & aktif di katalog!`
      );
      resetLabelForm();
      await onReload();
    } catch {
      setLabelError("Terjadi kesalahan jaringan.");
    } finally {
      setLabelSubmitting(false);
    }
  };

  const handleReorderLabelRules = async (orderedRules: AdminLabelRule[]) => {
    const withUpdatedPriority = orderedRules.map((r, idx) => ({
      ...r,
      priority: idx + 1,
    }));
    onOptimisticReorder(withUpdatedPriority);
    setReorderingRules(true);
    try {
      const res = await fetch("/api/admin/labels/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderedIds: withUpdatedPriority.map((r) => r.id),
        }),
      });
      if (res.ok) {
        onSuccess("Urutan prioritas label berhasil diperbarui!");
      }
      await onReload();
    } finally {
      setReorderingRules(false);
    }
  };

  const moveLabelRule = (ruleId: string, direction: -1 | 1) => {
    const idx = data.labelRules.findIndex((r) => r.id === ruleId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= data.labelRules.length) return;
    const next = [...data.labelRules];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    void handleReorderLabelRules(next);
  };

  const toggleLabelRuleActive = async (rule: AdminLabelRule) => {
    await fetch(`/api/admin/labels/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    await onReload();
  };

  const toggleLabelRulePopup = async (rule: AdminLabelRule) => {
    await fetch(`/api/admin/labels/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showAsPopup: !rule.showAsPopup }),
    });
    await onReload();
  };

  const deleteLabelRule = async (rule: AdminLabelRule) => {
    if (!confirm(`Hapus rule label "${rule.label}"?`)) return;
    await fetch(`/api/admin/labels/${rule.id}`, { method: "DELETE" });
    if (editingLabelId === rule.id) {
      resetLabelForm();
    }
    await onReload();
  };

  return (
    <div className="mt-6 space-y-6">
      <form
        onSubmit={handleSaveLabelRule}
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
          className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div>
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
              {editingLabelId
                ? "Edit Rule Label Otomatis"
                : "Buat Rule Label Otomatis Baru"}
            </h2>
            <p className="mt-0.5 text-[11px] text-[#C4C4C4]">
              Setiap video live dievaluasi berdasarkan urutan prioritas (#1
              paling tinggi). Semua kondisi yang diisi bersifat AND.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {editingLabelId && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  resetLabelForm();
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
            {labelError && (
              <div className="border border-red-400 bg-red-50 px-3 py-2 text-xs text-red-800">
                {labelError}
              </div>
            )}

            <div>
              <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#757575]">
                Quick Preset Nama Label
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {[
                  "NEW RELEASE",
                  "MOST POPULAR",
                  "FAN FAVORITE",
                  "TOUR EDITION",
                  "FULL SHOW 4K",
                  "BEST VALUE",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyLabelPreset(preset)}
                    className={`font-heading border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                      labelName.toUpperCase() === preset
                        ? "border-[#000000] bg-[#000000] text-[#FDFDFD]"
                        : "border-[#DDDDDD] bg-[#F5F5F5] text-[#121212] hover:border-[#000000]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Nama Label Tampil di Katalog *
                </label>
                <input
                  required
                  value={labelName}
                  onChange={(e) => setLabelName(e.target.value)}
                  placeholder="Contoh: MOST POPULAR"
                  className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm uppercase focus:border-[#000000] focus:outline-none"
                />
              </div>
              <div className="flex flex-col justify-end">
                <div className="border border-dashed border-[#CCCCCC] bg-[#F8F8F8] px-3 py-2 text-[11px] text-[#646463]">
                  <span className="font-heading font-bold uppercase text-[#121212]">
                    Prioritas:
                  </span>{" "}
                  Atur urutan dengan drag &amp; drop pada daftar rule di bawah.
                </div>
              </div>
              <div className="flex flex-col justify-end gap-2">
                <label className="flex items-center gap-2 text-xs font-medium text-[#121212] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={labelActive}
                    onChange={(e) => setLabelActive(e.target.checked)}
                    className="h-4 w-4 accent-[#000000]"
                  />
                  <span>Rule Aktif</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-[#121212] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={labelShowAsPopup}
                    onChange={(e) => setLabelShowAsPopup(e.target.checked)}
                    className="h-4 w-4 accent-[#FF6228]"
                  />
                  <span>Jadikan Pop-Up Kanan Bawah</span>
                </label>
              </div>
            </div>

            {labelShowAsPopup && (
              <div className="flex flex-wrap items-center gap-4 border border-[#FF6228]/40 bg-[#FF6228]/5 px-4 py-3">
                <div>
                  <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                    Interval Muncul Pop-Up (Menit)
                  </label>
                  <p className="text-[11px] text-[#646463]">
                    0 = tampil sekali saja setelah ditutup · 5 = muncul lagi
                    tiap 5 menit
                  </p>
                </div>
                <div className="flex items-center border border-[#CFCFCF] bg-white">
                  <input
                    type="number"
                    min={0}
                    max={1440}
                    value={labelPopupInterval}
                    onChange={(e) => setLabelPopupInterval(e.target.value)}
                    className="w-20 px-3 py-1.5 text-sm font-semibold focus:outline-none"
                  />
                  <span className="bg-[#F5F5F5] px-3 py-1.5 font-mono text-xs text-[#646463]">
                    menit
                  </span>
                </div>
              </div>
            )}

            <div className="border border-[#EEEEEE] bg-[#F5F5F5] p-4">
              <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                Variabel Kondisi (Kosongkan yang tidak dipakai)
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
                <div>
                  <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                    Keyword Otomatis (Pisahkan Koma)
                  </label>
                  <input
                    type="text"
                    value={labelKeywords}
                    onChange={(e) => setLabelKeywords(e.target.value)}
                    placeholder="Contoh: open mic, ernest, 4k"
                    className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                    Top N Pembelian Terbanyak
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={labelTopSales}
                    onChange={(e) => setLabelTopSales(e.target.value)}
                    placeholder="Contoh: 1 (Juara 1)"
                    className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                    Min. Pembelian (Qty)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={labelMinSales}
                    onChange={(e) => setLabelMinSales(e.target.value)}
                    placeholder="Contoh: 1"
                    className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                    Top N Klik User Terbanyak
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={labelTopClicks}
                    onChange={(e) => setLabelTopClicks(e.target.value)}
                    placeholder="Contoh: 1"
                    className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                    Min. Klik User
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={labelMinClicks}
                    onChange={(e) => setLabelMinClicks(e.target.value)}
                    placeholder="Contoh: 5"
                    className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                    Date Release (Hari)
                  </label>
                  <div className="mt-1 flex">
                    <select
                      value={labelReleaseOp}
                      onChange={(e) =>
                        setLabelReleaseOp(
                          e.target.value === "GTE" ? "GTE" : "LTE"
                        )
                      }
                      className="border border-r-0 border-[#CFCFCF] bg-[#F5F5F5] px-2 py-2 text-xs font-semibold text-[#121212] focus:border-[#000000] focus:outline-none"
                    >
                      <option value="LTE">≤ Kurang dari</option>
                      <option value="GTE">≥ Lebih dari</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={labelReleaseDays}
                      onChange={(e) => setLabelReleaseDays(e.target.value)}
                      placeholder="30 hari"
                      className="w-full min-w-0 border border-[#CFCFCF] bg-white px-2.5 py-2 text-xs focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                    Rentang Harga Min — Max (IDR)
                  </label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={labelMinPrice}
                      onChange={(e) => setLabelMinPrice(e.target.value)}
                      placeholder="Min (cth: 50000)"
                      className="w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1000}
                      value={labelMaxPrice}
                      onChange={(e) => setLabelMaxPrice(e.target.value)}
                      placeholder="Max (cth: 150000)"
                      className="w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="border border-[#EEEEEE] bg-[#F5F5F5] p-4">
              <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                Cakupan Video yang Masuk ke Filter
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {(
                  [
                    { key: "ALL", label: "Semua Video Live" },
                    { key: "CATEGORY", label: "Kategori Tertentu" },
                    { key: "SELECTED_VIDEOS", label: "Pilih Video Tertentu" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setLabelScopeType(s.key)}
                    className={`font-heading border px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                      labelScopeType === s.key
                        ? "border-[#000000] bg-[#000000] text-[#FDFDFD]"
                        : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {labelScopeType === "CATEGORY" && (
                <div className="mt-3 max-w-xs">
                  <label className="font-heading block text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                    Pilih / Ketik Kategori
                  </label>
                  <select
                    value={labelScopeCategory}
                    onChange={(e) => setLabelScopeCategory(e.target.value)}
                    className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs focus:border-[#000000] focus:outline-none"
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {Array.from(new Set(data.videos.map((v) => v.category))).map(
                      (cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}

              {labelScopeType === "SELECTED_VIDEOS" && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {data.videos.map((v) => {
                    const checked = labelScopeVideoIds.includes(v.id);
                    return (
                      <label
                        key={v.id}
                        className={`flex items-center gap-2 border px-3 py-2 text-xs cursor-pointer ${
                          checked
                            ? "border-[#000000] bg-white font-semibold text-[#121212]"
                            : "border-[#DDDDDD] bg-white/70 text-[#646463]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setLabelScopeVideoIds((prev) =>
                              prev.includes(v.id)
                                ? prev.filter((id) => id !== v.id)
                                : [...prev, v.id]
                            )
                          }
                          className="h-3.5 w-3.5 accent-[#000000]"
                        />
                        <span className="truncate">{v.title}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={labelSubmitting}
              className="font-heading inline-flex items-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-[#FF6228]" />
              <span>
                {labelSubmitting
                  ? "MENYIMPAN..."
                  : editingLabelId
                  ? "SIMPAN PERUBAHAN RULE"
                  : "SIMPAN RULE LABEL OTOMATIS"}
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
          className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div>
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
              Daftar Rule Label Otomatis ({data.labelRules.length})
            </h2>
            <p className="text-[11px] text-[#B8B8B8]">
              Tarik (drag &amp; drop) ke atas/bawah atau gunakan panah ↑↓ untuk
              mengatur prioritas (#1 paling tinggi).
            </p>
          </div>
          <div className="flex items-center gap-2">
            {reorderingRules && (
              <span className="font-heading inline-flex items-center gap-1.5 bg-[#FF6228] px-2.5 py-1 text-[10px] font-bold uppercase text-white">
                <Loader2 className="h-3 w-3 animate-spin" />
                Menyimpan Urutan...
              </span>
            )}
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
          <div className="divide-y divide-[#EEEEEE]">
            {data.labelRules.map((rule, ruleIdx) => {
              const matchedIds = data.ruleMatches?.[rule.id] || [];
              const displayedCount = rule.isActive
                ? Object.values(data.videoBadges || {}).filter(
                    (b) => b === rule.label
                  ).length
                : 0;
              const conds: string[] = [];
              if (rule.keywordContains)
                conds.push(`Keyword: "${rule.keywordContains}"`);
              else if (rule.resolutionContains)
                conds.push(`Resolusi: "${rule.resolutionContains}"`);
              if (rule.topSalesRank)
                conds.push(`Top ${rule.topSalesRank} Penjualan`);
              if (rule.minSales !== null)
                conds.push(`Min. ${rule.minSales} Terjual`);
              if (rule.topClicksRank)
                conds.push(`Top ${rule.topClicksRank} Klik`);
              if (rule.minClicks !== null)
                conds.push(`Min. ${rule.minClicks} Klik`);
              if (rule.releasedWithinDays) {
                conds.push(
                  `Rilis ${rule.releaseDaysOp === "GTE" ? "≥" : "≤"} ${
                    rule.releasedWithinDays
                  } hari`
                );
              }
              if (rule.minPriceIdr && rule.maxPriceIdr) {
                conds.push(
                  `Harga ${formatIdr(rule.minPriceIdr)} – ${formatIdr(
                    rule.maxPriceIdr
                  )}`
                );
              } else if (rule.minPriceIdr) {
                conds.push(`Harga ≥ ${formatIdr(rule.minPriceIdr)}`);
              } else if (rule.maxPriceIdr) {
                conds.push(`Harga ≤ ${formatIdr(rule.maxPriceIdr)}`);
              }

              const scopeText =
                rule.scopeType === "CATEGORY"
                  ? `Kategori: ${rule.scopeCategory || "-"}`
                  : rule.scopeType === "SELECTED_VIDEOS"
                  ? "Video Terpilih"
                  : "Semua Video Live";

              const isDragged = draggingRuleId === rule.id;
              const isDropTarget =
                dragOverRuleId === rule.id && draggingRuleId !== rule.id;

              return (
                <div
                  key={rule.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggingRuleId(rule.id);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", rule.id);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverRuleId !== rule.id) setDragOverRuleId(rule.id);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const fromId =
                      draggingRuleId || e.dataTransfer.getData("text/plain");
                    setDraggingRuleId(null);
                    setDragOverRuleId(null);
                    if (!fromId || fromId === rule.id) return;
                    const list = [...data.labelRules];
                    const fromIdx = list.findIndex((r) => r.id === fromId);
                    const toIdx = list.findIndex((r) => r.id === rule.id);
                    if (fromIdx < 0 || toIdx < 0) return;
                    const [moved] = list.splice(fromIdx, 1);
                    list.splice(toIdx, 0, moved);
                    void handleReorderLabelRules(list);
                  }}
                  onDragEnd={() => {
                    setDraggingRuleId(null);
                    setDragOverRuleId(null);
                  }}
                  className={`flex flex-wrap items-center justify-between gap-4 p-4 transition-all ${
                    isDropTarget
                      ? "border-t-2 border-t-[#FF6228] bg-[#FF6228]/5"
                      : ""
                  } ${isDragged ? "opacity-45 bg-[#F5F5F5]" : ""} ${
                    rule.isActive ? "" : "bg-[#FAFAFA] opacity-65"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center gap-0.5 pt-0.5">
                      <span
                        title="Drag ke atas atau bawah untuk ubah prioritas"
                        className="cursor-grab active:cursor-grabbing text-[#9A9A9A] hover:text-[#121212]"
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={ruleIdx === 0 || reorderingRules}
                          onClick={() => moveLabelRule(rule.id, -1)}
                          title="Naikkan prioritas"
                          className="p-0.5 text-[#757575] hover:text-[#FF6228] disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            ruleIdx === data.labelRules.length - 1 ||
                            reorderingRules
                          }
                          onClick={() => moveLabelRule(rule.id, 1)}
                          title="Turunkan prioritas"
                          className="p-0.5 text-[#757575] hover:text-[#FF6228] disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#646463]">
                          #{ruleIdx + 1}
                        </span>
                        <span className="font-heading bg-[#111111] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[#FF6228]">
                          {rule.label}
                        </span>
                        <span className="border border-[#DDDDDD] bg-[#F5F5F5] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#121212]">
                          {scopeText}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700">
                          {matchedIds.length} cocok · {displayedCount} tampil di
                          katalog
                        </span>
                        {rule.isActive &&
                          matchedIds.length > 0 &&
                          displayedCount === 0 && (
                            <span className="text-[10px] font-medium text-amber-700">
                              (ketimpa prioritas lebih tinggi)
                            </span>
                          )}
                      </div>
                      <p className="text-xs text-[#646463]">
                        {conds.length > 0
                          ? conds.join(" · ")
                          : "Tanpa syarat tambahan (semua video di cakupan)"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleLabelRulePopup(rule)}
                      title="Tampilkan / sembunyikan sebagai pop-up kanan bawah di katalog"
                      className={`font-heading px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                        rule.showAsPopup
                          ? "bg-[#FF6228] text-white"
                          : "border border-[#DDDDDD] bg-[#F5F5F5] text-[#646463] hover:border-[#000000]"
                      }`}
                    >
                      {rule.showAsPopup
                        ? `Pop-Up ON · ${
                            rule.popupIntervalMin > 0
                              ? `Tiap ${rule.popupIntervalMin}m`
                              : "1x sesi"
                          }`
                        : "Pop-Up OFF"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLabelRuleActive(rule)}
                      className={`font-heading px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                        rule.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      {rule.isActive ? "Aktif" : "Nonaktif"}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditLabelRule(rule)}
                      title="Edit rule"
                      className="p-1.5 text-[#121212] hover:bg-[#F5F5F5] hover:text-[#FF6228] cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLabelRule(rule)}
                      title="Hapus rule"
                      className="p-1.5 text-[#757575] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinPreview((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinPreview((p) => !p);
            }
          }}
          className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
            Preview Label Pemenang di Katalog Live
          </h2>
          <div className="flex items-center gap-2.5">
            <span className="font-heading text-[11px] uppercase tracking-wider text-[#C4C4C4]">
              Pop-Up Kanan Bawah:{" "}
              <strong className="text-[#FF6228]">
                {data.popupMatch
                  ? `${data.popupMatch.label} (${
                      data.videos.find((v) => v.id === data.popupMatch?.videoId)
                        ?.title || "-"
                    })`
                  : "Nonaktif"}
              </strong>
            </span>
            <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minPreview ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </span>
          </div>
        </div>
        {!minPreview && (
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.videos
              .filter((v) => v.isPublished)
              .map((v) => {
                const wonBadge = data.videoBadges?.[v.id];
                return (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-3 border border-[#EEEEEE] bg-[#F5F5F5] p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-heading truncate text-xs font-bold uppercase text-[#121212]">
                        {v.title}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#646463]">
                        {v.salesCount} terjual · {v.shortClicks} klik ·{" "}
                        {v.resolution}
                      </p>
                    </div>
                    <span
                      className={`font-heading shrink-0 px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                        wonBadge
                          ? "bg-[#111111] text-[#FF6228]"
                          : "bg-zinc-200 text-zinc-600"
                      }`}
                    >
                      {wonBadge || "No Label"}
                    </span>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
