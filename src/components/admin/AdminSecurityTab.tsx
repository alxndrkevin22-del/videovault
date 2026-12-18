"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  DEFAULT_SECURITY_CONFIG,
  type SecurityConfig,
} from "@/lib/security-config";

const TOGGLEABLE_CONTROLS: Array<{
  key: keyof SecurityConfig;
  title: string;
  desc: string;
  tag: string;
}> = [
  {
    key: "fullscreenOnly",
    title: "Fullscreen-Only Anti-Piracy",
    desc: "Video hanya dapat diputar pada mode layar penuh. Keluar dari fullscreen otomatis menghentikan tayangan.",
    tag: "VIDEO DRM",
  },
  {
    key: "watermarkEnabled",
    title: "Dynamic Forensic Email Watermark",
    desc: "Menampilkan email member & kode sesi unik yang bergerak otomatis di layar video serta mencatat log forensik.",
    tag: "FORENSIC",
  },
  {
    key: "antiCaptureShield",
    title: "Anti-Capture & DOM Tamper Blackout Shield",
    desc: "Otomatis menggelapkan video jika terdeteksi perpindahan tab, kehilangan fokus, atau manipulasi elemen watermark.",
    tag: "ANTI-RECORD",
  },
  {
    key: "rateLimitEnabled",
    title: "Login, OTP & Checkout Rate Limiter",
    desc: "Membatasi percobaan berulang untuk mencegah brute-force login, spam OTP, dan penyalahgunaan API.",
    tag: "API GUARD",
  },
  {
    key: "emailOtpRequired",
    title: "Verifikasi Email OTP Member Baru",
    desc: "Mewajibkan verifikasi 6-digit kode OTP ke email member saat pendaftaran akun baru.",
    tag: "AUTH GATE",
  },
];

const CORE_PROTECTIONS = [
  {
    title: "Short-Lived Signed Streaming URLs",
    desc: "Streaming video menggunakan signed URL berdurasi singkat (JWT / Cloudflare R2) agar link tidak bisa dibagikan bebas.",
    tag: "STREAMING",
  },
  {
    title: "HttpOnly JWT Session & Bcrypt Hashing",
    desc: "Sesi disimpan di cookie HttpOnly anti-XSS dan seluruh password di-hash dengan bcrypt salt.",
    tag: "AUTH CORE",
  },
  {
    title: "Xendit Webhook Callback Verification",
    desc: "Setiap notifikasi pembayaran wajib lolos verifikasi x-callback-token untuk mencegah spoofing order lunas.",
    tag: "PAYMENT",
  },
  {
    title: "Role-Based Access Control (RBAC) & Account Revoke",
    desc: "Kontrol izin granular (Super Admin / Editor / Viewer) serta fitur revoke akses member & admin real-time.",
    tag: "ACCESS",
  },
  {
    title: "TLS 1.3 HTTPS & Vercel Edge DDoS Mitigation",
    desc: "Seluruh trafik terenkripsi end-to-end HTTPS dengan proteksi mitigasi DDoS otomatis di layer edge.",
    tag: "INFRA",
  },
] as const;

