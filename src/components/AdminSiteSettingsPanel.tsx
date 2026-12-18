"use client";

import { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Film,
  Loader2,
  Mail,
  Music2,
  Phone,
  Play,
  RefreshCw,
  Save,
  Upload,
} from "lucide-react";
import {
  DEFAULT_HOMEPAGE_STYLES,
  getFontClass,
  parseHomepageStyles,
  type HomepageStylesConfig,
  type TextStyleConfig,
} from "@/lib/site-settings";
import { StyleToolbar } from "@/components/admin/StyleToolbar";
import { extractYouTubeId } from "@/lib/youtube";

interface SiteSettingsForm {
  bgmEnabled: boolean;
  bgmAutoplay: boolean;
  bgmCaption: string;
  bgmTitle: string;
  bgmAudioUrl: string;
  bgmLogoUrl: string;
  otpEmailSenderName: string;
  otpEmailSenderAddress: string;
  otpWhatsappSenderName: string;
  otpWhatsappNumber: string;
  heroVideoUrl: string;
  marqueeItems: string;
  catalogPromoPill: string;
  catalogHeading: string;
  catalogSubtitle: string;
  instagramUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
}

const DEFAULT_MARQUEE_TEXT = [
  "HAHAHA DIGITAL VAULT",
  "STAND-UP COMEDY SPECIALS",
  "ERNEST PRAKASA",
  "ARIE KRITING",
  "BOAH SARTIKA",
  "PRISKA BARU SEGU",
  "GE PAMUNGKAS",
  "SOLEH SOLIHUN",
  "OPEN MIC EKSKLUSIF",
].join("\n");

const DEFAULT_FORM: SiteSettingsForm = {
  bgmEnabled: false,
  bgmAutoplay: true,
  bgmCaption: "TONTON PULKAM SEKARANG DI BIOSKOP TERDEKAT",
  bgmTitle: "Pulo Samosir — Axelo Nababan (OST Pulang Kampung)",
  bgmAudioUrl:
    "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/54/c6/2a/54c62aa0-7562-75f5-54ac-6b3375e7df97/mzaf_13350326652603089935.plus.aac.p.m4a",
  bgmLogoUrl:
    "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/6a/d4/d7/6ad4d7b6-891f-def3-7171-d8ca997136fd/26UM1IM46598.rgb.jpg/300x300bb.jpg",
  otpEmailSenderName: "HAHAHA Digital",
  otpEmailSenderAddress: "onboarding@resend.dev",
  otpWhatsappSenderName: "HAHAHA Corp Official WA",
  otpWhatsappNumber: "+62 812-3456-7890",
  heroVideoUrl: "",
  marqueeItems: DEFAULT_MARQUEE_TEXT,
  catalogPromoPill: "Beli 2 Hemat 10% · Beli 3+ Hemat 20% Otomatis",
  catalogHeading: "YANG SERU-SERU",
  catalogSubtitle:
    "Tonton teaser langsung sebelum beli. Gabungkan beberapa special show sekaligus untuk potongan bundle otomatis di checkout.",
  instagramUrl: "https://www.instagram.com/hahaha_corp/",
  tiktokUrl: "https://www.tiktok.com/@hahaha_corp",
  youtubeUrl: "https://www.youtube.com/@hahaha_tv",
};

