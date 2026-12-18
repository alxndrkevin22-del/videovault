"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  CreditCard,
  Flame,
  HardDrive,
  Lock,
  Maximize2,
  Play,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  DEFAULT_HOMEPAGE_STYLES,
  getFontClass,
  type HomepageStylesConfig,
} from "@/lib/site-settings";
import { useApp } from "./AppContext";
import {
  calculateBundlePricing,
  formatDuration,
  formatFileSize,
  formatIdr,
} from "@/lib/format";
import { TalentShowcaseGrid } from "./catalog/TalentShowcaseGrid";
import { ContactUsSection } from "./catalog/ContactUsSection";
import { PromoFloatingToast } from "./catalog/PromoFloatingToast";
import { TeaserPreviewModal } from "./catalog/TeaserPreviewModal";

export interface CatalogVideo {
  id: string;
  slug: string;
  shortCode?: string | null;
  youtubeId?: string | null;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  durationSec: number;
  fileSizeMb: number;
  resolution: string;
  priceIdr: number;
  thumbnailUrl: string;
  badge?: string | null;
}

function getMerchMeta(index: number) {
  const presets = [
    { badge: "NEW RELEASE", rating: "4.9", viewers: "2.4k+ ditonton", anchorMult: 1.35 },
    { badge: "MOST POPULAR", rating: "5.0", viewers: "3.1k+ ditonton", anchorMult: 1.3 },
    { badge: "FAN FAVORITE", rating: "4.9", viewers: "1.9k+ ditonton", anchorMult: 1.3 },
    { badge: "TOUR EDITION", rating: "4.9", viewers: "2.8k+ ditonton", anchorMult: 1.25 },
    { badge: "FULL SHOW 4K", rating: "5.0", viewers: "2.2k+ ditonton", anchorMult: 1.3 },
    { badge: "BEST VALUE", rating: "4.8", viewers: "1.6k+ ditonton", anchorMult: 1.35 },
  ];
  return presets[index % presets.length];
}

export interface ContactSettingsProps {
  whatsappName: string;
  whatsappNumber: string;
  emailName: string;
  emailAddress: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  youtubeUrl?: string;
}

export interface CatalogHeaderProps {
  promoPill?: string;
  heading?: string;
  headingAccent?: string;
  subtitle?: string;
  styles?: HomepageStylesConfig;
}

