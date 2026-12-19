"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Eye, Loader2, Lock, Music2, RefreshCw, ShieldCheck, X } from "lucide-react";
import { useApp } from "./AppContext";

export interface InitialMaintenanceState {
  maintenanceEnabled: boolean;
  maintenanceUntil: string | null;
  maintenanceMessage: string;
  maintenanceActive: boolean;
}

type SplashPhase = "logo" | "reveal" | "spinning" | "unlocked" | "opening" | "done";

let hasPlayedVaultSplash = false;
const LOGO_URL = "https://hahahacorp.com/wp-content/uploads/2024/03/Logo-3-1.png";
const DIAL_TICKS = Array.from({ length: 24 }, (_, i) => i * 15);
const VAULT_LEAKING_NOTES = [
  { glyph: "♪", side: "left", top: "18%", delay: "0s", duration: "5.2s", accent: true },
  { glyph: "♫", side: "right", top: "24%", delay: "1.0s", duration: "5.6s", accent: false },
  { glyph: "♬", side: "left", top: "62%", delay: "2.0s", duration: "5.8s", accent: false },
  { glyph: "♪", side: "right", top: "66%", delay: "2.9s", duration: "5.1s", accent: true },
  { glyph: "♩", side: "left", top: "42%", delay: "3.8s", duration: "5.5s", accent: true },
  { glyph: "♫", side: "right", top: "44%", delay: "4.6s", duration: "5.3s", accent: false },
] as const;

function formatCountdownParts(remainingMs: number) {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    days,
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
  };
}

function formatWibTime(iso: string): string {
  try {
    return (
      new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        day: "numeric",
        month: "short",
        timeZone: "Asia/Jakarta",
      }).format(new Date(iso)) + " WIB"
    );
  } catch {
    return "";
  }
}

