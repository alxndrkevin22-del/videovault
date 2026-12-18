"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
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

type CoreProtectionId = "streaming" | "auth" | "payment" | "rbac" | "infra";

interface AuditCheckResult {
  id: CoreProtectionId;
  status: "pass" | "warn" | "fail";
  detail: string;
  latencyMs?: number;
}

interface SecurityAuditResponse {
  overallStatus: "SECURE" | "ATTENTION" | "ALERT";
  summary: string;
  checkedAt: string;
  durationMs: number;
  passedCore: number;
  totalCore: number;
  activeControls: number;
  totalControls: number;
  checks: AuditCheckResult[];
}

const CORE_PROTECTIONS: Array<{
  id: CoreProtectionId;
  title: string;
  desc: string;
  tag: string;
}> = [
  {
    id: "streaming",
    title: "Short-Lived Signed Streaming URLs",
    desc: "Streaming video menggunakan signed URL berdurasi singkat (JWT / Cloudflare R2) agar link tidak bisa dibagikan bebas.",
    tag: "STREAMING",
  },
  {
    id: "auth",
    title: "HttpOnly JWT Session & Bcrypt Hashing",
    desc: "Sesi disimpan di cookie HttpOnly anti-XSS dan seluruh password di-hash dengan bcrypt salt.",
    tag: "AUTH CORE",
  },
  {
    id: "payment",
    title: "Xendit Webhook Callback Verification",
    desc: "Setiap notifikasi pembayaran wajib lolos verifikasi x-callback-token untuk mencegah spoofing order lunas.",
    tag: "PAYMENT",
  },
  {
    id: "rbac",
    title: "Role-Based Access Control (RBAC) & Account Revoke",
    desc: "Kontrol izin granular (Super Admin / Editor / Viewer) serta fitur revoke akses member & admin real-time.",
    tag: "ACCESS",
  },
  {
    id: "infra",
    title: "TLS 1.3 HTTPS & Vercel Edge DDoS Mitigation",
    desc: "Seluruh trafik terenkripsi end-to-end HTTPS dengan proteksi mitigasi DDoS otomatis di layer edge.",
    tag: "INFRA",
  },
];