export function CatalogSection({
  videos,
  catalogHeader,
  popupPromo,
  contactSettings,
}: {
  videos: CatalogVideo[];
  catalogHeader?: CatalogHeaderProps;
  popupPromo?: { label: string; videoId: string; intervalMin?: number } | null;
  contactSettings?: ContactSettingsProps;
}) {
  const {
    user,
    ownedVideoIds,
    cartIds,
    cartOpen,
    setCartOpen,
    toggleCartItem,
    addManyToCart,
    removeFromCart,
    clearCart,
  } = useApp();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [talentFilter, setTalentFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">(
    "featured"
  );
  const [previewVideo, setPreviewVideo] = useState<CatalogVideo | null>(null);
  const [isSearchingPulse, setIsSearchingPulse] = useState(false);
  const [referralInput, setReferralInput] = useState("");
  const [appliedReferralCode, setAppliedReferralCode] = useState("");
  const [serverPricing, setServerPricing] = useState<{
    subtotalIdr: number;
    discountPercent: number;
    discountIdr: number;
    finalTotalIdr: number;
    appliedLabel: string | null;
    promoError?: string;
  } | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<{
    status: "failed" | "expired";
    orderCode?: string | null;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment_status");
    if (paymentStatus === "failed" || paymentStatus === "expired") {
      setPaymentNotice({
        status: paymentStatus,
        orderCode: params.get("order"),
      });
      setCartOpen(true);
      window.history.replaceState(null, "", "/#catalog");
    }
  }, [setCartOpen]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(videos.map((v) => v.category)));
    return ["All", ...cats];
  }, [videos]);

  const unownedVideos = useMemo(
    () => videos.filter((v) => !ownedVideoIds.includes(v.id)),
    [videos, ownedVideoIds]
  );

  const allAccessPricing = useMemo(
    () => calculateBundlePricing(unownedVideos.map((v) => v.priceIdr)),
    [unownedVideos]
  );

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = videos.filter((v) => {
      const catOk =
        selectedCategory === "All" || v.category === selectedCategory;
      const haystack = `${v.title} ${v.subtitle} ${v.description} ${v.category}`.toLowerCase();
      const talentOk =
        !talentFilter || haystack.includes(talentFilter.toLowerCase());
      const searchOk = !q || haystack.includes(q);
      return catOk && talentOk && searchOk;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.priceIdr - b.priceIdr);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.priceIdr - a.priceIdr);
    }
    return list;
  }, [videos, selectedCategory, talentFilter, searchQuery, sortBy]);

  const selectedVideos = useMemo(
    () =>
      videos.filter(
        (v) => cartIds.includes(v.id) && !ownedVideoIds.includes(v.id)
      ),
    [videos, cartIds, ownedVideoIds]
  );

  const cartPricing = useMemo(
    () => calculateBundlePricing(selectedVideos.map((v) => v.priceIdr)),
    [selectedVideos]
  );

  useEffect(() => {
    if (selectedVideos.length === 0) {
      setServerPricing(null);
      return;
    }
    let cancelled = false;
    fetch("/api/promos/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        videoIds: selectedVideos.map((v) => v.id),
        referralCode: appliedReferralCode || undefined,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json) setServerPricing(json);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedVideos, appliedReferralCode]);

  const effectivePricing = serverPricing ?? {
    ...cartPricing,
    appliedLabel:
      cartPricing.discountPercent > 0
        ? `Bundle ${selectedVideos.length} Video`
        : null,
    promoError: undefined,
  };

  const totalMb = selectedVideos.reduce((sum, v) => sum + v.fileSizeMb, 0);
  const featuredPromo = popupPromo
    ? videos.find((v) => v.id === popupPromo.videoId) || null
    : null;
  const featuredPromoLabel = popupPromo?.label || "New Release";

  useEffect(() => {
    if (!searchQuery.trim()) {
      setIsSearchingPulse(false);
      return;
    }
    setIsSearchingPulse(true);
    const t = setTimeout(() => setIsSearchingPulse(false), 320);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const openTeaserPreview = (video: CatalogVideo) => {
    setPreviewVideo(video);
    fetch(`/api/videos/${video.id}/click`, { method: "POST" }).catch(() => {});
  };

  const crossSellForPreview = useMemo(() => {
    if (!previewVideo) return [];
    return videos.filter((v) => v.id !== previewVideo.id).slice(0, 2);
  }, [videos, previewVideo]);

  const handleCheckout = async () => {
    setError(null);
    if (!user) {
      router.push("/auth/signin?next=/#catalog");
      return;
    }
    if (selectedVideos.length === 0) return;

    setCheckingOut(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoIds: selectedVideos.map((v) => v.id),
          referralCode: appliedReferralCode || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Checkout failed. Please try again.");
        setCheckingOut(false);
        return;
      }

      if (data.paymentUrl.startsWith("http")) {
        window.location.href = data.paymentUrl;
      } else {
        router.push(data.paymentUrl);
      }
    } catch {
      setError("Network error while initializing payment gateway.");
      setCheckingOut(false);
    }
  };

  return (
    <section id="catalog" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      {(() => {
        const st = catalogHeader?.styles ?? DEFAULT_HOMEPAGE_STYLES;
        const promoSize =
          st.promoPill.size === "md"
            ? "text-sm"
            : st.promoPill.size === "lg"
            ? "text-base"
            : st.promoPill.size === "xl"
            ? "text-lg"
            : "text-xs";
        const headingSize =
          st.headingMain.size === "sm"
            ? "text-2xl sm:text-3xl"
            : st.headingMain.size === "md"
            ? "text-2xl sm:text-4xl"
            : st.headingMain.size === "xl"
            ? "text-4xl sm:text-6xl"
            : "text-3xl sm:text-5xl";
        const subSize =
          st.subtitle.size === "sm"
            ? "text-xs sm:text-sm"
            : st.subtitle.size === "lg"
            ? "text-base sm:text-lg"
            : st.subtitle.size === "xl"
            ? "text-lg sm:text-xl"
            : "text-sm sm:text-base";

        return (
      <div className="flex flex-col gap-5 border-b border-[#DDDDDD] pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p
            style={{ color: st.promoPill.color || "#FF6228" }}
            className={`${getFontClass(st.promoPill.font)} ${promoSize} inline-flex items-center gap-1.5 uppercase tracking-[0.16em] ${
              st.promoPill.bold !== false ? "font-bold" : "font-normal"
            } ${st.promoPill.italic ? "italic" : ""}`}
          >
            <Flame className="h-3.5 w-3.5 shrink-0" />
            <span>
              {catalogHeader?.promoPill ||
                "Beli 2 Hemat 10% · Beli 3+ Hemat 20% Otomatis"}
            </span>
          </p>
          <h2
            className={`${getFontClass(st.headingMain.font)} ${headingSize} mt-1.5 uppercase leading-[1.08] tracking-tight`}
          >
            <span
              style={{ color: st.headingMain.color || "#121212" }}
              className={`${
                st.headingMain.bold !== false ? "font-bold" : "font-normal"
              } ${st.headingMain.italic ? "italic" : ""}`}
            >
              {catalogHeader?.heading || "YANG SERU-SERU"}
            </span>
            {(catalogHeader?.headingAccent ?? st.headingAccentText) ? (
              <>
                {" "}
                <span
                  style={{ color: st.headingAccent.color || "#757575" }}
                  className={`${getFontClass(st.headingAccent.font)} ${
                    st.headingAccent.bold ? "font-bold" : "font-normal"
                  } ${st.headingAccent.italic !== false ? "italic" : ""}`}
                >
                  {catalogHeader?.headingAccent ?? st.headingAccentText}
                </span>
              </>
            ) : null}
          </h2>
          <p
            style={{ color: st.subtitle.color || "#646463" }}
            className={`${getFontClass(st.subtitle.font)} ${subSize} mt-2.5 max-w-2xl ${
              st.subtitle.bold ? "font-bold" : "font-normal"
            } ${st.subtitle.italic ? "italic" : ""}`}
          >
            {catalogHeader?.subtitle ||
              "Tonton teaser langsung sebelum beli. Gabungkan beberapa special show sekaligus untuk potongan bundle otomatis di checkout."}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search
              className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors ${
                searchQuery.trim() ? "text-[#FF6228]" : "text-[#757575]"
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari komika atau event..."
              className={`w-full border bg-[#FFFFFF] py-2.5 pl-9 pr-8 text-xs text-[#121212] placeholder-[#9A9A9A] focus:outline-none sm:w-60 transition-all ${
                searchQuery.trim()
                  ? "border-[#FF6228] ring-2 ring-[#FF6228]/20"
                  : "border-[#CFCFCF] focus:border-[#000000]"
              }`}
            />
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#757575] hover:text-[#121212] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "featured" | "price-asc" | "price-desc")
            }
            aria-label="Urutkan katalog"
            className="font-heading border border-[#CFCFCF] bg-[#FFFFFF] px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[#121212] focus:border-[#000000] focus:outline-none cursor-pointer"
          >
            <option value="featured">Urutkan: Terpopuler</option>
            <option value="price-asc">Harga: Terendah</option>
            <option value="price-desc">Harga: Tertinggi</option>
          </select>
        </div>
      </div>
        );
      })()}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setTalentFilter(null);
              }}
              className={`font-heading px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] transition cursor-pointer ${
                selectedCategory === cat && !talentFilter
                  ? "bg-[#000000] text-[#FDFDFD]"
                  : "border border-[#DDDDDD] bg-[#FFFFFF] text-[#121212] hover:border-[#000000]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <span className="font-heading text-xs font-semibold uppercase tracking-wider text-[#757575]">
          Menampilkan {filteredVideos.length} dari {videos.length} tayangan
        </span>
      </div>

      {unownedVideos.length >= 3 && (
        <div className="mt-7 overflow-hidden border border-[#1A1A1A] bg-[#111111] text-[#FDFDFD] shadow-[0_12px_30px_rgba(0,0,0,0.12)]">
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-4">
              <div className="hidden h-12 w-12 shrink-0 items-center justify-center bg-[#FF6228] text-white sm:flex">
                <Tag className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading bg-[#FF6228] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                    HEMAT 20% · ALL-ACCESS BUNDLE
                  </span>
                  <span className="font-mono text-[11px] text-[#9A9A9A]">
                    {unownedVideos.length} Show Lengkap · Akses Seumur Hidup
                  </span>
                </div>
                <h3 className="font-heading mt-1.5 text-lg font-bold uppercase text-white sm:text-2xl">
                  BORONG SEMUA SPECIAL SHOW HAHAHA CORP SEKALIGUS
                </h3>
                <p className="mt-1 text-xs text-[#C4C4C4]">
                  Daripada beli satuan, hemat{" "}
                  <strong className="text-[#FF6228]">
                    {formatIdr(allAccessPricing.discountIdr)}
                  </strong>{" "}
                  langsung saat checkout semua tayangan yang belum kamu miliki.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-row items-center justify-between gap-4 border-t border-white/10 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
              <div className="sm:text-right">
                <p className="text-xs text-[#9A9A9A] line-through">
                  {formatIdr(allAccessPricing.subtotalIdr)}
                </p>
                <p className="font-heading text-2xl font-bold text-[#FDFDFD]">
                  {formatIdr(allAccessPricing.finalTotalIdr)}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  addManyToCart(unownedVideos.map((v) => v.id))
                }
                className="font-heading inline-flex items-center gap-2 bg-[#FDFDFD] px-5 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#060606] transition hover:bg-[#FF6228] hover:text-white cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Pilih Semua Show</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {searchQuery.trim() && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border border-[#FF6228]/50 bg-[#FFFFFF] px-4 py-2.5 text-xs shadow-sm">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full bg-[#FF6228] ${
                isSearchingPulse ? "animate-ping" : ""
              }`}
            />
            <span>
              Hasil pencarian untuk{" "}
              <strong className="font-heading uppercase text-[#121212]">
                &ldquo;{searchQuery.trim()}&rdquo;
              </strong>
              : <strong>{filteredVideos.length}</strong> video ditemukan
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="font-heading font-bold uppercase text-[#FF6228] hover:underline cursor-pointer"
          >
            Hapus Pencarian ✕
          </button>
        </div>
      )}

      {talentFilter && (
        <div className="mt-5 flex items-center justify-between border border-[#121212] bg-[#FFFFFF] px-4 py-2.5 text-xs">
          <span>
            Menampilkan tayangan terkait{" "}
            <strong className="font-heading uppercase">{talentFilter}</strong> (
            {filteredVideos.length} hasil)
          </span>
          <button
            onClick={() => setTalentFilter(null)}
            className="font-heading font-bold uppercase text-[#FF6228] hover:underline cursor-pointer"
          >
            Reset Filter ✕
          </button>
        </div>
      )}

      {error && (
        <div className="mt-6 border border-red-400 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {filteredVideos.length === 0 ? (
        <div className="mt-8 border border-[#DDDDDD] bg-[#FFFFFF] px-6 py-14 text-center">
          <Search className="mx-auto h-7 w-7 text-[#9A9A9A]" />
          <p className="font-heading mt-3 text-sm font-bold uppercase text-[#121212]">
            Tidak ada tayangan yang cocok
          </p>
          <p className="mt-1 text-xs text-[#646463]">
            Coba kata kunci lain atau reset filter yang sedang aktif.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("All");
              setTalentFilter(null);
            }}
            className="font-heading mt-4 bg-[#000000] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FF6228] cursor-pointer"
          >
            Tampilkan Semua Video
          </button>
        </div>
      ) : (
      <div
        className={`mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3 transition-opacity duration-200 ${
          isSearchingPulse ? "opacity-60" : "opacity-100"
        }`}
      >
        {filteredVideos.map((video, idx) => {
          const isOwned = ownedVideoIds.includes(video.id);
          const isSelected = cartIds.includes(video.id) && !isOwned;
          const merch = getMerchMeta(idx);
          const anchorPrice = Math.round((video.priceIdr * merch.anchorMult) / 1000) * 1000;
          const shortUrl = `/v/${video.shortCode || video.slug}`;

          return (
            <article
              key={video.id}
              className={`group flex flex-col overflow-hidden border bg-[#FFFFFF] transition duration-300 hover:-translate-y-1 ${
                isSelected
                  ? "border-[#000000] shadow-[0_14px_34px_rgba(0,0,0,0.16)]"
                  : "border-[#EEEEEE] hover:border-[#121212] hover:shadow-[0_12px_28px_rgba(0,0,0,0.08)]"
              }`}
            >
              <div className="flex items-center justify-between bg-[#1A1A1A] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#FDFDFD]">
                <span className="font-heading">{video.category}</span>
                <div className="flex items-center gap-2">
                  {video.badge && (
                    <span className="text-[#FF6228]">{video.badge}</span>
                  )}
                  {isOwned && (
                    <span className="bg-[#FDFDFD] px-1.5 py-0.5 text-[10px] font-bold text-[#000000]">
                      OWNED
                    </span>
                  )}
                </div>
              </div>

              <div className="relative aspect-square overflow-hidden bg-[#111111]">
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />

                {video.youtubeId && (
                  <button
                    type="button"
                    onClick={() => openTeaserPreview(video)}
                    className="absolute inset-0 flex flex-col items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/55 group-hover:opacity-100 cursor-pointer"
                  >
                    <span className="flex h-14 w-14 items-center justify-center bg-[#FDFDFD] text-[#060606] shadow-xl transition group-hover:scale-105">
                      <Play className="h-6 w-6 fill-current pl-0.5" />
                    </span>
                    <span className="font-heading mt-3 bg-[#111111]/90 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#FDFDFD]">
                      Preview Teaser
                    </span>
                  </button>
                )}

                {isSelected && (
                  <div className="font-heading absolute left-3 top-3 flex items-center gap-1 bg-[#FF6228] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                    <Check className="h-3.5 w-3.5" />
                    <span>In Bundle</span>
                  </div>
                )}

                {video.youtubeId && (
                  <button
                    type="button"
                    onClick={() => openTeaserPreview(video)}
                    className="font-heading absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-[#000000]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FDFDFD] backdrop-blur-sm transition hover:bg-[#FF6228] cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Teaser</span>
                  </button>
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#757575]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#121212]">
                    <Star className="h-3.5 w-3.5 fill-[#FF6228] text-[#FF6228]" />
                    {merch.rating}
                    <span className="font-normal text-[#757575]">
                      ({merch.viewers})
                    </span>
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDuration(video.durationSec)}
                    </span>
                    <span className="flex items-center gap-1">
                      <HardDrive className="h-3 w-3" />
                      {formatFileSize(video.fileSizeMb)}
                    </span>
                  </div>
                </div>

                <Link
                  href={shortUrl}
                  className="font-heading mt-3 text-xl font-bold uppercase leading-tight text-[#121212] transition hover:text-[#FF6228]"
                >
                  {video.title}
                </Link>
                <p className="mt-1.5 text-sm leading-relaxed text-[#646463] line-clamp-2">
                  {video.subtitle}
                </p>

                <div className="mt-auto pt-5 flex items-end justify-between gap-3 border-t border-[#EEEEEE]">
                  <div>
                    <p className="text-[11px] text-[#9A9A9A] line-through">
                      {formatIdr(anchorPrice)}
                    </p>
                    <p className="font-heading text-xl font-bold text-[#060606]">
                      {formatIdr(video.priceIdr)}
                    </p>
                  </div>

                  {isOwned ? (
                    <Link
                      href={`/watch/${video.id}`}
                      className="font-heading flex items-center gap-1.5 bg-[#000000] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#FDFDFD] transition hover:bg-[#292929]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Watch</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={shortUrl}
                        className="font-heading border border-[#DDDDDD] px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#121212] transition hover:border-[#000000]"
                      >
                        Detail
                      </Link>
                      <button
                        onClick={() => toggleCartItem(video.id)}
                        className={`font-heading flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.08em] transition cursor-pointer ${
                          isSelected
                            ? "bg-[#FF6228] text-white hover:bg-[#e5531f]"
                            : "bg-[#111111] text-[#FDFDFD] hover:bg-[#000000]"
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Dipilih</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            <span>Pilih</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      )}

      <TalentShowcaseGrid
        talentFilter={talentFilter}
        onSelectTalent={(key) => {
          setTalentFilter(key);
          if (!key) setSelectedCategory("All");
        }}
      />

      <ContactUsSection contactSettings={contactSettings} user={user} />

      {selectedVideos.length > 0 && !cartOpen && (
        <button
          id="checkout-bar"
          type="button"
          onClick={() => setCartOpen(true)}
          className="fixed bottom-4 right-4 z-40 flex items-center gap-3 border border-[#FF6228] bg-[#111111] px-4 py-3 text-[#FDFDFD] shadow-[0_16px_40px_rgba(0,0,0,0.55)] transition hover:bg-[#1A1A1A] cursor-pointer"
        >
          <div className="relative flex h-9 w-9 items-center justify-center bg-[#FF6228] text-white">
            <ShoppingBag className="h-4 w-4" />
            <span className="font-heading absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center bg-[#FDFDFD] text-[10px] font-bold text-[#000000]">
              {selectedVideos.length}
            </span>
          </div>
          <div className="text-left">
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-white">
              {selectedVideos.length} Video di Cart
            </p>
            <p className="text-[11px] text-[#C4C4C4]">
              <strong className="text-white">
                {formatIdr(effectivePricing.finalTotalIdr)}
              </strong>
              {effectivePricing.discountPercent > 0
                ? ` · -${effectivePricing.discountPercent}%`
                : selectedVideos.length === 1
                ? " · +1 hemat 10%"
                : ""}
            </p>
          </div>
          <span className="font-heading ml-1 bg-[#FDFDFD] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#060606]">
            Buka ↑
          </span>
        </button>
      )}

      {selectedVideos.length > 0 && cartOpen && (
        <div
          id="checkout-bar"
          className="fixed inset-x-3 bottom-3 z-40 border border-white/20 bg-[#111111] text-[#FDFDFD] shadow-[0_24px_60px_rgba(0,0,0,0.7)] sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[440px]"
        >
          <div className="flex items-center justify-between border-b border-white/10 bg-[#0A0A0A] px-4 py-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-[#FF6228]" />
              <span className="font-heading text-xs font-bold uppercase tracking-wider text-white">
                Keranjang Vault ({selectedVideos.length} Video · {formatFileSize(totalMb)})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCartOpen(false)}
              aria-label="Minimize cart"
              className="inline-flex items-center gap-1 border border-white/20 px-2 py-1 text-[10px] font-bold uppercase text-[#C4C4C4] hover:border-white hover:text-white cursor-pointer"
            >
              <span>Minimize</span>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {paymentNotice && (
            <div className="flex items-start justify-between gap-2 border-b border-red-500/30 bg-red-950/70 px-4 py-2.5 text-xs text-red-100">
              <span>
                {paymentNotice.status === "expired"
                  ? `Pembayaran untuk order ${paymentNotice.orderCode || ""} sudah kedaluwarsa. Video kamu sudah dikembalikan ke keranjang — silakan checkout ulang.`
                  : `Pembayaran untuk order ${paymentNotice.orderCode || ""} gagal atau dibatalkan. Video kamu sudah dikembalikan ke keranjang — silakan coba lagi.`}
              </span>
              <button
                type="button"
                onClick={() => setPaymentNotice(null)}
                aria-label="Tutup notifikasi"
                className="shrink-0 text-red-200 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#1A1A1A] px-4 py-2 text-[11px]">
            <span className="font-heading font-bold uppercase tracking-wider text-[#FDFDFD]">
              {selectedVideos.length === 1
                ? "💡 Tambah 1 video lagi untuk hemat 10% otomatis!"
                : selectedVideos.length === 2
                ? "🔥 BUNDLE 10% AKTIF! Tambah 1 video lagi untuk hemat 20%!"
                : "🎉 MAX BUNDLE 20% OFF AKTIF — Hemat " +
                  formatIdr(cartPricing.discountIdr) +
                  "!"}
            </span>
            <div className="flex items-center gap-1">
              <span
                className={`h-1.5 w-6 ${
                  selectedVideos.length >= 1 ? "bg-[#FF6228]" : "bg-white/20"
                }`}
              />
              <span
                className={`h-1.5 w-6 ${
                  selectedVideos.length >= 2 ? "bg-[#FF6228]" : "bg-white/20"
                }`}
              />
              <span
                className={`h-1.5 w-6 ${
                  selectedVideos.length >= 3 ? "bg-emerald-400" : "bg-white/20"
                }`}
              />
            </div>
          </div>

          <div className="max-h-44 divide-y divide-white/10 overflow-y-auto px-4">
            {selectedVideos.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src={v.thumbnailUrl}
                    alt={v.title}
                    className="h-10 w-10 shrink-0 border border-white/15 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="font-heading truncate text-xs font-bold uppercase text-white">
                      {v.title}
                    </p>
                    <p className="text-[11px] text-[#9A9A9A]">
                      {formatIdr(v.priceIdr)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCart(v.id)}
                  title="Hapus dari cart"
                  className="p-1 text-[#9A9A9A] hover:text-red-400 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-3 border-t border-white/15 bg-[#0E0E0E] p-4">
            <div className="flex items-center border border-white/25 bg-black/60">
              <input
                type="text"
                value={referralInput}
                onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                placeholder="Kode Referral (ERNEST15)"
                className="w-full bg-transparent px-3 py-2 font-mono text-[11px] uppercase text-white placeholder-[#757575] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setAppliedReferralCode(referralInput.trim())}
                className="font-heading shrink-0 bg-white/15 px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#FF6228] cursor-pointer"
              >
                Apply
              </button>
            </div>
            {effectivePricing.promoError && (
              <p className="text-[11px] text-red-400">
                {effectivePricing.promoError}
              </p>
            )}

            <div className="flex items-center justify-between">
              <span className="text-xs text-[#9A9A9A]">Total Pembayaran</span>
              <div className="flex items-center gap-2">
                {effectivePricing.discountPercent > 0 && (
                  <span className="text-xs text-[#9A9A9A] line-through">
                    {formatIdr(effectivePricing.subtotalIdr)}
                  </span>
                )}
                <strong className="font-heading text-lg text-white">
                  {formatIdr(effectivePricing.finalTotalIdr)}
                </strong>
                {effectivePricing.discountPercent > 0 && (
                  <span className="bg-[#FF6228] px-1.5 py-0.5 font-heading text-[10px] font-bold uppercase text-white">
                    -{effectivePricing.discountPercent}%
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  clearCart();
                  setReferralInput("");
                  setAppliedReferralCode("");
                }}
                disabled={checkingOut}
                className="font-heading flex items-center gap-1.5 border border-white/25 px-3.5 py-3 text-xs font-bold uppercase tracking-wider text-[#C4C4C4] transition hover:border-white hover:text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>

              <button
                onClick={handleCheckout}
                disabled={checkingOut}
                className="font-heading flex flex-1 items-center justify-center gap-2 bg-[#FDFDFD] px-5 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#060606] transition hover:bg-[#E5E5E5] disabled:opacity-60 cursor-pointer"
              >
                {user ? (
                  <>
                    <CreditCard className="h-4 w-4" />
                    <span>
                      {checkingOut ? "PREPARING..." : "PROCEED TO PAYMENT"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>SIGN IN TO CHECKOUT</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <PromoFloatingToast
        video={featuredPromo}
        label={featuredPromoLabel}
        intervalMin={popupPromo?.intervalMin}
        hidden={selectedVideos.length > 0}
        onPreview={setPreviewVideo}
      />

      <TeaserPreviewModal
        video={previewVideo}
        crossSell={crossSellForPreview}
        ownedVideoIds={ownedVideoIds}
        cartIds={cartIds}
        onClose={() => setPreviewVideo(null)}
        onToggleCart={toggleCartItem}
      />
    </section>
  );
}