function VaultWheelGraphic({
  status,
  compact = false,
  className = "",
}: {
  status: "spinning" | "unlocked" | "locked";
  compact?: boolean;
  className?: string;
}) {
  const ringColor =
    status === "unlocked"
      ? "#10B981"
      : status === "locked"
      ? "#EF4444"
      : "#FF6228";

  const boltOffset = status === "unlocked" ? 10 : 0;
  const wheelAnimClass =
    status === "locked"
      ? "animate-vault-wheel-locked"
      : "animate-vault-wheel-unlock";

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full blur-[48px] transition-colors duration-500 ${
          compact ? "h-24 w-24 sm:h-28 sm:w-28" : "h-32 w-32 sm:h-40 sm:w-40"
        }`}
        style={{ backgroundColor: `${ringColor}33` }}
      />

      <svg
        viewBox="0 0 180 180"
        className={`relative drop-shadow-[0_12px_32px_rgba(0,0,0,0.85)] ${
          compact ? "h-20 w-20 sm:h-24 sm:w-24" : "h-28 w-28 sm:h-36 sm:w-36"
        }`}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="vaultBezel" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#2A2A2A" />
            <stop offset="70%" stopColor="#141414" />
            <stop offset="100%" stopColor="#090909" />
          </radialGradient>
          <linearGradient id="steelRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6B6B6B" />
            <stop offset="50%" stopColor="#2B2B2B" />
            <stop offset="100%" stopColor="#555555" />
          </linearGradient>
        </defs>

        <circle
          cx="90"
          cy="90"
          r="82"
          fill="url(#vaultBezel)"
          stroke="url(#steelRim)"
          strokeWidth="4"
        />

        {DIAL_TICKS.map((deg) => {
          const major = deg % 90 === 0;
          return (
            <line
              key={deg}
              x1="90"
              y1="14"
              x2="90"
              y2={major ? "22" : "18"}
              stroke={major ? "#D4D4D4" : "#555555"}
              strokeWidth={major ? "2" : "1.2"}
              transform={`rotate(${deg} 90 90)`}
            />
          );
        })}

        <rect
          x="85"
          y={4 + boltOffset}
          width="10"
          height="14"
          rx="2"
          fill={status === "locked" ? "#EF4444" : "#9CA3AF"}
          className="transition-all duration-500 ease-out"
        />
        <rect
          x="85"
          y={162 - boltOffset}
          width="10"
          height="14"
          rx="2"
          fill={status === "locked" ? "#EF4444" : "#9CA3AF"}
          className="transition-all duration-500 ease-out"
        />
        <rect
          x={4 + boltOffset}
          y="85"
          width="14"
          height="10"
          rx="2"
          fill={status === "locked" ? "#EF4444" : "#9CA3AF"}
          className="transition-all duration-500 ease-out"
        />
        <rect
          x={162 - boltOffset}
          y="85"
          width="14"
          height="10"
          rx="2"
          fill={status === "locked" ? "#EF4444" : "#9CA3AF"}
          className="transition-all duration-500 ease-out"
        />

        <circle
          cx="90"
          cy="90"
          r="60"
          fill="none"
          stroke={ringColor}
          strokeWidth="2.5"
          strokeOpacity="0.9"
          className="transition-colors duration-500"
        />

        <g className={wheelAnimClass} style={{ transformOrigin: "90px 90px" }}>
          <circle
            cx="90"
            cy="90"
            r="46"
            fill="none"
            stroke="url(#steelRim)"
            strokeWidth="7"
          />
          <line
            x1="90"
            y1="44"
            x2="90"
            y2="136"
            stroke="#5A5A5A"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <line
            x1="44"
            y1="90"
            x2="136"
            y2="90"
            stroke="#5A5A5A"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="90" cy="44" r="5" fill="#D4D4D4" />
          <circle cx="90" cy="136" r="5" fill="#D4D4D4" />
          <circle cx="44" cy="90" r="5" fill="#D4D4D4" />
          <circle cx="136" cy="90" r="5" fill="#D4D4D4" />

          <circle
            cx="90"
            cy="90"
            r="18"
            fill="#171717"
            stroke="url(#steelRim)"
            strokeWidth="3"
          />
          <circle cx="90" cy="90" r="6" fill={ringColor} className="transition-colors duration-500" />
        </g>
      </svg>
    </div>
  );
}

export function VaultGateOverlay({
  initialMaintenance,
}: {
  initialMaintenance: InitialMaintenanceState;
}) {
  const { user } = useApp();
  const pathname = usePathname() || "/";
  const isSuperAdmin = user?.role === "ADMIN";
  const isBypassPath =
    pathname.startsWith("/admin") || pathname.startsWith("/auth/signin");

  const [maintenance, setMaintenance] =
    useState<InitialMaintenanceState>(initialMaintenance);
  const [forcePreviewMaintenance, setForcePreviewMaintenance] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [statusDisplay, setStatusDisplay] = useState("Cek Status Server");
  const [isScrambling, setIsScrambling] = useState(false);
  const hasInteractedStatusRef = useRef(false);
  const [bgmEnabled, setBgmEnabled] = useState(false);
  const [bgmPlaying, setBgmPlaying] = useState(false);

  const [adminUnlockOpen, setAdminUnlockOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [adminUnlockError, setAdminUnlockError] = useState<string | null>(null);
  const [adminUnlocking, setAdminUnlocking] = useState(false);

  const [splashPhase, setSplashPhase] = useState<SplashPhase>(() =>
    isBypassPath || initialMaintenance.maintenanceActive || hasPlayedVaultSplash
      ? "done"
      : "logo"
  );

  const fetchMaintenanceStatus = useCallback(async (manual = false) => {
    try {
      if (manual) {
        hasInteractedStatusRef.current = true;
        setCheckingStatus(true);
        setStatusFeedback(null);
      }
      const [res] = await Promise.all([
        fetch("/api/site-settings", { cache: "no-store" }),
        manual ? new Promise((r) => setTimeout(r, 550)) : Promise.resolve(),
      ]);
      if (!res.ok) {
        if (manual) {
          setStatusFeedback("Gagal memeriksa status server. Coba lagi sesaat lagi.");
        }
        return;
      }
      const data = await res.json();
      const stillActive = Boolean(data.maintenanceActive);
      setMaintenance({
        maintenanceEnabled: Boolean(data.maintenanceEnabled),
        maintenanceUntil: data.maintenanceUntil ?? null,
        maintenanceMessage:
          data.maintenanceMessage || initialMaintenance.maintenanceMessage,
        maintenanceActive: stillActive,
      });
      setBgmEnabled(Boolean(data.bgmEnabled));
      setNowMs(Date.now());
      if (manual) {
        const checkedAt = new Intl.DateTimeFormat("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          timeZone: "Asia/Jakarta",
        }).format(new Date());
        setStatusFeedback(
          stillActive
            ? `Website masih dalam pemeliharaan / pengembangan (dicek ${checkedAt} WIB).`
            : "Server sudah aktif kembali! Membuka Digital Vault..."
        );
      }
    } catch {
      if (manual) {
        setStatusFeedback("Koneksi terputus saat memeriksa status server.");
      }
    } finally {
      if (manual) setCheckingStatus(false);
    }
  }, [initialMaintenance.maintenanceMessage]);

  useEffect(() => {
    const glyphs = "0123456789ABCDEF#$%&*+<>/[]";
    const randomChar = () => glyphs[Math.floor(Math.random() * glyphs.length)];

    if (checkingStatus) {
      setIsScrambling(true);
      const iv = window.setInterval(() => {
        const code = Array.from({ length: 12 }, randomChar).join("");
        setStatusDisplay(`DECRYPTING :: ${code}`);
      }, 40);
      return () => window.clearInterval(iv);
    }

    const target = statusFeedback || "Cek Status Server";
    if (!hasInteractedStatusRef.current) {
      setStatusDisplay(target);
      setIsScrambling(false);
      return;
    }

    setIsScrambling(true);
    let frame = 0;
    const totalFrames = 18;
    const iv = window.setInterval(() => {
      frame += 1;
      const revealCount = Math.floor((frame / totalFrames) * target.length);
      if (frame >= totalFrames) {
        setStatusDisplay(target);
        setIsScrambling(false);
        window.clearInterval(iv);
        return;
      }
      const scrambled = target
        .split("")
        .map((ch, idx) => {
          if (ch === " ") return " ";
          if (idx < revealCount) return ch;
          return randomChar();
        })
        .join("");
      setStatusDisplay(scrambled);
    }, 30);

    return () => window.clearInterval(iv);
  }, [checkingStatus, statusFeedback]);

  useEffect(() => {
    if (!statusFeedback) return;
    const t = window.setTimeout(() => setStatusFeedback(null), 10_000);
    return () => window.clearTimeout(t);
  }, [statusFeedback]);

  useEffect(() => {
    fetchMaintenanceStatus();
  }, [fetchMaintenanceStatus]);

  useEffect(() => {
    const onBgmState = (event: Event) => {
      if (event instanceof CustomEvent && event.detail) {
        const detail = event.detail as { enabled?: boolean; playing?: boolean };
        if (typeof detail.enabled === "boolean") setBgmEnabled(detail.enabled);
        if (typeof detail.playing === "boolean") setBgmPlaying(detail.playing);
      }
    };
    window.addEventListener("hahaha:bgm-state", onBgmState);
    window.dispatchEvent(new CustomEvent("hahaha:bgm-request-state"));
    return () => {
      window.removeEventListener("hahaha:bgm-state", onBgmState);
    };
  }, []);

  useEffect(() => {
    if (!maintenance.maintenanceActive) return;
    const pollId = setInterval(() => {
      fetchMaintenanceStatus();
    }, 15_000);
    return () => clearInterval(pollId);
  }, [maintenance.maintenanceActive, fetchMaintenanceStatus]);

  useEffect(() => {
    if (!maintenance.maintenanceActive) return;
    const tickId = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (maintenance.maintenanceUntil) {
        const target = new Date(maintenance.maintenanceUntil).getTime();
        if (target - current <= 0) {
          setMaintenance((prev) => ({
            ...prev,
            maintenanceActive: false,
          }));
          fetchMaintenanceStatus();
        }
      }
    }, 1000);
    return () => clearInterval(tickId);
  }, [
    maintenance.maintenanceActive,
    maintenance.maintenanceUntil,
    fetchMaintenanceStatus,
  ]);

  useEffect(() => {
    if (isBypassPath || maintenance.maintenanceActive || hasPlayedVaultSplash) {
      setSplashPhase("done");
      return;
    }

    const t1 = setTimeout(() => setSplashPhase("reveal"), 1100);
    const t2 = setTimeout(() => setSplashPhase("spinning"), 1800);
    const t3 = setTimeout(() => setSplashPhase("unlocked"), 4300);
    const t4 = setTimeout(() => setSplashPhase("opening"), 5000);
    const t5 = setTimeout(() => {
      hasPlayedVaultSplash = true;
      setSplashPhase("done");
    }, 6500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [isBypassPath, maintenance.maintenanceActive]);

  const showMaintenance =
    !isBypassPath &&
    maintenance.maintenanceActive &&
    (!isSuperAdmin || forcePreviewMaintenance);
  const showSplash = !isBypassPath && !showMaintenance && splashPhase !== "done";

  useEffect(() => {
    if (!showMaintenance && !showSplash) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [showMaintenance, showSplash]);

  const closeAdminModal = useCallback(() => {
    setAdminUnlockOpen(false);
    setAdminPassword("");
    setAdminUnlockError(null);
  }, []);

  useEffect(() => {
    if (!adminUnlockOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeAdminModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [adminUnlockOpen, closeAdminModal]);

  const handleSuperAdminUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPassword || adminUnlocking) return;
    setAdminUnlocking(true);
    setAdminUnlockError(null);
    try {
      const res = await fetch("/api/auth/superadmin-unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminUnlockError(data.error || "Password Super Admin salah.");
        setAdminUnlocking(false);
        return;
      }
      window.location.href = "/admin";
    } catch {
      setAdminUnlockError("Terjadi kesalahan jaringan.");
      setAdminUnlocking(false);
    }
  };

  if (showMaintenance) {
    const remainingMs = maintenance.maintenanceUntil
      ? Math.max(0, new Date(maintenance.maintenanceUntil).getTime() - nowMs)
      : null;
    const parts =
      remainingMs !== null ? formatCountdownParts(remainingMs) : null;
    const targetWib = maintenance.maintenanceUntil
      ? formatWibTime(maintenance.maintenanceUntil)
      : "";

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Server Maintenance"
        className="fixed inset-0 z-[100] flex flex-col items-center justify-between overflow-y-auto bg-[#000000] px-4 py-6 text-[#FDFDFD] sm:px-6 sm:py-8"
      >
        <div
          aria-hidden="true"
          className="animate-vault-door-jammed pointer-events-none fixed inset-0 flex"
        >
          <div className="relative h-full w-1/2 border-r border-white/15 bg-[#080808] bg-gradient-to-br from-[#161616] via-[#0A0A0A] to-[#000000]">
            <div className="pointer-events-none absolute inset-0 hc-techgrid" />
            <span className="absolute left-4 top-6 h-2 w-2 rounded-full bg-white/15" />
            <span className="absolute left-4 bottom-6 h-2 w-2 rounded-full bg-white/15" />
          </div>
          <div className="relative h-full w-1/2 border-l border-black bg-[#080808] bg-gradient-to-bl from-[#161616] via-[#0A0A0A] to-[#000000]">
            <div className="pointer-events-none absolute inset-0 hc-techgrid" />
            <span className="absolute right-4 top-6 h-2 w-2 rounded-full bg-white/15" />
            <span className="absolute right-4 bottom-6 h-2 w-2 rounded-full bg-white/15" />
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-center gap-4 pt-1">
          {isSuperAdmin && forcePreviewMaintenance && (
            <button
              type="button"
              onClick={() => setForcePreviewMaintenance(false)}
              className="fixed right-4 top-4 z-[115] font-heading inline-flex items-center gap-1.5 border border-[#FF6228] bg-[#111111]/95 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#FF6228] shadow-xl backdrop-blur-sm transition hover:bg-[#FF6228] hover:text-white cursor-pointer"
            >
              <span>← Kembali ke Preview Web</span>
            </button>
          )}
          <div className="inline-flex items-center gap-2 border border-red-500/35 bg-red-500/10 px-3.5 py-1.5 backdrop-blur-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
            <span className="font-heading text-[10px] font-bold uppercase tracking-[0.2em] text-red-200 sm:text-[11px]">
              VAULT LOCKED · SERVER MAINTENANCE
            </span>
          </div>

          <div className="flex items-center justify-center gap-3 sm:gap-4">
            <img
              src={LOGO_URL}
              alt="HAHAHA Corp"
              className="h-8 w-auto object-contain sm:h-11"
            />
            <span className="h-8 w-[1.5px] bg-white/50 sm:h-11" />
            <span className="font-heading flex flex-col justify-center text-left text-sm font-bold uppercase leading-[1.15] tracking-[0.22em] text-[#FFFFFF] sm:text-xl">
              <span>DIGITAL</span>
              <span>VAULT</span>
            </span>
          </div>
        </div>

        <div className="relative z-10 my-4 flex w-full max-w-lg flex-col items-center text-center">
          <div className="relative flex items-center justify-center">
            {bgmEnabled && bgmPlaying && (
              <div className="pointer-events-none absolute inset-0 z-0 overflow-visible">
                {VAULT_LEAKING_NOTES.map((note, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(new CustomEvent("hahaha:bgm-toggle"))
                    }
                    aria-label="Klik note untuk mute musik"
                    title="Klik note untuk mute lagu"
                    style={{
                      top: note.top,
                      animationDelay: note.delay,
                      animationDuration: note.duration,
                    }}
                    className={`pointer-events-auto absolute left-1/2 select-none p-2 text-lg font-bold leading-none opacity-0 transition-colors duration-200 hover:text-[#FFD200] hover:[animation-play-state:paused] cursor-pointer sm:text-xl ${
                      note.side === "left"
                        ? "animate-vault-note-left"
                        : "animate-vault-note-right"
                    } ${
                      note.accent
                        ? "text-[#FF6228] drop-shadow-[0_0_8px_rgba(255,98,40,0.65)]"
                        : "text-white/90 drop-shadow-[0_0_6px_rgba(255,255,255,0.45)]"
                    }`}
                  >
                    {note.glyph}
                  </button>
                ))}
              </div>
            )}

            <div className="relative z-10">
              <VaultWheelGraphic status="locked" />
            </div>

            {bgmEnabled && !bgmPlaying && (
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent("hahaha:bgm-toggle"))
                }
                aria-label="Nyalakan musik latar"
                title="Musik dimute — klik untuk nyalakan lagi"
                className="group absolute -right-12 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white/75 opacity-50 backdrop-blur-sm transition-all duration-300 hover:border-[#FF6228] hover:text-[#FF6228] hover:opacity-100 cursor-pointer"
              >
                <span className="relative flex items-center justify-center">
                  <Music2 className="h-4 w-4" />
                  <span className="pointer-events-none absolute h-[1.5px] w-5 rotate-45 bg-current" />
                </span>
              </button>
            )}
          </div>

          <div className="animate-vault-text-reveal mt-5 flex items-center gap-2 text-red-400">
            <Lock className="h-3.5 w-3.5" />
            <p className="font-heading text-lg font-bold uppercase tracking-[0.14em] text-[#FDFDFD] sm:text-2xl">
              {parts ? "Sorry, we'll be back in" : "Sorry, we'll be back soon"}
            </p>
          </div>

          {parts ? (
            <div className="mt-4 w-full max-w-md border border-white/15 bg-black/70 px-4 py-5 backdrop-blur-md sm:px-6">
              <div className="flex items-center justify-center gap-2 sm:gap-3.5 tabular-nums">
                {parts.days > 0 && (
                  <>
                    <div className="flex min-w-[52px] flex-col items-center border border-white/10 bg-white/[0.04] px-2.5 py-2 sm:min-w-[64px]">
                      <span className="font-heading text-2xl font-bold text-[#FDFDFD] sm:text-4xl">
                        {String(parts.days).padStart(2, "0")}
                      </span>
                      <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/45">
                        HARI
                      </span>
                    </div>
                    <span className="font-heading text-xl font-bold text-[#FF6228] sm:text-2xl">
                      :
                    </span>
                  </>
                )}

                <div className="flex min-w-[54px] flex-col items-center border border-white/10 bg-white/[0.04] px-2.5 py-2 sm:min-w-[70px]">
                  <span className="font-heading text-2xl font-bold text-[#FDFDFD] sm:text-4xl">
                    {parts.hours}
                  </span>
                  <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/45">
                    JAM
                  </span>
                </div>

                <span className="font-heading text-xl font-bold text-[#FF6228] sm:text-2xl">
                  :
                </span>

                <div className="flex min-w-[54px] flex-col items-center border border-white/10 bg-white/[0.04] px-2.5 py-2 sm:min-w-[70px]">
                  <span className="font-heading text-2xl font-bold text-[#FDFDFD] sm:text-4xl">
                    {parts.minutes}
                  </span>
                  <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/45">
                    MENIT
                  </span>
                </div>

                <span className="font-heading text-xl font-bold text-[#FF6228] sm:text-2xl">
                  :
                </span>

                <div className="flex min-w-[54px] flex-col items-center border border-white/10 bg-white/[0.04] px-2.5 py-2 sm:min-w-[70px]">
                  <span className="font-heading text-2xl font-bold text-[#FF6228] sm:text-4xl">
                    {parts.seconds}
                  </span>
                  <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/45">
                    DETIK
                  </span>
                </div>
              </div>

              {targetWib && (
                <p className="mt-3 text-[11px] text-white/55">
                  Estimasi aktif kembali:{" "}
                  <span className="font-semibold text-[#FDFDFD]">
                    {targetWib}
                  </span>
                </p>
              )}
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-center border border-white/15 bg-black/70 px-5 py-4 backdrop-blur-md">
              <button
                type="button"
                onClick={() => fetchMaintenanceStatus(true)}
                disabled={checkingStatus}
                className={`inline-flex min-w-[220px] items-center justify-center gap-2 border px-4 py-2 text-xs transition-all duration-300 disabled:opacity-80 cursor-pointer ${
                  isScrambling
                    ? "border-[#FF6228] bg-[#FF6228]/20 font-mono font-bold tracking-wider text-[#FF6228] shadow-[0_0_16px_rgba(255,98,40,0.3)]"
                    : statusFeedback
                    ? "border-[#FF6228]/50 bg-[#FF6228]/15 font-medium text-[#FFD7C7] hover:border-[#FF6228]"
                    : "font-heading border-white/25 bg-white/10 font-bold uppercase tracking-[0.14em] text-[#FDFDFD] hover:border-[#FF6228] hover:bg-[#FF6228]"
                }`}
              >
                {statusFeedback && !checkingStatus && !isScrambling ? (
                  <>
                    <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#FF6228]" />
                    <span>{statusDisplay}</span>
                  </>
                ) : (
                  <>
                    <RefreshCw
                      className={`h-3.5 w-3.5 shrink-0 ${
                        checkingStatus || isScrambling ? "animate-spin" : ""
                      }`}
                    />
                    <span>{statusDisplay}</span>
                  </>
                )}
              </button>
            </div>
          )}

          <p className="mt-4 max-w-md text-xs leading-relaxed text-white/60 sm:text-sm">
            {maintenance.maintenanceMessage}
          </p>
        </div>

        <div className="relative z-20 flex items-center justify-center pt-2">
          <div className="group flex items-center gap-1.5 rounded-full border border-white/10 bg-[#060606] px-3.5 py-1.5 shadow-[0_0_28px_rgba(0,0,0,0.98)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF6228]/50 hover:bg-[#0D0D0D] hover:shadow-[0_8px_28px_rgba(255,98,40,0.22)]">
            <button
              type="button"
              onClick={() => {
                setAdminUnlockError(null);
                setAdminPassword("");
                setAdminUnlockOpen(true);
              }}
              aria-label="whytemilo22"
              className="flex shrink-0 items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 active:scale-95 cursor-pointer"
            >
              <img
                src="/whytemilo-dog.png"
                alt="whytemilo22"
                className="h-8 w-8 object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
              />
            </button>
            <img
              src="/whytemilo-wordmark.png"
              alt="powered by whytemilo22"
              className="h-6 w-auto select-none object-contain transition-opacity duration-300"
            />
          </div>
        </div>

        {adminUnlockOpen && (
          <div
            onClick={closeAdminModal}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm border border-white/20 bg-[#0B0B0B] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-[#FF6228]" />
                  <span className="font-heading text-xs font-bold uppercase tracking-[0.2em] text-white">
                    SUPER ADMIN ACCESS
                  </span>
                </div>
                <button
                  type="button"
                  onClick={closeAdminModal}
                  aria-label="Tutup"
                  className="text-white/50 transition hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSuperAdminUnlock} className="space-y-4 p-5">
                <div>
                  <label className="font-heading block text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">
                    Password Super Admin
                  </label>
                  <input
                    type="password"
                    autoFocus
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Masukkan password Super Admin"
                    className="mt-2 w-full border border-white/20 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF6228] focus:outline-none"
                  />
                </div>

                {adminUnlockError && (
                  <p className="border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {adminUnlockError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={adminUnlocking || !adminPassword}
                  className="font-heading inline-flex w-full items-center justify-center gap-2 bg-[#FF6228] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:bg-[#e5521c] disabled:opacity-50 cursor-pointer"
                >
                  {adminUnlocking && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>
                    {adminUnlocking
                      ? "MEMVERIFIKASI..."
                      : "MASUK ADMIN DASHBOARD"}
                  </span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (showSplash) {
    const isOpening = splashPhase === "opening";
    const isUnlocked = splashPhase === "unlocked" || isOpening;
    const hasRevealedTitle = splashPhase !== "logo";
    const showWheel =
      splashPhase === "spinning" ||
      splashPhase === "unlocked" ||
      splashPhase === "opening";

    return (
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-[100] overflow-hidden ${
          isOpening ? "pointer-events-none bg-transparent" : "bg-[#000000]"
        }`}
      >
        <div
          className={`absolute inset-y-0 left-0 w-1/2 border-r border-white/15 bg-[#080808] bg-gradient-to-br from-[#161616] via-[#0A0A0A] to-[#000000] transition-transform duration-[1500ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
            isOpening ? "-translate-x-full" : "translate-x-0"
          }`}
        >
          <div className="pointer-events-none absolute inset-0 hc-techgrid" />
          <span className="absolute left-5 top-6 h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="absolute left-5 bottom-6 h-2.5 w-2.5 rounded-full bg-white/15" />
        </div>

        <div
          className={`absolute inset-y-0 right-0 w-1/2 border-l border-black bg-[#080808] bg-gradient-to-bl from-[#161616] via-[#0A0A0A] to-[#000000] transition-transform duration-[1500ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
            isOpening ? "translate-x-full" : "translate-x-0"
          }`}
        >
          <div className="pointer-events-none absolute inset-0 hc-techgrid" />
          <span className="absolute right-5 top-6 h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="absolute right-5 bottom-6 h-2.5 w-2.5 rounded-full bg-white/15" />
        </div>

        <button
          type="button"
          onClick={() => {
            hasPlayedVaultSplash = true;
            setSplashPhase("done");
          }}
          className={`absolute right-5 top-5 z-30 text-[10px] uppercase tracking-[0.2em] text-white/35 transition hover:text-white/80 cursor-pointer ${
            isOpening ? "opacity-0" : "opacity-100"
          }`}
        >
          Skip →
        </button>

        <div
          className={`relative z-20 flex h-full w-full flex-col items-center justify-center px-6 transition-all duration-500 ${
            isOpening ? "scale-95 opacity-0" : "scale-100 opacity-100"
          }`}
        >
          <div className="flex items-center justify-center">
            <img
              src={LOGO_URL}
              alt="HAHAHA Corp"
              className="animate-splash-logo h-12 w-auto shrink-0 object-contain transition-all duration-700 sm:h-16"
            />
            <div
              className={`flex items-center overflow-hidden whitespace-nowrap transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                hasRevealedTitle
                  ? "ml-3.5 max-w-[300px] opacity-100 sm:ml-6 sm:max-w-[460px]"
                  : "ml-0 max-w-0 opacity-0"
              }`}
            >
              <span className="mr-4 h-10 w-[1.5px] shrink-0 bg-white/50 sm:mr-6 sm:h-14" />
              <span className="font-heading flex flex-col justify-center text-left text-xl font-bold uppercase leading-[1.15] tracking-[0.22em] text-[#FFFFFF] sm:text-3xl">
                <span>DIGITAL</span>
                <span>VAULT</span>
              </span>
            </div>
          </div>

          <div
            className={`mt-7 flex flex-col items-center transition-all duration-700 ease-out sm:mt-9 ${
              showWheel
                ? "translate-y-0 opacity-100"
                : "pointer-events-none translate-y-3 opacity-0"
            }`}
          >
            <VaultWheelGraphic
              compact
              status={isUnlocked ? "unlocked" : "spinning"}
              className="opacity-75"
            />

            <div className="mt-4 flex items-center gap-2">
              {isUnlocked ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="font-heading text-[11px] font-bold uppercase tracking-[0.24em] text-[#FFFFFF]">
                    VAULT UNLOCKED
                  </span>
                </>
              ) : (
                <>
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF6228]" />
                  <span className="font-heading text-[11px] font-bold uppercase tracking-[0.24em] text-white/85">
                    UNLOCKING VAULT...
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div
          className={`pointer-events-none absolute inset-x-0 bottom-4 z-30 flex items-center justify-center transition-opacity duration-500 ${
            isOpening ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#060606] px-3.5 py-1.5 shadow-[0_0_28px_rgba(0,0,0,0.98)]">
            <img
              src="/whytemilo-dog.png"
              alt="whytemilo22"
              className="h-8 w-8 shrink-0 object-contain"
            />
            <img
              src="/whytemilo-wordmark.png"
              alt="powered by whytemilo22"
              className="h-6 w-auto object-contain"
            />
          </div>
        </div>
      </div>
    );
  }

  if (maintenance.maintenanceActive && isSuperAdmin && !isBypassPath) {
    return (
      <div className="fixed bottom-4 left-1/2 z-[90] flex -translate-x-1/2 flex-wrap items-center justify-center gap-2.5 border border-[#FF6228]/60 bg-[#0A0A0A]/95 px-4 py-2 text-[#FDFDFD] shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-md">
        <span className="inline-flex items-center gap-1.5 font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF6228]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF6228]" />
          MAINTENANCE AKTIF · SUPER ADMIN PREVIEW
        </span>
        <button
          type="button"
          onClick={() => setForcePreviewMaintenance(true)}
          className="font-heading inline-flex items-center gap-1 border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white transition hover:border-[#FF6228] hover:text-[#FF6228] cursor-pointer"
        >
          <Eye className="h-3 w-3" />
          <span>Lihat Lock Screen</span>
        </button>
        <Link
          href="/admin"
          className="font-heading bg-[#FF6228] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white transition hover:bg-[#e5531e]"
        >
          Admin →
        </Link>
      </div>
    );
  }

  return null;
}