export function AdminSecurityTab({ canEdit }: { canEdit: boolean }) {
  const [config, setConfig] = useState<SecurityConfig>(DEFAULT_SECURITY_CONFIG);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [minControls, setMinControls] = useState(true);
  const [minCore, setMinCore] = useState(true);

  const loadConfig = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/security?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.config) setConfig(data.config);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const persistConfig = async (next: SecurityConfig, key?: string) => {
    if (!canEdit) return;
    if (key) setSavingKey(key);
    else setSyncStatus("syncing");
    setError(null);
    setSuccess(null);

    const prev = config;
    setConfig(next);

    try {
      const [res] = await Promise.all([
        fetch("/api/admin/security", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        }),
        new Promise((r) => setTimeout(r, 380)),
      ]);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setConfig(prev);
        setError(data.error || "Gagal menyimpan pengaturan Web Security.");
        if (!key) setSyncStatus("idle");
        return;
      }
      const saved = data.config ?? next;
      setConfig(saved);
      window.dispatchEvent(
        new CustomEvent("hahaha:security-config-updated", { detail: saved })
      );
      if (!key) {
        setSyncStatus("done");
        setTimeout(() => {
          setSyncStatus((p) => (p === "done" ? "idle" : p));
        }, 1800);
      }
      setSuccess("Pengaturan Web Security berhasil diperbarui!");
    } catch {
      setConfig(prev);
      setError("Gagal terhubung ke server.");
      if (!key) setSyncStatus("idle");
    } finally {
      if (key) setSavingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-[#121212]" />
      </div>
    );
  }

  const activeToggleCount = TOGGLEABLE_CONTROLS.filter(
    (c) => config[c.key]
  ).length;
  const totalProtections = TOGGLEABLE_CONTROLS.length + CORE_PROTECTIONS.length;
  const activeTotal = activeToggleCount + CORE_PROTECTIONS.length;
  const securityScore = Math.round((activeTotal / totalProtections) * 100);
  const isFullSecure = securityScore === 100;

  return (
    <div className="mt-6 space-y-6">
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

      <div className="border border-[#DDDDDD] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinControls((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinControls((p) => !p);
            }
          }}
          className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-6 py-4 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              {isFullSecure ? (
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-[#FF6228]" />
              )}
              <div>
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                  Kontrol Keamanan &amp; Anti-Piracy
                </h2>
                <p className="text-[11px] text-[#B8B8B8]">
                  Aktif / nonaktifkan proteksi video, watermark, rate limit &amp; OTP
                </p>
              </div>
            </div>

            <div
              className={`inline-flex items-center gap-2 border px-3 py-1.5 ${
                isFullSecure
                  ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                  : "border-[#FF6228]/50 bg-[#FF6228]/15 text-[#FF6228]"
              }`}
            >
              <span className="font-heading text-[9px] font-bold uppercase tracking-[0.14em]">
                Security Score
              </span>
              <span className="font-heading text-xs font-extrabold text-white tabular-nums">
                {securityScore}%
              </span>
              <span className="font-mono text-[10px] opacity-80">
                ({activeTotal}/{totalProtections} Aktif)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                type="button"
                disabled={syncStatus === "syncing"}
                onClick={(e) => {
                  e.stopPropagation();
                  persistConfig(config);
                }}
                title="Sync Pengaturan Security"
                aria-label="Sync Pengaturan Security"
                className={`inline-flex h-8 w-8 items-center justify-center border transition-all duration-200 cursor-pointer active:scale-90 disabled:opacity-70 ${
                  syncStatus === "done"
                    ? "border-emerald-500 bg-emerald-600 text-white scale-105"
                    : syncStatus === "syncing"
                    ? "border-[#FF6228] bg-[#FF6228]/20 text-[#FF6228]"
                    : "border-white/25 bg-[#2A2A2A] text-[#FDFDFD] hover:border-[#FF6228] hover:text-[#FF6228]"
                }`}
              >
                {syncStatus === "done" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      syncStatus === "syncing" ? "animate-spin" : ""
                    }`}
                  />
                )}
              </button>
            )}
            <span className="inline-flex h-8 w-8 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minControls ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </span>
          </div>
        </div>

        {!minControls && (
          <div className="divide-y divide-[#EEEEEE]">
            {TOGGLEABLE_CONTROLS.map((item) => {
              const enabled = config[item.key];
              const busy = savingKey === item.key;
              return (
                <div
                  key={item.key}
                  className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading bg-[#111111] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FF6228]">
                        {item.tag}
                      </span>
                      <p className="font-heading text-xs font-bold uppercase tracking-wide text-[#121212]">
                        {item.title}
                      </p>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#646463]">
                      {item.desc}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!canEdit || busy}
                    onClick={() =>
                      persistConfig({ ...config, [item.key]: !enabled }, item.key)
                    }
                    className={`font-heading inline-flex shrink-0 items-center justify-center gap-2 border px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                      enabled
                        ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                        : "border-[#CFCFCF] bg-[#F5F5F5] text-[#646463] hover:border-[#000000] hover:text-[#121212]"
                    }`}
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <span
                        className={`h-2 w-2 rounded-full ${
                          enabled ? "bg-white" : "bg-[#9A9A9A]"
                        }`}
                      />
                    )}
                    <span>{enabled ? "ON · AKTIF" : "OFF · NONAKTIF"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="border border-[#DDDDDD] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinCore((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinCore((p) => !p);
            }
          }}
          className="flex flex-wrap items-center justify-between gap-3 bg-[#1A1A1A] px-6 py-4 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-emerald-400" />
            <div>
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
                Core Platform Security ({CORE_PROTECTIONS.length} Always-On)
              </h2>
              <p className="text-[11px] text-[#B8B8B8]">
                Lapisan keamanan inti server, pembayaran, enkripsi &amp; infrastruktur yang selalu aktif
              </p>
            </div>
          </div>
          <span className="inline-flex h-8 w-8 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
            {minCore ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </span>
        </div>

        {!minCore && (
          <div className="divide-y divide-[#EEEEEE]">
            {CORE_PROTECTIONS.map((item) => (
              <div
                key={item.title}
                className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading border border-[#DDDDDD] bg-[#F5F5F5] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#121212]">
                      {item.tag}
                    </span>
                    <p className="font-heading text-xs font-bold uppercase tracking-wide text-[#121212]">
                      {item.title}
                    </p>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#646463]">
                    {item.desc}
                  </p>
                </div>
                <span className="font-heading inline-flex shrink-0 items-center gap-1.5 border border-emerald-500/40 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>ALWAYS ON</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
