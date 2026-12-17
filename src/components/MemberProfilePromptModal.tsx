"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Loader2, MapPin, Sparkles, X } from "lucide-react";
import { useApp } from "./AppContext";

const GENDER_OPTIONS = [
  "Laki-laki",
  "Perempuan",
  "Memilih tidak menyebutkan",
] as const;

const AGE_GROUPS = [
  { value: "Anak-anak", desc: "< 13 tahun" },
  { value: "Remaja", desc: "13 – 19 tahun" },
  { value: "Dewasa", desc: "20 – 59 tahun" },
  { value: "Lansia", desc: "60+ tahun" },
] as const;

const QUICK_CITIES = [
  "Jakarta",
  "Bandung",
  "Surabaya",
  "Yogyakarta",
  "Medan",
  "Bali",
] as const;

function HahaComicBadge() {
  return (
    <svg
      viewBox="0 0 130 100"
      className="h-20 w-24 shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)] sm:h-24 sm:w-28"
      aria-hidden="true"
    >
      {/* Orange comic burst speech bubble */}
      <polygon
        points="14,30 62,19 67,8 79,16 106,10 116,68 42,81 36,92 28,82 8,84"
        fill="#FF6228"
        stroke="#4A4A4A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Shadow layer for HAHA! text */}
      <text
        x="63"
        y="64"
        textAnchor="middle"
        transform="rotate(-9 63 54)"
        fontFamily="Impact, 'Arial Black', sans-serif"
        fontWeight="900"
        fontSize="33"
        letterSpacing="1.5"
        fill="#3B3B3B"
      >
        HAHA!
      </text>
      {/* Yellow comic HAHA! text */}
      <text
        x="60"
        y="61"
        textAnchor="middle"
        transform="rotate(-9 60 51)"
        fontFamily="Impact, 'Arial Black', sans-serif"
        fontWeight="900"
        fontSize="33"
        letterSpacing="1.5"
        fill="#FFD200"
        stroke="#2B2B2B"
        strokeWidth="1.5"
      >
        HAHA!
      </text>
    </svg>
  );
}

export function MemberProfilePromptModal() {
  const { user, loadingAuth, refreshAuth } = useApp();
  const pathname = usePathname() || "/";

  const [skippedThisSession, setSkippedThisSession] = useState(false);
  const [gender, setGender] = useState("");
  const [ageGroup, setAgeGroup] = useState("");
  const [domicile, setDomicile] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  if (
    loadingAuth ||
    !user ||
    !isIncomplete ||
    isExcludedRoute ||
    skippedThisSession
  ) {
    return null;
  }

  const firstName = user.fullName.split(" ")[0] || "Teman";

  const handleSkip = () => {
    try {
      sessionStorage.setItem(`vv_profile_skipped_${user.id}`, "1");
    } catch {
      // ignore storage errors
    }
    setSkippedThisSession(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!gender && !ageGroup && !domicile.trim()) {
      handleSkip();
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
      <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#FF6228] bg-[#0D0D0D] text-[#FDFDFD] shadow-[8px_8px_0px_#FF6228]">
        {/* Pop-Art Comic Header with diagonal stripe texture */}
        <div
          className="relative border-b-2 border-[#FF6228] px-6 py-5"
          style={{
            backgroundColor: "#141414",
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
            <HahaComicBadge />
            <div className="min-w-0 pr-5">
              <span className="inline-flex items-center gap-1 rounded-sm bg-[#FFD200] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-[#0A0A0A]">
                <Sparkles className="h-3 w-3" />
                BANTU KAMI MENGENAL KAMU!
              </span>
              <h2 className="font-heading mt-2 text-xl font-extrabold uppercase leading-tight tracking-wide text-white sm:text-2xl">
                Halo {firstName}! Kenalan Dulu Yuk
              </h2>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-white/70">
            Bantu tim HAHAHA Corp nyiapin rekomendasi show &amp; info tur yang
            paling pas buat kamu. Sifatnya sukarela kok — cuma 10 detik!
          </p>
        </div>

        {/* Voluntary Form Body */}
        <form onSubmit={handleSave} className="space-y-4 p-6">
          {/* 1. Jenis Kelamin */}
          <div>
            <label className="font-heading block text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFD200]">
              Jenis Kelamin
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {GENDER_OPTIONS.map((opt) => {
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

          {/* 2. Rentang Umur */}
          <div>
            <label className="font-heading block text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFD200]">
              Rentang Umur
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {AGE_GROUPS.map((item) => {
                const active = ageGroup === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setAgeGroup(active ? "" : item.value)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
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

          {/* 3. Domisili */}
          <div>
            <label className="font-heading block text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFD200]">
              Domisili (Kota / Kabupaten)
            </label>
            <div className="relative mt-2">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF6228]" />
              <input
                type="text"
                maxLength={80}
                value={domicile}
                onChange={(e) => setDomicile(e.target.value)}
                placeholder="Contoh: Jakarta Selatan, Bandung..."
                className="w-full rounded-lg border border-white/20 bg-[#171717] py-2.5 pl-10 pr-4 text-xs text-white placeholder-white/35 focus:border-[#FFD200] focus:outline-none"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_CITIES.map((city) => {
                const active =
                  domicile.toLowerCase() === city.toLowerCase();
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setDomicile(city)}
                    className={`rounded-md border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                      active
                        ? "border-[#FFD200] bg-[#FFD200] text-[#0A0A0A]"
                        : "border-white/15 bg-[#1A1A1A] text-white/70 hover:border-[#FF6228] hover:text-white"
                    }`}
                  >
                    {city}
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

          {/* Actions */}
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
              disabled={saving}
              className="font-heading inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#FFD200] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[#0A0A0A] shadow-[4px_4px_0px_#FF6228] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#FF6228] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{saving ? "MENYIMPAN..." : "SIMPAN & LANJUT"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
