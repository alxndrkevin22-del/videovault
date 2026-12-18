"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Flame,
  HardDrive,
  Headset,
  Loader2,
  Lock,
  Mail,
  Maximize2,
  MessageSquare,
  Play,
  Plus,
  Search,
  Send,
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

const HAHAHA_TALENTS = [
  {
    name: "Ernest Prakasa",
    role: "Founder · Comic · Director",
    filterKey: "Ernest",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/ERNEST-2-600x784.png",
  },
  {
    name: "Arie Kriting",
    role: "Stand-Up Comedian",
    filterKey: "Arie Kriting",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/ARIE-2-600x784.png",
  },
  {
    name: "Boah Sartika",
    role: "Stand-Up Comedian",
    filterKey: "Boah Sartika",
    photo: "https://hahahacorp.com/wp-content/uploads/2024/03/BOAH-1-600x784.png",
  },
  {
    name: "Ge Pamungkas",
    role: "Comic · Actor",
    filterKey: "Ge Pamungkas",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/GE-2-600x784.png",
  },
  {
    name: "Ardit Erwandha",
    role: "Comic · Actor",
    filterKey: "Ardit",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/ARDIT_2-600x784.png",
  },
  {
    name: "Bene Dion",
    role: "Writer · Director · Comic",
    filterKey: "Bene",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/BENE-2-600x784.png",
  },
  {
    name: "Priska Baru Segu",
    role: "Stand-Up Comedian",
    filterKey: "Priska",
    photo: "https://hahahacorp.com/wp-content/uploads/2023/10/PRISKA-2-600x784.png",
  },
  {
    name: "Soleh Solihun",
    role: "Comic · Presenter",
    filterKey: "Soleh",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/SOLEH-2-600x784.png",
  },
  {
    name: "Muhadkly Acho",
    role: "Comic · Writer · Director",
    filterKey: "Acho",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/ACHO-2-600x784.png",
  },
  {
    name: "Kristo Immanuel",
    role: "Comic · Impersonator",
    filterKey: "Kristo",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/06/KRISTO-1-600x784.png",
  },
];

// Merchandising metadata to make each card feel alive & high-converting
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
}

export interface CatalogHeaderProps {
  promoPill?: string;
  heading?: string;
  headingAccent?: string;
  subtitle?: string;
  styles?: HomepageStylesConfig;
}

function toWaDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits;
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
  const [promoDismissed, setPromoDismissed] = useState(false);
  const [promoHovered, setPromoHovered] = useState(false);
  const [promoDimmed, setPromoDimmed] = useState(false);
  const [promoEndingSoon, setPromoEndingSoon] = useState(false);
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
  const [liveContact, setLiveContact] = useState<ContactSettingsProps>({
    whatsappName: contactSettings?.whatsappName || "HAHAHA Corp Official WA",
    whatsappNumber: contactSettings?.whatsappNumber || "+62 812-3456-7890",
    emailName: contactSettings?.emailName || "HAHAHA Digital",
    emailAddress: contactSettings?.emailAddress || "onboarding@resend.dev",
    instagramUrl: contactSettings?.instagramUrl || "https://www.instagram.com/hahaha_corp/",
    tiktokUrl: contactSettings?.tiktokUrl || "https://www.tiktok.com/@hahaha_corp",
  });
  const [contactName, setContactName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [contactMsg, setContactMsg] = useState("");
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const contactSectionRef = useRef<HTMLDivElement | null>(null);
  const [isContactInView, setIsContactInView] = useState(false);
  const [talentZoom, setTalentZoom] = useState({ x: 50, y: 50, active: false });

  useEffect(() => {
    const el = contactSectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsContactInView(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (user) {
      setContactName((prev) => prev || user.fullName || "");
      setContactInfo((prev) => prev || user.email || user.phone || "");
    }
  }, [user]);

  useEffect(() => {
    const onSettingsUpdated = (e: Event) => {
      const detail = (e as CustomEvent<Partial<ContactSettingsProps & {
        otpWhatsappSenderName?: string;
        otpWhatsappNumber?: string;
        otpEmailSenderName?: string;
        otpEmailSenderAddress?: string;
      }>>).detail;
      if (!detail) return;
      setLiveContact((prev) => ({
        whatsappName:
          detail.otpWhatsappSenderName || detail.whatsappName || prev.whatsappName,
        whatsappNumber:
          detail.otpWhatsappNumber || detail.whatsappNumber || prev.whatsappNumber,
        emailName:
          detail.otpEmailSenderName || detail.emailName || prev.emailName,
        emailAddress:
          detail.otpEmailSenderAddress || detail.emailAddress || prev.emailAddress,
        instagramUrl: detail.instagramUrl || prev.instagramUrl,
        tiktokUrl: detail.tiktokUrl || prev.tiktokUrl,
      }));
    };
    window.addEventListener("hahaha:site-settings-updated", onSettingsUpdated);
    return () =>
      window.removeEventListener("hahaha:site-settings-updated", onSettingsUpdated);
  }, []);

  const handleSendContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSent(false);
    setContactSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: contactName.trim() || undefined,
          contactInfo: contactInfo.trim(),
          message: contactMsg.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setContactError(data.error || "Gagal mengirim pesan.");
        return;
      }
      setContactSent(true);
      setContactMsg("");
    } catch {
      setContactError("Koneksi terputus saat mengirim pesan.");
    } finally {
      setContactSending(false);
    }
  };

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

  // Live server-evaluated promo preview (Date, Pembelian ke-N, Random User VIP, & Referral Code)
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

  // Brief visual pulse when user searches so they immediately notice live filtering
  useEffect(() => {
    if (!searchQuery.trim()) {
      setIsSearchingPulse(false);
      return;
    }
    setIsSearchingPulse(true);
    const t = setTimeout(() => setIsSearchingPulse(false), 320);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Auto-dismiss floating promo pop-up after 30s; raise opacity to 100% in the last 5s
  useEffect(() => {
    if (!featuredPromo || selectedVideos.length > 0 || promoDismissed) {
      return;
    }
    setPromoEndingSoon(false);
    setPromoDimmed(false);
    const endingTimer = setTimeout(() => {
      setPromoEndingSoon(true);
    }, 25_000);
    const hideTimer = setTimeout(() => {
      setPromoDismissed(true);
    }, 30_000);
    return () => {
      clearTimeout(endingTimer);
      clearTimeout(hideTimer);
    };
  }, [featuredPromo, selectedVideos.length, promoDismissed]);

  // Drop opacity to 60% after 10s if cursor doesn't approach; restore on hover
  useEffect(() => {
    if (!featuredPromo || selectedVideos.length > 0 || promoDismissed) {
      return;
    }
    if (promoHovered) {
      setPromoDimmed(false);
      return;
    }
    const dimTimer = setTimeout(() => {
      setPromoDimmed(true);
    }, 10_000);
    return () => clearTimeout(dimTimer);
  }, [featuredPromo, selectedVideos.length, promoDismissed, promoHovered]);

  // Re-open floating pop-up every N minutes if admin configured a recurrence interval
  useEffect(() => {
    if (!promoDismissed || !popupPromo?.intervalMin || popupPromo.intervalMin <= 0) {
      return;
    }
    const timer = setTimeout(() => {
      setPromoDismissed(false);
    }, popupPromo.intervalMin * 60 * 1000);
    return () => clearTimeout(timer);
  }, [promoDismissed, popupPromo?.intervalMin]);

  const openTeaserPreview = (video: CatalogVideo) => {
    setPreviewVideo(video);
    fetch(`/api/videos/${video.id}/click`, { method: "POST" }).catch(() => {});
  };

  // Cross-sell videos inside the teaser modal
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
      {/* Editorial Section Header */}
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

        {/* Search + Sort Bar */}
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

      {/* Category Filter Pills */}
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

      {/* HIGH-CONVERTING ALL-ACCESS BUNDLE STRIP */}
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

      {/* High-Converting Video Cards Grid */}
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
              {/* Dark #1A1A1A top header strip */}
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

              {/* Official square event poster + Interactive Teaser Preview Overlay */}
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
                {/* Social proof & technical specs */}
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

      {/* Interactive Talent Spotlight Strip (All 10 Talents, Compact Full Grid) */}
      <div className="mt-20 border-t border-[#DDDDDD] pt-14">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-[#FF6228]">
              Eksplorasi Berdasarkan Komika · hahahacorp.com
            </p>
            <h3 className="font-heading mt-1 text-2xl font-bold uppercase text-[#121212] sm:text-4xl">
              TALENT{" "}
              <span className="font-normal italic text-[#757575]">
                HAHAHA CORP
              </span>
            </h3>
          </div>
          <a
            href="https://hahahacorp.com/talents/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-heading inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#121212] underline underline-offset-4 hover:text-[#FF6228]"
          >
            <span>Lihat Semua Talent</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {HAHAHA_TALENTS.map((talent) => {
            const active =
              talentFilter === talent.filterKey && Boolean(talent.filterKey);
            return (
              <button
                key={talent.name}
                type="button"
                onClick={() => {
                  if (!talent.filterKey) {
                    setTalentFilter(null);
                    setSelectedCategory("All");
                    return;
                  }
                  setTalentFilter((prev) =>
                    prev === talent.filterKey ? null : talent.filterKey
                  );
                  document
                    .getElementById("catalog")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`group flex flex-col overflow-hidden border text-left transition duration-300 hover:-translate-y-1 cursor-pointer ${
                  active
                    ? "border-[#FF6228] bg-[#111111] text-white"
                    : "border-[#1A1A1A] bg-[#111111] text-[#FDFDFD]"
                }`}
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-b from-[#2A2A2A] to-[#0A0A0A]">
                  <img
                    src={talent.photo}
                    alt={talent.name}
                    className="h-full w-full object-cover object-top grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0"
                  />
                </div>
                <div className="flex items-center justify-between gap-1.5 bg-[#000000] px-2.5 py-2">
                  <div className="min-w-0">
                    <p className="font-heading truncate text-[11px] font-bold uppercase leading-tight text-[#FDFDFD]">
                      {talent.name}
                    </p>
                    <p className="mt-0.5 text-[9px] text-[#9A9A9A] line-clamp-1">
                      {talent.role}
                    </p>
                  </div>
                  <ArrowRight className="h-3 w-3 shrink-0 text-[#FF6228] transition group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}

          {(HAHAHA_TALENTS.length % 5 === 4 || HAHAHA_TALENTS.length % 2 === 1) && (
            <div className="flex flex-col items-center justify-center border border-dashed border-[#333333] bg-[#0B0B0B] p-4 text-center text-[#FDFDFD]">
              <Sparkles className="h-6 w-6 text-[#FF6228]" />
              <p className="font-heading mt-2 text-xs font-bold uppercase tracking-[0.14em] text-white">
                WHO&apos;S NEXT?
              </p>
              <p className="mt-1 text-[10px] text-[#9A9A9A]">
                Talenta baru HAHAHA Corp segera hadir
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Asymmetric Bento Showcase with Official ALL-TALENT Photo */}
      <div className="mt-16 grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col overflow-hidden border border-[#1A1A1A] bg-[#000000] lg:col-span-7">
          <div
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.max(
                0,
                Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)
              );
              const y = Math.max(
                0,
                Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)
              );
              setTalentZoom({ x, y, active: true });
            }}
            onMouseLeave={() =>
              setTalentZoom({ x: 50, y: 50, active: false })
            }
            className="relative flex min-h-[260px] flex-1 cursor-zoom-in items-center justify-center overflow-hidden bg-[#000000] sm:min-h-[320px]"
          >
            <img
              src="https://hahahacorp.com/wp-content/uploads/2026/01/ALL-TALENT-1024x563.png"
              alt="HAHAHA Corp All Talent"
              style={{
                transformOrigin: `${talentZoom.x}% ${talentZoom.y}%`,
                transform: talentZoom.active ? "scale(1.55)" : "scale(1)",
              }}
              className="h-full w-full object-contain transition-transform duration-300 ease-out will-change-transform"
            />
          </div>
          <div className="border-t border-white/10 bg-[#0A0A0A] p-6 text-[#FDFDFD]">
            <p className="font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF6228]">
              PT Tawa Tiada Tara
            </p>
            <h4 className="font-heading mt-1 text-2xl font-bold uppercase leading-tight sm:text-3xl">
              BUKAN HANYA LUCU, TAPI JUGA BERINTEGRITAS.
            </h4>
            <p className="mt-2 max-w-lg text-xs leading-relaxed text-[#C4C4C4]">
              Setiap pembelian di HAHAHA Digital mendukung langsung komika dan
              produksi stand-up comedy original Indonesia.
            </p>
          </div>
        </div>

        <div
          id="contact-us"
          ref={contactSectionRef}
          className="grid scroll-mt-24 gap-5 lg:col-span-5"
        >
          {/* 01 / CONTACT US — Simple Chatbox to Admin Inbox */}
          <div className="border border-[#EEEEEE] bg-[#FFFFFF] p-6 transition hover:border-[#121212]">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center bg-[#111111] text-[#FDFDFD]">
                <MessageSquare className="h-5 w-5" />
              </div>
              <span className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#757575]">
                01 / CONTACT US
              </span>
            </div>
            <h4 className="font-heading mt-4 text-lg font-bold uppercase text-[#121212]">
              Kirim Pesan ke Tim Kami
            </h4>
            <p className="mt-1 text-xs text-[#646463]">
              Ada pertanyaan soal pembelian, akses video, atau kerja sama? Pesanmu langsung masuk ke tim HAHAHA Corp.
            </p>

            <form onSubmit={handleSendContact} className="mt-4 space-y-2.5">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  maxLength={80}
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Nama (Opsional)"
                  className="w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="Email / No. HP (WA) *"
                  className="w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                />
              </div>
              <textarea
                rows={2}
                required
                maxLength={2000}
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                placeholder="Tulis pesan kamu di sini..."
                className="w-full resize-none border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
              />

              {contactError && (
                <p className="border border-red-300 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-800">
                  {contactError}
                </p>
              )}

              {contactSent && (
                <div className="flex items-center gap-2 border border-emerald-400/60 bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-900">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span>
                    Pesan terkirim ke tim HAHAHA Corp! Kami akan segera menghubungi kamu.
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={contactSending}
                className="font-heading flex w-full items-center justify-center gap-2 bg-[#000000] py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#FF6228] disabled:opacity-60 cursor-pointer"
              >
                {contactSending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{contactSending ? "MENGIRIM..." : "KIRIM PESAN"}</span>
              </button>
            </form>
          </div>

          {/* 02 / OFFICIAL CHANNELS — WhatsApp & Gmail Direct Links */}
          <div className="border border-[#1A1A1A] bg-[#111111] p-6 text-[#FDFDFD]">
            <div className="flex items-center justify-between">
              <span className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF6228]">
                02 / OFFICIAL CHANNELS
              </span>
              <span className="font-heading text-[10px] uppercase tracking-wider text-[#9A9A9A]">
                FAST RESPONSE
              </span>
            </div>
            <h4 className="font-heading mt-3 text-lg font-bold uppercase text-white">
              Hubungi Langsung
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-[#C4C4C4]">
              Butuh respon cepat? Chat langsung via WhatsApp atau kirim email lewat Gmail.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <a
                href={`https://wa.me/${toWaDigits(liveContact.whatsappNumber)}?text=${encodeURIComponent("Halo tim HAHAHA Digital, saya mau tanya seputar video vault.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between border border-white/15 bg-[#1A1A1A] p-3.5 transition hover:border-[#25D366] hover:bg-[#1E2A22]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center bg-[#25D366] text-black">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4 fill-current"
                      aria-hidden="true"
                    >
                      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .16 5.33.16 11.9c0 2.1.55 4.15 1.59 5.96L0 24l6.31-1.65a11.86 11.86 0 0 0 5.75 1.47h.01c6.57 0 11.9-5.33 11.9-11.9 0-3.18-1.24-6.17-3.45-8.44Zm-8.46 18.32h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.85 9.85 0 0 1-1.51-5.27c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.46-4.44 9.9-9.9 9.9Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
                    </svg>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#9A9A9A] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#25D366]" />
                </div>
                <div className="mt-3">
                  <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#9A9A9A]">
                    WhatsApp Official
                  </p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-white">
                    {liveContact.whatsappNumber}
                  </p>
                </div>
              </a>

              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(liveContact.emailAddress)}&su=${encodeURIComponent("Pertanyaan — HAHAHA Digital")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between border border-white/15 bg-[#1A1A1A] p-3.5 transition hover:border-[#FF6228] hover:bg-[#241814]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center bg-[#FF6228] text-white">
                    <Mail className="h-4 w-4" />
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#9A9A9A] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6228]" />
                </div>
                <div className="mt-3">
                  <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#9A9A9A]">
                    Email / Gmail
                  </p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-white">
                    {liveContact.emailAddress}
                  </p>
                </div>
              </a>
            </div>

            <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A9A9A]">
                Social Media
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={liveContact.instagramUrl || "https://www.instagram.com/hahaha_corp/"}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram Official HAHAHA Corp"
                  title="Instagram @hahaha_corp"
                  className="flex h-8 w-8 items-center justify-center border border-white/15 bg-[#1A1A1A] text-white transition hover:border-[#E1306C] hover:bg-gradient-to-tr hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF]"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                    <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5Zm9.65 1.45a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z" />
                  </svg>
                </a>
                <a
                  href={liveContact.tiktokUrl || "https://www.tiktok.com/@hahaha_corp"}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok Official HAHAHA Corp"
                  title="TikTok @hahaha_corp"
                  className="flex h-8 w-8 items-center justify-center border border-white/15 bg-[#1A1A1A] text-white transition hover:border-[#00F2EA] hover:bg-[#000000] hover:text-[#00F2EA]"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.26 8.26 0 0 0 4.76 1.5v-3.4a4.85 4.85 0 0 1-1-.22Z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
        );
      })()}

      {/* FLOATING CUSTOMER SERVICE BUTTON (Bottom-Left, 50% opacity icon-only until hovered) */}
      <button
        type="button"
        onClick={() =>
          contactSectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          })
        }
        aria-label="Customer Service — Hubungi HAHAHA Corp"
        className={`group fixed bottom-4 left-4 z-30 flex items-center border border-white/20 bg-[#111111] p-2 text-[#FDFDFD] shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all duration-300 hover:border-[#FF6228] hover:bg-[#1A1A1A] sm:bottom-5 sm:left-5 cursor-pointer ${
          isContactInView
            ? "pointer-events-none translate-y-3 opacity-0"
            : "translate-y-0 opacity-50 hover:opacity-100"
        }`}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#FF6228] text-white">
          <Headset className="h-4 w-4" />
        </span>
        <span className="font-heading max-w-0 overflow-hidden whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.12em] text-white opacity-0 transition-all duration-300 group-hover:ml-2.5 group-hover:mr-1.5 group-hover:max-w-[140px] group-hover:opacity-100">
          Customer Service
        </span>
      </button>

      {/* FLOATING CART WINDOW (Minimized Pill OR Expanded Window) */}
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
          {/* Floating Window Header */}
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

          {/* Live Tiered Bundle Progress Incentive Banner */}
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

          {/* Selected Videos List */}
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

          {/* Referral, Total & Checkout Actions */}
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

      {/* Floating Featured Release Toast (when cart is empty; full bouncing + 60% opacity after 10s idle) */}
      {featuredPromo && selectedVideos.length === 0 && !promoDismissed && (() => {
        const isFullOpacity = promoHovered || promoEndingSoon || !promoDimmed;
        return (
        <div
          onMouseEnter={() => setPromoHovered(true)}
          onMouseLeave={() => setPromoHovered(false)}
          className={`animate-promo-bounce fixed bottom-5 right-5 z-30 hidden w-80 border border-[#FF6228] bg-[#111111] p-3.5 text-[#FDFDFD] shadow-2xl transition-opacity duration-500 sm:block ${
            isFullOpacity ? "opacity-100" : "opacity-60"
          }`}
        >
          <div className="flex items-start gap-3">
            <img
              src={featuredPromo.thumbnailUrl}
              alt={featuredPromo.title}
              className="h-14 w-14 shrink-0 border border-white/15 object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-heading inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF6228]">
                  <Sparkles className="h-3 w-3" />
                  {featuredPromoLabel}
                </span>
                <button
                  onClick={() => setPromoDismissed(true)}
                  className="text-[#9A9A9A] hover:text-white cursor-pointer"
                  aria-label="Dismiss promo"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="font-heading mt-0.5 truncate text-xs font-bold uppercase text-white">
                {featuredPromo.title}
              </p>
              <div className="mt-2 flex items-center gap-2">
                {featuredPromo.youtubeId && (
                  <button
                    type="button"
                    onClick={() => setPreviewVideo(featuredPromo)}
                    className="font-heading inline-flex items-center gap-1 bg-[#FDFDFD] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#060606] hover:bg-[#E5E5E5] cursor-pointer"
                  >
                    <Play className="h-2.5 w-2.5 fill-current" />
                    <span>Teaser</span>
                  </button>
                )}
                <Link
                  href={`/v/${featuredPromo.shortCode || featuredPromo.slug}`}
                  className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#C4C4C4] underline underline-offset-4 hover:text-white"
                >
                  Lihat Detail →
                </Link>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Interactive Teaser Preview Modal with Cross-Sell */}
      {previewVideo && (
        <div
          onClick={() => setPreviewVideo(null)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/90 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl border border-white/20 bg-[#111111] text-[#FDFDFD] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5">
              <div>
                <p className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF6228]">
                  Official Teaser Preview · {previewVideo.category}
                </p>
                <h3 className="font-heading text-base font-bold uppercase text-white">
                  {previewVideo.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                className="p-1.5 text-[#C4C4C4] hover:text-white cursor-pointer"
                aria-label="Close teaser"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="aspect-video w-full bg-black">
              {previewVideo.youtubeId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${previewVideo.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                  title={previewVideo.title}
                  allow="autoplay; encrypted-media; fullscreen"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-[#9A9A9A]">
                  Teaser belum tersedia.
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 p-5">
              <div>
                <p className="text-xs text-[#9A9A9A]">
                  {formatDuration(previewVideo.durationSec)} ·{" "}
                  {formatFileSize(previewVideo.fileSizeMb)} ·{" "}
                  {previewVideo.resolution}
                </p>
                <p className="font-heading mt-0.5 text-xl font-bold text-white">
                  {formatIdr(previewVideo.priceIdr)}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                {ownedVideoIds.includes(previewVideo.id) ? (
                  <Link
                    href={`/watch/${previewVideo.id}`}
                    className="font-heading inline-flex items-center gap-2 bg-[#FDFDFD] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#060606] hover:bg-[#E5E5E5]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Watch Fullscreen</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!cartIds.includes(previewVideo.id)) {
                        toggleCartItem(previewVideo.id);
                      }
                      setPreviewVideo(null);
                    }}
                    className="font-heading inline-flex items-center gap-2 bg-[#FF6228] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-white hover:bg-[#e5531f] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {cartIds.includes(previewVideo.id)
                        ? "Sudah di Keranjang"
                        : "Pilih & Buka Full Show"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Cross-sell inside modal so shoppers discover more shows */}
            {crossSellForPreview.length > 0 && (
              <div className="border-t border-white/10 bg-[#0A0A0A] px-5 py-4">
                <p className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A9A9A]">
                  Sering Ditonton Bersama · Tambah Untuk Hemat Bundle 10%–20%
                </p>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  {crossSellForPreview.map((item) => {
                    const inCart = cartIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 border border-white/10 bg-[#141414] p-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="h-10 w-10 shrink-0 object-cover"
                          />
                          <div className="min-w-0">
                            <p className="font-heading truncate text-xs font-bold uppercase text-white">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#FF6228]">
                              {formatIdr(item.priceIdr)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCartItem(item.id)}
                          className={`font-heading shrink-0 px-2.5 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                            inCart
                              ? "bg-[#FF6228] text-white"
                              : "bg-[#FDFDFD] text-[#060606] hover:bg-[#E5E5E5]"
                          }`}
                        >
                          {inCart ? "✓ Added" : "+ Add"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