export function AdminSiteSettingsPanel({
  canEdit,
  section = "all",
}: {
  canEdit: boolean;
  section?: "all" | "promo" | "contact";
}) {
  const showPromo = section === "all" || section === "promo";
  const showContact = section === "all" || section === "contact";
  const [form, setForm] = useState<SiteSettingsForm>(DEFAULT_FORM);
  const formRef = useRef<SiteSettingsForm>(DEFAULT_FORM);
  useEffect(() => {
    formRef.current = form;
  }, [form]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingNavbar, setSyncingNavbar] = useState<"idle" | "syncing" | "done">("idle");
  const [togglingBgm, setTogglingBgm] = useState(false);
  const [togglingAutoplay, setTogglingAutoplay] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [minimizedPromo, setMinimizedPromo] = useState(true);
  const [minimizedHomepage, setMinimizedHomepage] = useState(true);
  const [minimizedContact, setMinimizedContact] = useState(true);
  const [styles, setStyles] = useState<HomepageStylesConfig>(DEFAULT_HOMEPAGE_STYLES);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) {
          const parsedStyles = parseHomepageStyles(d.settings.homepageStyles);
          const isLegacyHeading =
            !d.settings.homepageStyles &&
            d.settings.catalogHeading === "YANG SERU-SERU DI DIGITAL VAULT";
          setStyles(parsedStyles);
          setForm({
            bgmEnabled: Boolean(d.settings.bgmEnabled),
            bgmAutoplay:
              d.settings.bgmAutoplay !== undefined
                ? Boolean(d.settings.bgmAutoplay)
                : true,
            bgmCaption: d.settings.bgmCaption || DEFAULT_FORM.bgmCaption,
            bgmTitle: d.settings.bgmTitle || DEFAULT_FORM.bgmTitle,
            bgmAudioUrl: d.settings.bgmAudioUrl || "",
            bgmLogoUrl: d.settings.bgmLogoUrl || "",
            otpEmailSenderName:
              d.settings.otpEmailSenderName || DEFAULT_FORM.otpEmailSenderName,
            otpEmailSenderAddress:
              d.settings.otpEmailSenderAddress ||
              DEFAULT_FORM.otpEmailSenderAddress,
            otpWhatsappSenderName:
              d.settings.otpWhatsappSenderName ||
              DEFAULT_FORM.otpWhatsappSenderName,
            otpWhatsappNumber:
              d.settings.otpWhatsappNumber || DEFAULT_FORM.otpWhatsappNumber,
            heroVideoUrl: d.settings.heroVideoUrl || "",
            marqueeItems: d.settings.marqueeItems || DEFAULT_MARQUEE_TEXT,
            catalogPromoPill:
              d.settings.catalogPromoPill || DEFAULT_FORM.catalogPromoPill,
            catalogHeading: isLegacyHeading
              ? "YANG SERU-SERU"
              : d.settings.catalogHeading || DEFAULT_FORM.catalogHeading,
            catalogSubtitle:
              d.settings.catalogSubtitle || DEFAULT_FORM.catalogSubtitle,
            instagramUrl:
              d.settings.instagramUrl || DEFAULT_FORM.instagramUrl,
            tiktokUrl: d.settings.tiktokUrl || DEFAULT_FORM.tiktokUrl,
            youtubeUrl: d.settings.youtubeUrl || DEFAULT_FORM.youtubeUrl,
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleUploadFile = async (
    file: File,
    kind: "audio" | "logo"
  ) => {
    setError(null);
    setSuccess(null);
    if (kind === "audio") setUploadingAudio(true);
    else setUploadingLogo(true);

    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const folder = kind === "audio" ? "bgm-audio" : "bgm-logo";
      const blob = await upload(`${folder}/${Date.now()}-${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
      });

      const current = formRef.current;
      const nextForm: SiteSettingsForm =
        kind === "audio"
          ? {
              ...current,
              bgmAudioUrl: blob.url,
              bgmTitle:
                current.bgmTitle === DEFAULT_FORM.bgmTitle
                  ? file.name.replace(/\.[^.]+$/, "")
                  : current.bgmTitle,
            }
          : {
              ...current,
              bgmLogoUrl: blob.url,
            };

      formRef.current = nextForm;
      setForm(nextForm);
      window.dispatchEvent(
        new CustomEvent("hahaha:site-settings-updated", { detail: nextForm })
      );

      const saveRes = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...nextForm,
          bgmAudioUrl: nextForm.bgmAudioUrl.trim() || null,
          bgmLogoUrl: nextForm.bgmLogoUrl.trim() || null,
          heroVideoUrl: nextForm.heroVideoUrl.trim() || null,
          marqueeItems: nextForm.marqueeItems.trim() || null,
          homepageStyles: JSON.stringify(styles),
        }),
      });
      const saveData = await saveRes.json().catch(() => ({}));
      if (!saveRes.ok) {
        setError(
          saveData.error ||
            "File terupload, tapi gagal menyimpan otomatis. Klik Simpan Pengaturan."
        );
        return;
      }

      window.dispatchEvent(
        new CustomEvent("hahaha:site-settings-updated", {
          detail: saveData.settings ?? nextForm,
        })
      );
      setSuccess(
        kind === "audio"
          ? "File lagu berhasil diupload & langsung aktif di Navbar!"
          : "Logo PNG berhasil diupload & langsung tampil di Navbar!"
      );
    } catch (err) {
      setError((err as Error).message || "Gagal upload file.");
    } finally {
      if (kind === "audio") setUploadingAudio(false);
      else setUploadingLogo(false);
    }
  };

  const handleUploadHeroVideo = async (file: File) => {
    setError(null);
    setSuccess(null);
    setUploadingHero(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const blob = await upload(`hero-video/${Date.now()}-${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
        multipart: file.size > 10 * 1024 * 1024,
      });
      setForm((prev) => ({ ...prev, heroVideoUrl: blob.url }));
      setSuccess(
        "Video Hero berhasil diupload! Klik Simpan di bawah untuk menerapkannya ke Homepage."
      );
    } catch (err) {
      setError((err as Error).message || "Gagal upload video hero.");
    } finally {
      setUploadingHero(false);
    }
  };

  const handleToggleBgm = async (nextEnabled: boolean) => {
    if (!canEdit || togglingBgm) return;
    const prevForm = form;
    const nextForm = { ...form, bgmEnabled: nextEnabled };
    setForm(nextForm);
    setTogglingBgm(true);
    setError(null);
    setSuccess(null);

    window.dispatchEvent(
      new CustomEvent("hahaha:site-settings-updated", { detail: nextForm })
    );

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...nextForm,
          bgmAudioUrl: nextForm.bgmAudioUrl.trim() || null,
          bgmLogoUrl: nextForm.bgmLogoUrl.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setForm(prevForm);
        window.dispatchEvent(
          new CustomEvent("hahaha:site-settings-updated", { detail: prevForm })
        );
        setError(data.error || "Gagal mengubah status player di Navbar.");
        return;
      }
      window.dispatchEvent(
        new CustomEvent("hahaha:site-settings-updated", {
          detail: data.settings ?? nextForm,
        })
      );
      setSuccess(
        nextEnabled
          ? "Jendela Promo & Musik di Navbar berhasil diaktifkan!"
          : "Jendela Promo & Musik di Navbar berhasil dinonaktifkan!"
      );
    } catch {
      setForm(prevForm);
      window.dispatchEvent(
        new CustomEvent("hahaha:site-settings-updated", { detail: prevForm })
      );
      setError("Gagal terhubung ke server.");
    } finally {
      setTogglingBgm(false);
    }
  };

  const handleToggleAutoplay = async (nextAutoplay: boolean) => {
    if (!canEdit || togglingAutoplay) return;
    const prevForm = formRef.current;
    const nextForm = { ...prevForm, bgmAutoplay: nextAutoplay };
    formRef.current = nextForm;
    setForm(nextForm);
    setTogglingAutoplay(true);
    setError(null);
    setSuccess(null);

    window.dispatchEvent(
      new CustomEvent("hahaha:site-settings-updated", { detail: nextForm })
    );

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...nextForm,
          bgmAudioUrl: nextForm.bgmAudioUrl.trim() || null,
          bgmLogoUrl: nextForm.bgmLogoUrl.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        formRef.current = prevForm;
        setForm(prevForm);
        window.dispatchEvent(
          new CustomEvent("hahaha:site-settings-updated", { detail: prevForm })
        );
        setError(data.error || "Gagal mengubah status Autoplay.");
        return;
      }
      window.dispatchEvent(
        new CustomEvent("hahaha:site-settings-updated", {
          detail: data.settings ?? nextForm,
        })
      );
      setSuccess(
        nextAutoplay
          ? "Autoplay lagu Navbar diaktifkan!"
          : "Autoplay lagu Navbar dimatikan (user klik Play manual)."
      );
    } catch {
      formRef.current = prevForm;
      setForm(prevForm);
      window.dispatchEvent(
        new CustomEvent("hahaha:site-settings-updated", { detail: prevForm })
      );
      setError("Gagal terhubung ke server.");
    } finally {
      setTogglingAutoplay(false);
    }
  };

  const handleSyncNavbar = async () => {
    if (!canEdit || syncingNavbar === "syncing") return;
    setSyncingNavbar("syncing");
    setError(null);
    setSuccess(null);
    const current = formRef.current;
    try {
      const [res] = await Promise.all([
        fetch("/api/admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...current,
            bgmAudioUrl: current.bgmAudioUrl.trim() || null,
            bgmLogoUrl: current.bgmLogoUrl.trim() || null,
            heroVideoUrl: current.heroVideoUrl.trim() || null,
            marqueeItems: current.marqueeItems.trim() || null,
            homepageStyles: JSON.stringify(styles),
          }),
        }),
        new Promise((r) => setTimeout(r, 450)),
      ]);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal sync ke Navbar.");
        setSyncingNavbar("idle");
        return;
      }
      window.dispatchEvent(
        new CustomEvent("hahaha:site-settings-updated", {
          detail: data.settings ?? current,
        })
      );
      setSyncingNavbar("done");
      setSuccess("Navbar asli berhasil di-sync & langsung terupdate!");
      setTimeout(() => {
        setSyncingNavbar((prev) => (prev === "done" ? "idle" : prev));
      }, 2200);
    } catch {
      setError("Gagal terhubung ke server saat sync Navbar.");
      setSyncingNavbar("idle");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          bgmAudioUrl: form.bgmAudioUrl.trim() || null,
          bgmLogoUrl: form.bgmLogoUrl.trim() || null,
          heroVideoUrl: form.heroVideoUrl.trim() || null,
          marqueeItems: form.marqueeItems.trim() || null,
          homepageStyles: JSON.stringify(styles),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan pengaturan.");
        return;
      }
      window.dispatchEvent(
        new CustomEvent("hahaha:site-settings-updated", {
          detail: data.settings ?? form,
        })
      );
      setSuccess("Pengaturan Promo Musik Navbar & Akun OTP berhasil disimpan!");
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-[#121212]" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="mt-6 space-y-6">
      {error && (
        <div className="border border-red-400 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 border border-emerald-500/50 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{success}</span>
        </div>
      )}

      {showPromo && (
      <div className="border border-[#DDDDDD] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinimizedPromo((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinimizedPromo((prev) => !prev);
            }
          }}
          className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-6 py-4 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Music2 className="h-4 w-4 text-[#FF6228]" />
            <div>
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                Promo Spesial Event (Navbar &amp; Background Song)
              </h2>
              <p className="text-[11px] text-[#B8B8B8]">
                Tampil menyatu di header atas sebelah logo HAHAHA Digital dengan kontrol Play / Pause.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canEdit && (
              <>
                <button
                  type="button"
                  disabled={togglingAutoplay}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleAutoplay(!form.bgmAutoplay);
                  }}
                  title={
                    form.bgmAutoplay
                      ? "Autoplay: AKTIF (klik untuk matikan)"
                      : "Autoplay: NONAKTIF (klik untuk aktifkan)"
                  }
                  aria-label={
                    form.bgmAutoplay
                      ? "Matikan autoplay lagu navbar"
                      : "Aktifkan autoplay lagu navbar"
                  }
                  className={`relative inline-flex h-8 w-8 items-center justify-center border transition-all duration-200 cursor-pointer active:scale-90 disabled:opacity-70 ${
                    form.bgmAutoplay
                      ? "border-[#FF6228] bg-[#FF6228]/20 text-[#FF6228] shadow-[0_0_12px_rgba(255,98,40,0.35)] hover:bg-[#FF6228] hover:text-white"
                      : "border-white/20 bg-[#2A2A2A] text-[#7C7C7C] hover:border-white/50 hover:text-white"
                  }`}
                >
                  {togglingAutoplay ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                      <polyline points="21 3 21 9 15 9" />
                      <polygon
                        points="10 8.5 15.5 12 10 15.5"
                        fill="currentColor"
                        stroke="none"
                      />
                    </svg>
                  )}
                  {form.bgmAutoplay && !togglingAutoplay && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#FF6228] ring-2 ring-[#1A1A1A]" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={syncingNavbar === "syncing"}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSyncNavbar();
                  }}
                  title={
                    syncingNavbar === "syncing"
                      ? "Syncing ke Navbar..."
                      : syncingNavbar === "done"
                      ? "Tersync ke Navbar Live!"
                      : "Sync ke Navbar Live"
                  }
                  aria-label="Sync ke Navbar Live"
                  className={`inline-flex h-8 w-8 items-center justify-center border transition-all duration-200 cursor-pointer active:scale-90 disabled:opacity-70 ${
                    syncingNavbar === "done"
                      ? "border-emerald-500 bg-emerald-600 text-white scale-105"
                      : syncingNavbar === "syncing"
                      ? "border-[#FF6228] bg-[#FF6228]/20 text-[#FF6228]"
                      : "border-white/25 bg-[#2A2A2A] text-[#FDFDFD] hover:border-[#FF6228] hover:text-[#FF6228]"
                  }`}
                >
                  {syncingNavbar === "done" ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        syncingNavbar === "syncing" ? "animate-spin" : ""
                      }`}
                    />
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              disabled={!canEdit || togglingBgm}
              onClick={(e) => {
                e.stopPropagation();
                handleToggleBgm(!form.bgmEnabled);
              }}
              className={`inline-flex items-center gap-2 border px-3 py-1.5 font-heading text-xs font-bold uppercase tracking-wider transition cursor-pointer disabled:opacity-60 ${
                form.bgmEnabled
                  ? "border-[#FF6228] bg-[#FF6228] text-white hover:bg-[#e5531e]"
                  : "border-white/25 bg-[#2A2A2A] text-[#C4C4C4] hover:border-white hover:text-white"
              }`}
            >
              {togglingBgm ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <span
                  className={`h-2 w-2 rounded-full ${
                    form.bgmEnabled ? "bg-white" : "bg-[#757575]"
                  }`}
                />
              )}
              <span>{form.bgmEnabled ? "AKTIF DI NAVBAR" : "NONAKTIF"}</span>
            </button>
            <span className="inline-flex h-7 w-7 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minimizedPromo ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </span>
          </div>
        </div>

        {!minimizedPromo && (
        <div className="grid gap-6 p-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Caption Promo *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  disabled={!canEdit}
                  value={form.bgmCaption}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, bgmCaption: e.target.value }))
                  }
                  placeholder="TONTON PULKAM SEKARANG DI BIOSKOP TERDEKAT"
                  className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2.5 text-sm text-[#121212] focus:border-[#000000] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Judul Lagu / Track *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  disabled={!canEdit}
                  value={form.bgmTitle}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, bgmTitle: e.target.value }))
                  }
                  placeholder="Pulo Samosir — Axelo Nababan (OST Pulang Kampung)"
                  className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2.5 text-sm text-[#121212] focus:border-[#000000] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Logo Kecil / Icon (.PNG / .SVG / .WEBP)
                  </label>
                  {form.bgmLogoUrl && canEdit && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, bgmLogoUrl: "" }))}
                      className="text-[10px] font-bold uppercase tracking-wider text-[#757575] hover:text-red-600 cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <label
                    className={`font-heading inline-flex shrink-0 items-center gap-1.5 border border-[#000000] bg-[#111111] px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#FDFDFD] transition hover:border-[#FF6228] hover:bg-[#FF6228] cursor-pointer ${
                      !canEdit || uploadingLogo ? "pointer-events-none opacity-50" : ""
                    }`}
                  >
                    {uploadingLogo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploadingLogo ? "Uploading..." : "Upload PNG"}</span>
                    <input
                      type="file"
                      accept=".png,.svg,.webp,.jpg,.jpeg,image/png,image/svg+xml,image/webp,image/jpeg"
                      disabled={!canEdit || uploadingLogo}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) handleUploadFile(f, "logo");
                      }}
                    />
                  </label>
                  <input
                    type="url"
                    disabled={!canEdit}
                    value={form.bgmLogoUrl}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, bgmLogoUrl: e.target.value }))
                    }
                    placeholder="Atau paste URL gambar .png..."
                    className="min-w-0 flex-1 border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2.5 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                  />
                </div>
                <p className="mt-1 text-[10px] text-[#757575]">
                  Support PNG transparan — otomatis menyesuaikan proporsi di navbar.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    File Lagu (.MP3 / .M4A) atau Link YouTube (Audio-Only)
                  </label>
                  <label className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#FF6228] hover:underline cursor-pointer">
                    <Upload className="h-3 w-3" />
                    <span>{uploadingAudio ? "Uploading..." : "Upload Lagu"}</span>
                    <input
                      type="file"
                      accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/aac,audio/x-m4a"
                      disabled={!canEdit || uploadingAudio}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadFile(f, "audio");
                      }}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  disabled={!canEdit}
                  value={form.bgmAudioUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, bgmAudioUrl: e.target.value }))
                  }
                  placeholder="https://youtu.be/... atau link .mp3 / .m4a (kosongkan untuk ambient)"
                  className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2.5 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                />
              </div>
            </div>

            {form.bgmAudioUrl && (() => {
              const ytId = extractYouTubeId(form.bgmAudioUrl);
              return (
                <div className="border border-[#EEEEEE] bg-[#F5F5F5] p-3">
                  <p className="font-heading mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                    Preview Audio Terpasang:
                  </p>
                  {ytId ? (
                    <div className="flex items-center justify-between gap-2 border border-emerald-500/40 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                      <span className="font-semibold">
                        YouTube Audio-Only Terdeteksi (ID: <code className="font-mono">{ytId}</code>) — video otomatis disembunyikan di Navbar.
                      </span>
                    </div>
                  ) : (
                    <audio controls src={form.bgmAudioUrl} className="w-full h-9" />
                  )}
                </div>
              );
            })()}
          </div>

          <div className="border border-[#EEEEEE] bg-[#F5F5F5] p-4 flex flex-col justify-between">
            <div>
              <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                Live Navbar Preview
              </p>
              <div className="mt-3 bg-[#000000] p-3">
                {form.bgmEnabled ? (
                  <div className="flex items-center gap-2.5 border-l border-white/15 pl-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden">
                      {form.bgmLogoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={form.bgmLogoUrl}
                          alt="Logo preview"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Music2 className="h-3.5 w-3.5 text-[#FF6228]" />
                      )}
                    </div>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#FDFDFD]">
                      <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5 leading-tight">
                      <div className="navbar-marquee-mask w-full">
                        <div className="animate-navbar-marquee-top font-heading text-[9px] font-bold uppercase tracking-[0.1em] text-[#FF6228]">
                          <span className="shrink-0 whitespace-nowrap pr-6">
                            {form.bgmCaption || "CAPTION"}
                          </span>
                          <span className="shrink-0 whitespace-nowrap pr-6" aria-hidden="true">
                            {form.bgmCaption || "CAPTION"}
                          </span>
                        </div>
                      </div>
                      <div className="navbar-marquee-mask w-full">
                        <div className="animate-navbar-marquee-bottom text-[11px] font-medium text-[#FDFDFD]">
                          <span className="shrink-0 whitespace-nowrap pr-6">
                            {form.bgmTitle || "Judul Lagu"}
                          </span>
                          <span className="shrink-0 whitespace-nowrap pr-6" aria-hidden="true">
                            {form.bgmTitle || "Judul Lagu"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-[11px] text-[#7C7C7C]">
                    Player dinonaktifkan di Navbar
                  </p>
                )}
              </div>
            </div>
            <p className="mt-3 text-[11px] text-[#646463] leading-relaxed">
              Klik ikon sync di pojok kanan atas untuk langsung menerapkan perubahan ke Navbar live.
            </p>
          </div>
        </div>
        )}
      </div>
      )}

      {showContact && (
      <div className="border border-[#DDDDDD] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinimizedHomepage((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinimizedHomepage((prev) => !prev);
            }
          }}
          className="flex items-center justify-between gap-2.5 bg-[#1A1A1A] px-6 py-4 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Film className="h-4 w-4 text-[#FF6228]" />
            <div>
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                Tampilan Homepage (Hero Video, Running Text &amp; Caption Katalog)
              </h2>
              <p className="text-[11px] text-[#B8B8B8]">
                Custom background video hero, teks berjalan (marquee), dan caption header katalog di halaman depan.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                type="button"
                disabled={syncingNavbar === "syncing"}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSyncNavbar();
                }}
                title={
                  syncingNavbar === "syncing"
                    ? "Menyimpan tampilan homepage..."
                    : syncingNavbar === "done"
                    ? "Tersimpan!"
                    : "Simpan Tampilan Homepage"
                }
                aria-label="Simpan Tampilan Homepage"
                className={`inline-flex h-7 w-7 items-center justify-center border transition-all duration-200 cursor-pointer active:scale-90 disabled:opacity-70 ${
                  syncingNavbar === "done"
                    ? "border-emerald-500 bg-emerald-600 text-white scale-105"
                    : syncingNavbar === "syncing"
                    ? "border-[#FF6228] bg-[#FF6228]/20 text-[#FF6228]"
                    : "border-white/25 bg-[#2A2A2A] text-[#FDFDFD] hover:border-[#FF6228] hover:text-[#FF6228]"
                }`}
              >
                {syncingNavbar === "done" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : syncingNavbar === "syncing" ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
              </button>
            )}
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minimizedHomepage ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </span>
          </div>
        </div>

        {!minimizedHomepage && (
        <div className="space-y-6 p-6">
          <div className="grid gap-5 border border-[#EEEEEE] bg-[#FAFAFA] p-4 lg:grid-cols-5">
            <div className="space-y-3 lg:col-span-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Video Background Hero (YouTube URL / ID atau MP4/WebM)
                </label>
                {form.heroVideoUrl && (
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setForm((p) => ({ ...p, heroVideoUrl: "" }))}
                    className="font-heading text-[10px] font-bold uppercase text-red-700 hover:underline cursor-pointer"
                  >
                    Reset ke Default
                  </button>
                )}
              </div>
              <input
                type="text"
                disabled={!canEdit}
                value={form.heroVideoUrl}
                onChange={(e) =>
                  setForm((p) => ({ ...p, heroVideoUrl: e.target.value }))
                }
                placeholder="Kosongkan untuk showreel default, atau tempel link YouTube / URL MP4"
                className="w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-2">
                <label className="font-heading inline-flex items-center gap-1.5 border border-[#121212] bg-white px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#121212] hover:bg-[#121212] hover:text-white transition cursor-pointer">
                  {uploadingHero ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {uploadingHero ? "Mengupload Video..." : "Upload Video MP4 / WebM"}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    disabled={!canEdit || uploadingHero}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadHeroVideo(f);
                    }}
                    className="sr-only"
                  />
                </label>
                <span className="text-[11px] text-[#646463]">
                  Otomatis loop &amp; muted di Desktop &amp; Mobile.
                </span>
              </div>
            </div>

            <div className="border border-[#FF6228]/40 bg-[#111111] p-4 text-[#FDFDFD] lg:col-span-2">
              <p className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF6228]">
                Rekomendasi Video Hero (Desktop &amp; Mobile)
              </p>
              <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-[#D4D4D4]">
                <li>• <strong>Rasio:</strong> <span className="text-white">16:9 Landscape</span> (fokus subjek di tengah agar tetap pas saat ter-crop vertikal di layar HP).</li>
                <li>• <strong>Resolusi:</strong> <span className="text-white">1920×1080 (Full HD)</span> atau 1280×720 — hindari 4K agar loading instan.</li>
                <li>• <strong>Format &amp; FPS:</strong> <span className="text-white">MP4 (H.264) / WebM (VP9)</span>, 24–30 fps, tanpa audio (muted).</li>
                <li>• <strong>Ukuran Ideal:</strong> <span className="text-[#FF6228] font-semibold">5 – 15 MB</span> untuk durasi loop 10–25 detik.</li>
              </ul>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Running Text Strip (Marquee — 1 Item per Baris)
                </label>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() =>
                    setForm((p) => ({ ...p, marqueeItems: DEFAULT_MARQUEE_TEXT }))
                  }
                  className="font-heading text-[10px] font-bold uppercase text-[#FF6228] hover:underline cursor-pointer"
                >
                  Reset Default
                </button>
              </div>
              <textarea
                rows={7}
                disabled={!canEdit}
                value={form.marqueeItems}
                onChange={(e) =>
                  setForm((p) => ({ ...p, marqueeItems: e.target.value }))
                }
                placeholder={"HAHAHA DIGITAL VAULT\nSTAND-UP COMEDY SPECIALS\nERNEST PRAKASA"}
                className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 font-mono text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
              />
              <StyleToolbar
                disabled={!canEdit}
                value={styles.marquee}
                onChange={(next) => setStyles((s) => ({ ...s, marquee: next }))}
              />
              <p className="mt-1.5 text-[11px] text-[#646463]">
                Setiap baris otomatis dipisahkan titik oranye di strip hitam berjalan.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Caption Promo Kecil (Atas Judul Katalog)
                </label>
                <input
                  type="text"
                  maxLength={160}
                  disabled={!canEdit}
                  value={form.catalogPromoPill}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, catalogPromoPill: e.target.value }))
                  }
                  className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                />
                <StyleToolbar
                  disabled={!canEdit}
                  value={styles.promoPill}
                  onChange={(next) => setStyles((s) => ({ ...s, promoPill: next }))}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Judul Katalog (Teks Utama)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    disabled={!canEdit}
                    value={form.catalogHeading}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, catalogHeading: e.target.value }))
                    }
                    className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs font-bold uppercase text-[#121212] focus:border-[#000000] focus:outline-none"
                  />
                  <StyleToolbar
                    disabled={!canEdit}
                    value={styles.headingMain}
                    onChange={(next) =>
                      setStyles((s) => ({ ...s, headingMain: next }))
                    }
                  />
                </div>

                <div>
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Judul Katalog (Teks Aksen)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    disabled={!canEdit}
                    value={styles.headingAccentText}
                    onChange={(e) =>
                      setStyles((s) => ({
                        ...s,
                        headingAccentText: e.target.value,
                      }))
                    }
                    placeholder="DI DIGITAL VAULT"
                    className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs italic uppercase text-[#646463] focus:border-[#000000] focus:outline-none"
                  />
                  <StyleToolbar
                    disabled={!canEdit}
                    value={styles.headingAccent}
                    onChange={(next) =>
                      setStyles((s) => ({ ...s, headingAccent: next }))
                    }
                  />
                </div>
              </div>

              <div>
                <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Subjudul / Deskripsi Katalog
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  disabled={!canEdit}
                  value={form.catalogSubtitle}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, catalogSubtitle: e.target.value }))
                  }
                  className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                />
                <StyleToolbar
                  disabled={!canEdit}
                  value={styles.subtitle}
                  onChange={(next) => setStyles((s) => ({ ...s, subtitle: next }))}
                />
              </div>

              <div className="border border-[#DDDDDD] bg-[#F5F5F5] p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-heading text-[9px] font-bold uppercase tracking-wider text-[#757575]">
                    Live Preview Header Katalog
                  </span>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => {
                      setStyles(DEFAULT_HOMEPAGE_STYLES);
                      setForm((p) => ({
                        ...p,
                        catalogPromoPill: DEFAULT_FORM.catalogPromoPill,
                        catalogHeading: DEFAULT_FORM.catalogHeading,
                        catalogSubtitle: DEFAULT_FORM.catalogSubtitle,
                      }));
                    }}
                    className="font-heading text-[9px] font-bold uppercase text-[#FF6228] hover:underline cursor-pointer"
                  >
                    Reset Style Awal
                  </button>
                </div>
                <p
                  style={{ color: styles.promoPill.color }}
                  className={`${getFontClass(styles.promoPill.font)} text-[11px] uppercase tracking-[0.14em] ${
                    styles.promoPill.bold !== false ? "font-bold" : "font-normal"
                  } ${styles.promoPill.italic ? "italic" : ""}`}
                >
                  {form.catalogPromoPill}
                </p>
                <p className="mt-1 text-xl uppercase leading-tight">
                  <span
                    style={{ color: styles.headingMain.color }}
                    className={`${getFontClass(styles.headingMain.font)} ${
                      styles.headingMain.bold !== false ? "font-bold" : "font-normal"
                    } ${styles.headingMain.italic ? "italic" : ""}`}
                  >
                    {form.catalogHeading}
                  </span>{" "}
                  <span
                    style={{ color: styles.headingAccent.color }}
                    className={`${getFontClass(styles.headingAccent.font)} ${
                      styles.headingAccent.bold ? "font-bold" : "font-normal"
                    } ${styles.headingAccent.italic !== false ? "italic" : ""}`}
                  >
                    {styles.headingAccentText}
                  </span>
                </p>
                <p
                  style={{ color: styles.subtitle.color }}
                  className={`${getFontClass(styles.subtitle.font)} mt-1 text-xs ${
                    styles.subtitle.bold ? "font-bold" : "font-normal"
                  } ${styles.subtitle.italic ? "italic" : ""}`}
                >
                  {form.catalogSubtitle}
                </p>
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
      )}

      {showContact && (
      <div className="border border-[#DDDDDD] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinimizedContact((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinimizedContact((prev) => !prev);
            }
          }}
          className="flex items-center justify-between gap-2.5 bg-[#1A1A1A] px-6 py-4 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 text-[#FF6228]" />
            <div>
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                Identitas Pengirim OTP &amp; Kontak Resmi (WhatsApp / Gmail)
              </h2>
              <p className="text-[11px] text-[#B8B8B8]">
                Email dan Nomor WA di bawah dipakai bersamaan untuk pengiriman OTP verifikasi sekaligus tombol Direct Contact (WA &amp; Gmail) di halaman utama.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                type="button"
                disabled={syncingNavbar === "syncing"}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSyncNavbar();
                }}
                title={
                  syncingNavbar === "syncing"
                    ? "Menyimpan Kontak & OTP..."
                    : syncingNavbar === "done"
                    ? "Tersimpan!"
                    : "Simpan Kontak & OTP"
                }
                aria-label="Simpan Kontak & OTP"
                className={`inline-flex h-7 w-7 items-center justify-center border transition-all duration-200 cursor-pointer active:scale-90 disabled:opacity-70 ${
                  syncingNavbar === "done"
                    ? "border-emerald-500 bg-emerald-600 text-white scale-105"
                    : syncingNavbar === "syncing"
                    ? "border-[#FF6228] bg-[#FF6228]/20 text-[#FF6228]"
                    : "border-white/25 bg-[#2A2A2A] text-[#FDFDFD] hover:border-[#FF6228] hover:text-[#FF6228]"
                }`}
              >
                {syncingNavbar === "done" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : syncingNavbar === "syncing" ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
              </button>
            )}
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minimizedContact ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </span>
          </div>
        </div>

        {!minimizedContact && (
        <div className="grid gap-6 p-6 md:grid-cols-2">
          <div className="space-y-4 border border-[#EEEEEE] bg-[#FDFDFD] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#FF6228]" />
                <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Pengirim OTP Email (Resend)
                </h3>
              </div>
              <span className="bg-emerald-100 px-2 py-0.5 font-heading text-[10px] font-bold uppercase text-emerald-800">
                AKTIF
              </span>
            </div>

            <div>
              <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                Nama Pengirim (Display Name)
              </label>
              <input
                type="text"
                required
                maxLength={80}
                disabled={!canEdit}
                value={form.otpEmailSenderName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, otpEmailSenderName: e.target.value }))
                }
                placeholder="HAHAHA Digital"
                className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#000000] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                Alamat Email Pengirim (As)
              </label>
              <input
                type="email"
                required
                disabled={!canEdit}
                value={form.otpEmailSenderAddress}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    otpEmailSenderAddress: e.target.value,
                  }))
                }
                placeholder="noreply@hahahacorp.com"
                className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#000000] focus:outline-none"
              />
            </div>

            <div className="border border-[#E5E5E5] bg-[#F5F5F5] px-3 py-2 text-[11px] text-[#4A4A4A]">
              <span className="font-semibold">Format From:</span>{" "}
              <code className="text-[#121212]">
                {form.otpEmailSenderName} &lt;{form.otpEmailSenderAddress}&gt;
              </code>
            </div>
          </div>

          <div className="space-y-4 border border-[#EEEEEE] bg-[#FDFDFD] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#FF6228]" />
                <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Pengirim OTP WhatsApp / SMS
                </h3>
              </div>
              <span className="bg-amber-100 px-2 py-0.5 font-heading text-[10px] font-bold uppercase text-amber-900">
                READY FOR GO-LIVE
              </span>
            </div>

            <div>
              <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                Nama Akun WhatsApp Official
              </label>
              <input
                type="text"
                required
                maxLength={80}
                disabled={!canEdit}
                value={form.otpWhatsappSenderName}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    otpWhatsappSenderName: e.target.value,
                  }))
                }
                placeholder="HAHAHA Corp Official WA"
                className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#000000] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                Nomor HP / WhatsApp Pengirim OTP
              </label>
              <input
                type="tel"
                required
                maxLength={30}
                disabled={!canEdit}
                value={form.otpWhatsappNumber}
                onChange={(e) =>
                  setForm((p) => ({ ...p, otpWhatsappNumber: e.target.value }))
                }
                placeholder="+62 812-3456-7890"
                className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#000000] focus:outline-none"
              />
            </div>

            <div className="border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              Nomor ini tampil sebagai nomor pengirim resmi saat fase Go-Live (Gateway WA Business / SMS API diaktifkan).
            </div>

            <div className="grid gap-3 border-t border-[#EEEEEE] pt-3 sm:grid-cols-3">
              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Instagram Official URL
                </label>
                <input
                  type="url"
                  disabled={!canEdit}
                  value={form.instagramUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, instagramUrl: e.target.value }))
                  }
                  placeholder="https://www.instagram.com/hahaha_corp/"
                  className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                />
              </div>
              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  TikTok Official URL
                </label>
                <input
                  type="url"
                  disabled={!canEdit}
                  value={form.tiktokUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, tiktokUrl: e.target.value }))
                  }
                  placeholder="https://www.tiktok.com/@hahaha_corp"
                  className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                />
              </div>
              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  YouTube Official URL
                </label>
                <input
                  type="url"
                  disabled={!canEdit}
                  value={form.youtubeUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, youtubeUrl: e.target.value }))
                  }
                  placeholder="https://www.youtube.com/@hahaha_tv"
                  className="mt-1 w-full border border-[#CFCFCF] bg-white px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
      )}

      {canEdit && section === "all" && (
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="font-heading inline-flex items-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>
              {saving ? "MENYIMPAN..." : "SIMPAN PENGATURAN"}
            </span>
          </button>
        </div>
      )}
    </form>
  );
}
