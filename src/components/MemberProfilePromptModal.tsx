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

function CozyMascotIllustration() {
  return (
    <svg
      viewBox="0 0 96 96"
      className="h-20 w-20 shrink-0 drop-shadow-[0_6px_14px_rgba(61,44,36,0.14)] sm:h-24 sm:w-24"
      aria-hidden="true"
    >
      {/* Warm circular backdrop */}
      <circle cx="48" cy="48" r="44" fill="#EBD5BF" />
      {/* Ears */}
      <circle cx="28" cy="28" r="10" fill="#7D5A44" />
      <circle cx="28" cy="28" r="5" fill="#C99E7A" />
      <circle cx="68" cy="28" r="10" fill="#7D5A44" />
      <circle cx="68" cy="28" r="5" fill="#C99E7A" />
      {/* Head */}
      <ellipse cx="48" cy="48" rx="26" ry="23" fill="#8C654D" />
      {/* Snout */}
      <ellipse cx="48" cy="54" rx="11" ry="8.5" fill="#F6E9DA" />
      {/* Eyes */}
      <circle cx="38" cy="44" r="2.6" fill="#2C1D16" />
      <circle cx="58" cy="44" r="2.6" fill="#2C1D16" />
      {/* Rosy cheeks */}
      <ellipse cx="32" cy="50" rx="4" ry="2.4" fill="#E9967A" opacity="0.55" />
      <ellipse cx="64" cy="50" rx="4" ry="2.4" fill="#E9967A" opacity="0.55" />
      {/* Nose & Smile */}
      <ellipse cx="48" cy="51" rx="3.4" ry="2.3" fill="#3D2C24" />
      <path
        d="M44 56 Q48 60 52 56"
        fill="none"
        stroke="#3D2C24"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Warm coffee / cocoa cup */}
      <rect x="37" y="69" width="22" height="16" rx="4" fill="#FFFDF9" stroke="#3D2C24" strokeWidth="1.8" />
      <path d="M59 73 C64 73 64 81 59 81" fill="none" stroke="#3D2C24" strokeWidth="1.8" />
      <circle cx="48" cy="77" r="3" fill="#D97736" opacity="0.85" />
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
      // If user only filled part of it, dismiss for this session; next login will ask for the rest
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
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-[#2A1F1A]/65 p-4 backdrop-blur-xs"
    >
      <div className="my-auto w-full max-w-md overflow-hidden rounded-[28px] border border-[#E6D9C7] bg-[#FAF5EE] text-[#3D2C24] shadow-[0_24px_60px_rgba(30,20,14,0.35)]">
        {/* Cozy Soft-Peach Top Header */}
        <div className="relative bg-[#F2E4D4] px-6 py-5">
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Lewati dulu"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-[#3D2C24]/70 transition hover:bg-white hover:text-[#3D2C24] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-4">
            <CozyMascotIllustration />
            <div className="min-w-0 pr-5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#6B705C] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FAF5EE]">
                <Sparkles className="h-3 w-3" />
                BANTU KAMI MENGENAL KAMU
              </span>
              <h2 className="font-heading mt-2 text-xl font-extrabold leading-tight text-[#3D2C24] sm:text-2xl">
                Halo {firstName}! Kenalan Sebentar Yuk
              </h2>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#6E5649]">
            Bantu kami menyiapkan rekomendasi show &amp; info tur HAHAHA Corp yang
            paling pas buat kamu. Sifatnya sukarela kok — cuma 10 detik!
          </p>
        </div>

        {/* Voluntary Form Body */}
        <form onSubmit={handleSave} className="space-y-4 p-6">
          {/* 1. Jenis Kelamin */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E5649]">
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
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "border-[#3D2C24] bg-[#3D2C24] text-[#FAF5EE]"
                        : "border-[#DFD1C0] bg-white text-[#3D2C24] hover:border-[#3D2C24]"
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
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E5649]">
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
                    className={`rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                      active
                        ? "border-[#D97736] bg-[#F2E4D4] text-[#3D2C24] ring-1 ring-[#D97736]"
                        : "border-[#DFD1C0] bg-white text-[#3D2C24] hover:border-[#3D2C24]"
                    }`}
                  >
                    <p className="text-xs font-bold">{item.value}</p>
                    <p className="text-[10px] text-[#7D6659]">{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Domisili */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E5649]">
              Domisili (Kota / Kabupaten)
            </label>
            <div className="relative mt-2">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A7E6E]" />
              <input
                type="text"
                maxLength={80}
                value={domicile}
                onChange={(e) => setDomicile(e.target.value)}
                placeholder="Contoh: Jakarta Selatan, Bandung..."
                className="w-full rounded-full border border-[#DFD1C0] bg-white py-2.5 pl-10 pr-4 text-xs text-[#3D2C24] placeholder-[#A89184] focus:border-[#3D2C24] focus:outline-none"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setDomicile(city)}
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition cursor-pointer ${
                    domicile.toLowerCase() === city.toLowerCase()
                      ? "border-[#D97736] bg-[#D97736] text-white"
                      : "border-[#E6D9C7] bg-[#F5ECE1] text-[#6E5649] hover:border-[#3D2C24]"
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-2xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs text-red-800">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={handleSkip}
              disabled={saving}
              className="flex-1 rounded-full border border-[#3D2C24]/25 bg-white px-4 py-2.5 text-xs font-bold text-[#3D2C24] transition hover:bg-[#F2E4D4] cursor-pointer"
            >
              Lewati Dulu (Skip)
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#3D2C24] px-5 py-2.5 text-xs font-bold text-[#FAF5EE] transition hover:bg-[#D97736] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{saving ? "Menyimpan..." : "Simpan & Lanjut"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
