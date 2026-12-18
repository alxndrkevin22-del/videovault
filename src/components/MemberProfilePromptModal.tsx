"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Loader2, MapPin, Sparkles, X } from "lucide-react";
import { useApp } from "./AppContext";
import { INDONESIA_CITIES } from "@/lib/indonesia-cities";
import {
  DEFAULT_SURVEY_CONFIG,
  type SurveyConfig,
} from "@/lib/survey-config";

const QUICK_CITIES = [
  "Kota Jakarta Selatan",
  "Kota Bandung",
  "Kota Surabaya",
  "Kota Yogyakarta",
  "Kota Medan",
  "Kota Denpasar",
] as const;

export function MemberProfilePromptModal() {
  const { user, loadingAuth, refreshAuth } = useApp();
  const pathname = usePathname() || "/";

  const [skippedThisSession, setSkippedThisSession] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [surveyConfig, setSurveyConfig] = useState<SurveyConfig>(
    DEFAULT_SURVEY_CONFIG
  );
  const [gender, setGender] = useState("");
  const [ageGroup, setAgeGroup] = useState("");
  const [domicile, setDomicile] = useState("");
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const citySuggestions = useMemo(() => {
    const q = domicile.trim().toLowerCase();
    if (!q) return INDONESIA_CITIES.slice(0, 8);
    return INDONESIA_CITIES.filter((c) => c.toLowerCase().includes(q)).slice(
      0,
      8
    );
  }, [domicile]);

  const isExcludedRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/watch");

  const isIncomplete = Boolean(
    user &&
      user.role === "MEMBER" &&
      (!user.gender || !user.domicile || !user.ageGroup)
  );

  useEffect(() => {
    if (!user) {
      setSkippedThisSession(false);
      return;
    }
    setGender(user.gender || "");
    setAgeGroup(user.ageGroup || "");
    setDomicile(user.domicile || "");
    try {
      const skipped =
        sessionStorage.getItem(`vv_profile_skipped_${user.id}`) === "1";
      setSkippedThisSession(skipped);
    } catch {
      setSkippedThisSession(false);
    }
  }, [user]);

  useEffect(() => {
    fetch("/api/site-settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.surveyConfig) setSurveyConfig(d.surveyConfig);
      })
      .catch(() => {});

    const onUpdated = (e: Event) => {
      if (e instanceof CustomEvent && e.detail) {
        setSurveyConfig(e.detail as SurveyConfig);
      }
    };
    const onPreviewOpen = (e: Event) => {
      if (e instanceof CustomEvent && e.detail) {
        setSurveyConfig(e.detail as SurveyConfig);
      }
      setGender("");
      setAgeGroup("");
      setDomicile("");
      setError(null);
      setPreviewMode(true);
    };
    window.addEventListener("hahaha:survey-config-updated", onUpdated);
    window.addEventListener("hahaha:survey-preview-open", onPreviewOpen);
    return () => {
      window.removeEventListener("hahaha:survey-config-updated", onUpdated);
      window.removeEventListener("hahaha:survey-preview-open", onPreviewOpen);
    };
  }, []);

  if (
    !previewMode &&
    (loadingAuth ||
      !user ||
      !surveyConfig.enabled ||
      !isIncomplete ||
      isExcludedRoute ||
      skippedThisSession)
  ) {
    return null;
  }

  const firstName = previewMode
    ? "Budi"
    : user?.fullName.split(" ")[0] || "Teman";
  const isAllAnswered = Boolean(gender && ageGroup && domicile.trim());

  const handleSkip = () => {
    if (previewMode) {
      setPreviewMode(false);
      return;
    }
    try {
      if (user) {
        sessionStorage.setItem(`vv_profile_skipped_${user.id}`, "1");
      }
    } catch {
    }
    setSkippedThisSession(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isAllAnswered) {
      return;
    }
    if (previewMode) {
      setPreviewMode(false);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(gender ? { gender } : {}),
          ...(ageGroup ? { ageGroup } : {}),
          ...(domicile.trim() ? { domicile: domicile.trim() } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan profil.");
        setSaving(false);
        return;
      }
      await refreshAuth();
      if (!gender || !ageGroup || !domicile.trim()) {
        handleSkip();
      }
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bantu Kami Mengenal Kamu"
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-xs"
    >
      <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl border-2 border-white bg-[#0D0D0D]/90 text-[#FDFDFD] shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-md">
        <div
          className="relative border-b border-white/80 px-6 py-5"
          style={{
            backgroundColor: "rgba(20, 20, 20, 0.9)",
            backgroundImage:
              "repeating-linear-gradient(-45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 4px, transparent 4px, transparent 10px)",
          }}
        >
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Lewati dulu"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white/70 transition hover:border-[#FFD200] hover:text-[#FFD200] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3.5">
            <img
              src={surveyConfig.logoUrl || DEFAULT_SURVEY_CONFIG.logoUrl}
              alt="HAHAHA Corp"
              className="-my-3 h-24 w-24 shrink-0 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)] sm:h-28 sm:w-28"
            />
            <div className="min-w-0 pr-5">
              <span className="inline-flex items-center gap-1 rounded-sm bg-[#FFD200] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-[#0A0A0A]">
                <Sparkles className="h-3 w-3" />
                {surveyConfig.badgeText}
              </span>
              {previewMode && (
                <span className="ml-1.5 inline-flex items-center rounded-sm bg-[#FF6228] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                  PREVIEW
                </span>
              )}
              <h2 className="font-heading mt-2 text-xl font-extrabold uppercase leading-tight tracking-wide text-white sm:text-2xl">
                {surveyConfig.headingTemplate.replace(/\{name\}/gi, firstName)}
              </h2>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-white/70">
            {surveyConfig.subtitle}
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-6">
          <div>
            <label className="font-heading block text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFD200]">
              Jenis Kelamin
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {surveyConfig.genderOptions.map((opt) => {
                const active = gender === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setGender(active ? "" : opt)}
                    className={`rounded-lg border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? "border-[#FFD200] bg-[#FFD200] text-[#0A0A0A] shadow-[3px_3px_0px_#FF6228]"
                        : "border-white/20 bg-[#171717] text-white/85 hover:border-[#FF6228] hover:text-white"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="font-heading block text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFD200]">
              Rentang Umur
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {surveyConfig.ageGroups.map((item, idx) => {
                const active = ageGroup === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setAgeGroup(active ? "" : item.value)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                      idx === surveyConfig.ageGroups.length - 1 &&
                      surveyConfig.ageGroups.length % 2 === 1
                        ? "col-span-2"
                        : ""
                    } ${
                      active
                        ? "border-[#FF6228] bg-[#FF6228] text-white shadow-[3px_3px_0px_#FFD200]"
                        : "border-white/20 bg-[#171717] text-white/90 hover:border-[#FFD200]"
                    }`}
                  >
                    <p className="font-heading text-xs font-extrabold uppercase tracking-wide">
                      {item.value}
                    </p>
                    <p
                      className={`text-[10px] ${
                        active ? "text-white/90" : "text-white/50"
                      }`}
                    >
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="font-heading block text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFD200]">
              Domisili (Kota / Kabupaten)
            </label>
            <div className="relative mt-2">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#FF6228]" />
              <input
                type="text"
                maxLength={80}
                value={domicile}
                onFocus={() => setCityDropdownOpen(true)}
                onBlur={() => setTimeout(() => setCityDropdownOpen(false), 150)}
                onChange={(e) => {
                  setDomicile(e.target.value);
                  setCityDropdownOpen(true);
                }}
                placeholder="Ketik nama kota / kabupaten..."
                className="w-full rounded-lg border border-white/20 bg-[#171717] py-2.5 pl-10 pr-4 text-xs text-white placeholder-white/35 focus:border-[#FFD200] focus:outline-none"
              />
              {cityDropdownOpen && citySuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-44 overflow-y-auto rounded-lg border border-[#FF6228] bg-[#141414] shadow-[4px_4px_0px_#000]">
                  {citySuggestions.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setDomicile(city);
                        setCityDropdownOpen(false);
                      }}
                      className="flex w-full items-center gap-2 border-b border-white/10 px-3.5 py-2 text-left text-xs text-white/90 transition last:border-b-0 hover:bg-[#FF6228] hover:text-white cursor-pointer"
                    >
                      <MapPin className="h-3 w-3 shrink-0 text-[#FFD200]" />
                      <span>{city}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_CITIES.map((city) => {
                const active =
                  domicile.toLowerCase() === city.toLowerCase();
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      setDomicile(city);
                      setCityDropdownOpen(false);
                    }}
                    className={`rounded-md border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                      active
                        ? "border-[#FFD200] bg-[#FFD200] text-[#0A0A0A]"
                        : "border-white/15 bg-[#1A1A1A] text-white/70 hover:border-[#FF6228] hover:text-white"
                    }`}
                  >
                    {city.replace(/^Kota\s+/i, "")}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={handleSkip}
              disabled={saving}
              className="font-heading flex-1 rounded-lg border border-white/25 bg-transparent px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white/75 transition hover:border-white hover:text-white cursor-pointer"
            >
              Lewati Dulu (Skip)
            </button>
            <button
              type="submit"
              disabled={saving || !isAllAnswered}
              className="font-heading inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#FFD200] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[#0A0A0A] shadow-[4px_4px_0px_#FF6228] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#FF6228] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:translate-x-0 disabled:hover:translate-y-0 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{saving ? "MENYIMPAN..." : "SIMPAN"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