export function AdminSecurityTab({ canEdit }: { canEdit: boolean }) {
  const [config, setConfig] = useState<SecurityConfig>(DEFAULT_SECURITY_CONFIG);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [minControls, setMinControls] = useState(true);
  const [minCore, setMinCore] = useState(true);
  const [auditState, setAuditState] = useState<"idle" | "scanning" | "done">("idle");
  const [auditResult, setAuditResult] = useState<SecurityAuditResponse | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);

  const runSecurityAudit = async () => {
    setAuditState("scanning");
    setAuditError(null);
    try {
      const [res] = await Promise.all([
        fetch("/api/admin/security", {
          method: "POST",
          cache: "no-store",
        }),
        new Promise((r) => setTimeout(r, 550)),
      ]);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuditError(data.error || "Gagal menjalankan pemeriksaan keamanan.");
        setAuditState("idle");
        return;
      }
      setAuditResult(data as SecurityAuditResponse);
      setMinCore(false);
      setAuditState("done");
      setTimeout(() => {
        setAuditState((p) => (p === "done" ? "idle" : p));
      }, 2200);
    } catch {
      setAuditError("Tidak dapat terhubung ke server untuk pemeriksaan keamanan.");
      setAuditState("idle");
    }
  };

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
          <div className="flex flex-wrap items-center gap-3">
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

            {auditResult && (
              <div
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-heading text-[10px] font-bold uppercase tracking-wider ${
                  auditResult.overallStatus === "SECURE"
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : auditResult.overallStatus === "ATTENTION"
                    ? "border-amber-400/50 bg-amber-400/15 text-amber-300"
                    : "border-red-500/50 bg-red-500/15 text-red-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    auditResult.overallStatus === "SECURE"
                      ? "bg-emerald-400"
                      : auditResult.overallStatus === "ATTENTION"
                      ? "bg-amber-400"
                      : "bg-red-400"
                  }`}
                />
                <span>
                  {auditResult.overallStatus === "SECURE"
                    ? "AMAN"
                    : auditResult.overallStatus === "ATTENTION"
                    ? "AMAN · STAGING"
                    : "PERINGATAN"}
                </span>
                <span className="font-mono text-[9px] opacity-80">
                  ·{" "}
                  {new Date(auditResult.checkedAt).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Asia/Jakarta",
                  })}{" "}
                  WIB
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={auditState === "scanning"}
              onClick={(e) => {
                e.stopPropagation();
                runSecurityAudit();
              }}
              title="Jalankan live security check sekarang"
              aria-label="Jalankan live security check"
              className={`group font-heading inline-flex h-8 items-center gap-2 border px-3 text-[10px] font-extrabold uppercase tracking-[0.12em] transition-all duration-200 cursor-pointer active:scale-95 disabled:cursor-wait ${
                auditState === "scanning"
                  ? "border-[#FF6228] bg-[#FF6228]/20 text-[#FF6228] shadow-[0_0_12px_rgba(255,98,40,0.3)]"
                  : auditState === "done"
                  ? "border-emerald-500 bg-emerald-600 text-white shadow-[0_0_12px_rgba(16,185,129,0.35)]"
                  : "border-[#FF6228]/70 bg-gradient-to-r from-[#111111] via-[#1C1C1C] to-[#111111] text-[#FDFDFD] hover:border-[#FF6228] hover:bg-[#FF6228] hover:from-[#FF6228] hover:to-[#FF6228] hover:text-[#000000] hover:shadow-[0_0_14px_rgba(255,98,40,0.35)]"
              }`}
            >
              {auditState === "scanning" ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#FF6228]" />
              ) : auditState === "done" ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-white" />
              ) : (
                <Activity className="h-3.5 w-3.5 text-[#FF6228] transition-colors group-hover:text-[#000000]" />
              )}
              <span>
                {auditState === "scanning"
                  ? "SCANNING..."
                  : auditState === "done"
                  ? "TERVERIFIKASI"
                  : auditResult
                  ? "RE-SCAN"
                  : "CEK KEAMANAN"}
              </span>
            </button>

            <span className="inline-flex h-8 w-8 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minCore ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </span>
          </div>
        </div>

        {auditError && (
          <div className="border-t border-red-300 bg-red-50 px-6 py-3 text-xs text-red-800">
            {auditError}
          </div>
        )}

        {!minCore && (
          <div>
            {auditResult && (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 border-b px-6 py-3.5 ${
                  auditResult.overallStatus === "SECURE"
                    ? "border-emerald-200 bg-emerald-50/80"
                    : auditResult.overallStatus === "ATTENTION"
                    ? "border-amber-200 bg-amber-50/80"
                    : "border-red-200 bg-red-50/80"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {auditResult.overallStatus === "SECURE" ? (
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  ) : auditResult.overallStatus === "ATTENTION" ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  )}
                  <div>
                    <p
                      className={`font-heading text-xs font-extrabold uppercase tracking-wider ${
                        auditResult.overallStatus === "SECURE"
                          ? "text-emerald-900"
                          : auditResult.overallStatus === "ATTENTION"
                          ? "text-amber-900"
                          : "text-red-900"
                      }`}
                    >
                      {auditResult.overallStatus === "SECURE"
                        ? "Hasil Live Scan: Website Aman & Semua Proteksi Berjalan"
                        : auditResult.overallStatus === "ATTENTION"
                        ? "Hasil Live Scan: Website Aman (Beberapa Catatan Staging/Opsional)"
                        : "Hasil Live Scan: Terdeteksi Masalah Keamanan"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#3A3A3A]">
                      {auditResult.summary}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#333333]">
                  <span className="border border-black/15 bg-white px-2 py-1">
                    Core: {auditResult.passedCore}/{auditResult.totalCore} Pass
                  </span>
                  <span className="border border-black/15 bg-white px-2 py-1">
                    Controls: {auditResult.activeControls}/{auditResult.totalControls} ON
                  </span>
                  <span className="border border-black/15 bg-white px-2 py-1">
                    {auditResult.durationMs}ms ·{" "}
                    {new Date(auditResult.checkedAt).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      timeZone: "Asia/Jakarta",
                    })}{" "}
                    WIB
                  </span>
                </div>
              </div>
            )}

            <div className="divide-y divide-[#EEEEEE]">
              {CORE_PROTECTIONS.map((item) => {
                const check = auditResult?.checks.find((c) => c.id === item.id);
                return (
                  <div
                    key={item.id}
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
                      {check && (
                        <p
                          className={`mt-1.5 flex items-center gap-1.5 font-mono text-[11px] ${
                            check.status === "pass"
                              ? "text-emerald-700"
                              : check.status === "warn"
                              ? "text-amber-700"
                              : "text-red-700"
                          }`}
                        >
                          <span className="font-bold">›</span>
                          <span>{check.detail}</span>
                        </p>
                      )}
                    </div>
                    {check ? (
                      <span
                        className={`font-heading inline-flex shrink-0 items-center gap-1.5 border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${
                          check.status === "pass"
                            ? "border-emerald-500/40 bg-emerald-50 text-emerald-800"
                            : check.status === "warn"
                            ? "border-amber-500/40 bg-amber-50 text-amber-800"
                            : "border-red-500/40 bg-red-50 text-red-800"
                        }`}
                      >
                        {check.status === "pass" ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : check.status === "warn" ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-red-600" />
                        )}
                        <span>
                          {check.status === "pass"
                            ? "VERIFIED"
                            : check.status === "warn"
                            ? "STAGING NOTE"
                            : "FAILED"}
                        </span>
                      </span>
                    ) : (
                      <span className="font-heading inline-flex shrink-0 items-center gap-1.5 border border-emerald-500/40 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span>ALWAYS ON</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
