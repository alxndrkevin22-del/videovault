"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RefreshCw, Wrench } from "lucide-react";

export interface InitialMaintenanceState {
  maintenanceEnabled: boolean;
  maintenanceUntil: string | null;
  maintenanceMessage: string;
  maintenanceActive: boolean;
}

const SPLASH_SEEN_KEY = "hahaha_vault_intro_seen";
const LOGO_URL = "https://hahahacorp.com/wp-content/uploads/2024/03/Logo-3-1.png";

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

export function VaultGateOverlay({
  initialMaintenance,
}: {
  initialMaintenance: InitialMaintenanceState;
}) {
  const pathname = usePathname() || "/";
  const isBypassPath =
    pathname.startsWith("/admin") || pathname.startsWith("/auth/signin");

  const [maintenance, setMaintenance] =
    useState<InitialMaintenanceState>(initialMaintenance);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [checkingStatus, setCheckingStatus] = useState(false);

  const [splashPhase, setSplashPhase] = useState<"playing" | "exiting" | "done">(
    () => (isBypassPath || initialMaintenance.maintenanceActive ? "done" : "playing")
  );

  const fetchMaintenanceStatus = useCallback(async () => {
    try {
      setCheckingStatus(true);
      const res = await fetch("/api/site-settings", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setMaintenance({
        maintenanceEnabled: Boolean(data.maintenanceEnabled),
        maintenanceUntil: data.maintenanceUntil ?? null,
        maintenanceMessage:
          data.maintenanceMessage || initialMaintenance.maintenanceMessage,
        maintenanceActive: Boolean(data.maintenanceActive),
      });
      setNowMs(Date.now());
    } catch {
      // ignore transient network errors
    } finally {
      setCheckingStatus(false);
    }
  }, [initialMaintenance.maintenanceMessage]);

  // Fetch live status on mount & poll every 15s while maintenance is active
  useEffect(() => {
    fetchMaintenanceStatus();
  }, [fetchMaintenanceStatus]);

  useEffect(() => {
    if (!maintenance.maintenanceActive) return;
    const pollId = setInterval(() => {
      fetchMaintenanceStatus();
    }, 15_000);
    return () => clearInterval(pollId);
  }, [maintenance.maintenanceActive, fetchMaintenanceStatus]);

  // 1-second tick for countdown + auto-unlock when timer hits zero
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

  // Fast entry splash animation once per browser tab session
  useLayoutEffect(() => {
    if (isBypassPath || maintenance.maintenanceActive) {
      setSplashPhase("done");
      return;
    }
    try {
      if (sessionStorage.getItem(SPLASH_SEEN_KEY) === "1") {
        setSplashPhase("done");
        return;
      }
      sessionStorage.setItem(SPLASH_SEEN_KEY, "1");
    } catch {
      // ignore storage errors in private mode
    }

    const exitTimer = setTimeout(() => setSplashPhase("exiting"), 1550);
    const doneTimer = setTimeout(() => setSplashPhase("done"), 1850);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [isBypassPath, maintenance.maintenanceActive]);

  const showMaintenance = !isBypassPath && maintenance.maintenanceActive;
  const showSplash = !isBypassPath && !showMaintenance && splashPhase !== "done";

  // Lock body scroll while overlay is visible
  useEffect(() => {
    if (!showMaintenance && !showSplash) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [showMaintenance, showSplash]);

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
        className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-[#000000] hc-techgrid px-6 py-10 text-[#FDFDFD]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div className="h-72 w-72 rounded-full bg-[#FF6228]/15 blur-[110px]" />
        </div>

        {/* Top status pill */}
        <div className="relative z-10 inline-flex items-center gap-2 border border-white/15 bg-white/5 px-4 py-1.5 backdrop-blur-sm">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF6228]" />
          <span className="font-heading text-[11px] font-bold uppercase tracking-[0.2em] text-[#FDFDFD]">
            SERVER MAINTENANCE · TEMPORARILY OFFLINE
          </span>
        </div>

        {/* Center lockup + countdown */}
        <div className="relative z-10 flex max-w-xl flex-col items-center text-center">
          <div className="flex items-center justify-center gap-4 sm:gap-5">
            <img
              src={LOGO_URL}
              alt="HAHAHA Corp"
              className="h-11 w-auto object-contain sm:h-14"
            />
            <span className="h-8 w-[2px] bg-[#FF6228] sm:h-10" />
            <span className="font-heading text-xl font-bold uppercase tracking-[0.24em] text-[#FDFDFD] sm:text-3xl">
              DIGITAL VAULT
            </span>
          </div>

          <div className="mt-8 inline-flex items-center gap-2 text-[#FF6228]">
            <Wrench className="h-4 w-4" />
            <span className="font-heading text-xs font-bold uppercase tracking-[0.18em]">
              WEBSITE SEDANG DALAM PEMELIHARAAN
            </span>
          </div>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">
            {maintenance.maintenanceMessage}
          </p>

          {parts ? (
            <div className="mt-7 w-full max-w-md border border-white/15 bg-white/[0.04] px-5 py-6 backdrop-blur-md">
              <p className="font-heading text-[10px] font-bold uppercase tracking-[0.22em] text-white/50">
                PERKIRAAN WAKTU AKTIF KEMBALI
              </p>

              <div className="mt-4 flex items-center justify-center gap-2.5 sm:gap-4 tabular-nums">
                {parts.days > 0 && (
                  <>
                    <div className="flex min-w-[56px] flex-col items-center border border-white/10 bg-black/60 px-3 py-2.5">
                      <span className="font-heading text-2xl font-bold text-[#FDFDFD] sm:text-4xl">
                        {String(parts.days).padStart(2, "0")}
                      </span>
                      <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">
                        HARI
                      </span>
                    </div>
                    <span className="font-heading text-2xl font-bold text-[#FF6228]">
                      :
                    </span>
                  </>
                )}

                <div className="flex min-w-[60px] flex-col items-center border border-white/10 bg-black/60 px-3 py-2.5 sm:min-w-[74px]">
                  <span className="font-heading text-2xl font-bold text-[#FDFDFD] sm:text-4xl">
                    {parts.hours}
                  </span>
                  <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">
                    JAM
                  </span>
                </div>

                <span className="font-heading text-2xl font-bold text-[#FF6228]">
                  :
                </span>

                <div className="flex min-w-[60px] flex-col items-center border border-white/10 bg-black/60 px-3 py-2.5 sm:min-w-[74px]">
                  <span className="font-heading text-2xl font-bold text-[#FDFDFD] sm:text-4xl">
                    {parts.minutes}
                  </span>
                  <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">
                    MENIT
                  </span>
                </div>

                <span className="font-heading text-2xl font-bold text-[#FF6228]">
                  :
                </span>

                <div className="flex min-w-[60px] flex-col items-center border border-white/10 bg-black/60 px-3 py-2.5 sm:min-w-[74px]">
                  <span className="font-heading text-2xl font-bold text-[#FF6228] sm:text-4xl">
                    {parts.seconds}
                  </span>
                  <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">
                    DETIK
                  </span>
                </div>
              </div>

              {targetWib && (
                <p className="mt-4 text-xs text-white/60">
                  Estimasi aktif kembali:{" "}
                  <span className="font-semibold text-[#FDFDFD]">
                    {targetWib}
                  </span>
                </p>
              )}
            </div>
          ) : (
            <div className="mt-7 border border-white/15 bg-white/[0.04] px-6 py-5 backdrop-blur-md">
              <p className="text-xs text-white/70">
                Estimasi selesai akan segera diumumkan.
              </p>
              <button
                type="button"
                onClick={fetchMaintenanceStatus}
                disabled={checkingStatus}
                className="font-heading mt-4 inline-flex items-center gap-2 border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FDFDFD] transition hover:border-[#FF6228] hover:bg-[#FF6228] disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${checkingStatus ? "animate-spin" : ""}`}
                />
                <span>Cek Status Server</span>
              </button>
            </div>
          )}
        </div>

        {/* Bottom subtle credit + Admin Sign In */}
        <div className="relative z-10 flex flex-col items-center gap-2">
          <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-white/40">
            powered by alexanderkevin
          </p>
          <Link
            href="/auth/signin?next=/admin"
            className="text-[10px] uppercase tracking-[0.18em] text-white/30 transition hover:text-white/70"
          >
            Admin Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (showSplash) {
    return (
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#000000] hc-techgrid px-6 transition-all duration-300 ease-out ${
          splashPhase === "exiting"
            ? "pointer-events-none scale-[1.02] opacity-0"
            : "opacity-100"
        }`}
      >
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-64 w-64 rounded-full bg-[#FF6228]/15 blur-[100px]" />
        </div>

        <div className="relative z-10 flex flex-col items-center">
          {/* Logo -> vertical accent divider -> DIGITAL VAULT */}
          <div className="flex items-center justify-center gap-3.5 sm:gap-5">
            <img
              src={LOGO_URL}
              alt="HAHAHA Corp"
              className="animate-splash-logo h-11 w-auto object-contain sm:h-14"
            />
            <span className="animate-splash-divider h-7 w-[2px] bg-[#FF6228] sm:h-9" />
            <span className="animate-splash-title font-heading text-xl font-bold uppercase tracking-[0.24em] text-[#FDFDFD] sm:text-3xl">
              DIGITAL VAULT
            </span>
          </div>

          {/* Minimal loading bar */}
          <div className="mt-6 h-[2px] w-40 overflow-hidden bg-white/10">
            <div className="animate-splash-progress h-full w-full bg-[#FF6228]" />
          </div>

          {/* Small powered-by credit */}
          <p className="animate-splash-powered mt-4 text-[10px] font-medium uppercase tracking-[0.26em] text-white/45 sm:text-[11px]">
            powered by alexanderkevin
          </p>
        </div>
      </div>
    );
  }

  return null;
}
