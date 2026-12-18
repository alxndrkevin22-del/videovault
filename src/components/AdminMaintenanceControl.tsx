"use client";

import { useCallback, useEffect, useState } from "react";
import { Infinity as InfinityIcon, Loader2, Power, Timer, Wrench, X } from "lucide-react";

interface MaintenanceState {
  maintenanceEnabled: boolean;
  maintenanceUntil: string | null;
  maintenanceMessage: string;
  maintenanceActive: boolean;
}

const DEFAULT_MESSAGE =
  "Kami sedang melakukan pemeliharaan server untuk pengalaman menonton yang lebih baik.";

function formatShortRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

function formatWibClock(iso: string): string {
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

export function AdminMaintenanceControl({ canEdit }: { canEdit: boolean }) {
  const [state, setState] = useState<MaintenanceState>({
    maintenanceEnabled: false,
    maintenanceUntil: null,
    maintenanceMessage: DEFAULT_MESSAGE,
    maintenanceActive: false,
  });
  const [open, setOpen] = useState(false);
  const [indefinite, setIndefinite] = useState<boolean>(false);
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [message, setMessage] = useState<string>(DEFAULT_MESSAGE);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/maintenance", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setState({
        maintenanceEnabled: Boolean(data.maintenanceEnabled),
        maintenanceUntil: data.maintenanceUntil ?? null,
        maintenanceMessage: data.maintenanceMessage || DEFAULT_MESSAGE,
        maintenanceActive: Boolean(data.maintenanceActive),
      });
      if (data.maintenanceActive && !data.maintenanceUntil) {
        setIndefinite(true);
      } else if (data.maintenanceActive && data.maintenanceUntil) {
        setIndefinite(false);
      }
      if (data.maintenanceMessage) {
        setMessage(data.maintenanceMessage);
      }
      setNowMs(Date.now());
    } catch {
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (!state.maintenanceActive) return;
    const id = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (state.maintenanceUntil) {
        const target = new Date(state.maintenanceUntil).getTime();
        if (target - current <= 0) {
          setState((prev) => ({ ...prev, maintenanceActive: false }));
          loadStatus();
        }
      }
    }, 1000);
    return () => clearInterval(id);
  }, [state.maintenanceActive, state.maintenanceUntil, loadStatus]);

  const remainingMs =
    state.maintenanceActive && state.maintenanceUntil
      ? Math.max(0, new Date(state.maintenanceUntil).getTime() - nowMs)
      : null;

  const submitToggle = async (enabled: boolean) => {
    if (!canEdit) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/maintenance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          durationMinutes:
            enabled && !indefinite
              ? Math.max(1, Number(durationMinutes) || 30)
              : 0,
          message: message.trim() || DEFAULT_MESSAGE,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengubah mode maintenance.");
        return;
      }
      setState({
        maintenanceEnabled: Boolean(json.maintenanceEnabled),
        maintenanceUntil: json.maintenanceUntil ?? null,
        maintenanceMessage: json.maintenanceMessage || DEFAULT_MESSAGE,
        maintenanceActive: Boolean(json.maintenanceActive),
      });
      setNowMs(Date.now());
      if (!enabled) {
        setOpen(false);
      }
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Pengaturan Server Maintenance Mode"
        className={`font-heading inline-flex items-center gap-2 border px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
          state.maintenanceActive
            ? "border-[#FF6228] bg-[#111111] text-[#FF6228] hover:bg-[#1E1E1E]"
            : "border-[#CFCFCF] bg-[#FFFFFF] text-[#121212] hover:border-[#000000]"
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            state.maintenanceActive
              ? "animate-pulse bg-[#FF6228]"
              : "bg-emerald-500"
          }`}
        />
        {state.maintenanceActive ? (
          <span className="tabular-nums">
            MAINTENANCE
            {remainingMs !== null ? ` · ${formatShortRemaining(remainingMs)}` : " · ∞"}
          </span>
        ) : (
          <span>SERVER LIVE</span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-xs">
          <div className="w-full max-w-md border border-[#222222] bg-[#FFFFFF] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EEEEEE] bg-[#000000] px-5 py-4 text-[#FDFDFD]">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#FF6228]" />
                <h2 className="font-heading text-sm font-bold uppercase tracking-[0.14em]">
                  SERVER MAINTENANCE MODE
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-white/60 transition hover:text-white cursor-pointer"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div
                className={`border px-4 py-3 text-xs ${
                  state.maintenanceActive
                    ? "border-[#FF6228]/40 bg-[#FF6228]/10 text-[#121212]"
                    : "border-emerald-200 bg-emerald-50 text-emerald-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading font-bold uppercase tracking-wider">
                    {state.maintenanceActive
                      ? "Website Offline — Maintenance Aktif"
                      : "Website Aktif (Normal)"}
                  </span>
                  {state.maintenanceActive && remainingMs !== null && (
                    <span className="font-mono text-xs font-bold text-[#FF6228] tabular-nums">
                      {formatShortRemaining(remainingMs)}
                    </span>
                  )}
                </div>
                {state.maintenanceActive && state.maintenanceUntil ? (
                  <p className="mt-1 text-[11px] text-[#525252]">
                    Target aktif kembali:{" "}
                    <span className="font-semibold text-[#121212]">
                      {formatWibClock(state.maintenanceUntil)}
                    </span>
                  </p>
                ) : state.maintenanceActive ? (
                  <p className="mt-1 text-[11px] text-[#525252]">
                    Mode:{" "}
                    <span className="font-semibold text-[#121212]">
                      Tanpa Batas Waktu (∞)
                    </span>{" "}
                    — tetap offline sampai dihidupkan manual.
                  </p>
                ) : null}
              </div>

              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#525252]">
                  Mode Durasi Maintenance
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setIndefinite(false)}
                    className={`font-heading inline-flex items-center justify-center gap-1.5 border py-2.5 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                      !indefinite
                        ? "border-[#000000] bg-[#000000] text-[#FDFDFD]"
                        : "border-[#DDDDDD] bg-[#FAFAFA] text-[#121212] hover:border-[#000000]"
                    }`}
                  >
                    <Timer className="h-3.5 w-3.5 text-[#FF6228]" />
                    <span>Pakai Timer</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setIndefinite(true)}
                    className={`font-heading inline-flex items-center justify-center gap-1.5 border py-2.5 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                      indefinite
                        ? "border-[#FF6228] bg-[#111111] text-[#FF6228]"
                        : "border-[#DDDDDD] bg-[#FAFAFA] text-[#121212] hover:border-[#000000]"
                    }`}
                  >
                    <InfinityIcon className="h-3.5 w-3.5" />
                    <span>Tanpa Batas Waktu</span>
                  </button>
                </div>

                {indefinite ? (
                  <div className="mt-2.5 border border-[#1A1A1A]/20 bg-[#FAFAFA] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#525252]">
                    Server akan dimatikan sementara <strong className="text-[#121212]">tanpa countdown timer</strong> dan tetap terkunci sampai kamu klik <strong className="text-[#121212]">Hidupkan Web</strong> secara manual.
                  </div>
                ) : (
                  <>
                    <div className="mt-2.5 grid grid-cols-4 gap-2">
                      {[15, 30, 60, 120].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => setDurationMinutes(mins)}
                          className={`font-heading border py-2 text-xs font-bold uppercase transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                            durationMinutes === mins
                              ? "border-[#000000] bg-[#000000] text-[#FDFDFD]"
                              : "border-[#DDDDDD] bg-[#FAFAFA] text-[#121212] hover:border-[#000000]"
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={10080}
                      disabled={!canEdit}
                      value={durationMinutes}
                      onChange={(e) =>
                        setDurationMinutes(Math.max(1, Number(e.target.value) || 1))
                      }
                      placeholder="Contoh: 30 menit"
                      className="mt-2.5 w-full border border-[#CFCFCF] bg-[#FFFFFF] px-3 py-2 text-sm text-[#121212] focus:border-[#000000] focus:outline-none disabled:bg-[#F5F5F5]"
                    />
                  </>
                )}
              </div>

              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#525252]">
                  Pesan di Layar Maintenance
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  disabled={!canEdit}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FFFFFF] px-3 py-2 text-xs text-[#121212] focus:border-[#000000] focus:outline-none disabled:bg-[#F5F5F5]"
                />
              </div>

              {error && (
                <p className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </p>
              )}

              {!canEdit ? (
                <p className="border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Akun Viewer (Read-Only) tidak memiliki izin untuk mengubah status maintenance server.
                </p>
              ) : (
                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  {state.maintenanceActive ? (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => submitToggle(true)}
                        className="font-heading flex-1 border border-[#000000] bg-[#FFFFFF] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#121212] transition hover:bg-[#F5F5F5] disabled:opacity-50 cursor-pointer"
                      >
                        {saving
                          ? "Menyimpan..."
                          : indefinite
                          ? "Update (Tanpa Batas)"
                          : "Update Timer"}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => submitToggle(false)}
                        className="font-heading inline-flex flex-1 items-center justify-center gap-1.5 bg-emerald-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                      >
                        {saving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Power className="h-3.5 w-3.5" />
                        )}
                        <span>Hidupkan Web</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => submitToggle(true)}
                      className="font-heading inline-flex w-full items-center justify-center gap-2 bg-[#FF6228] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#e5521c] disabled:opacity-50 cursor-pointer"
                    >
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Power className="h-4 w-4" />
                      )}
                      <span>
                        {indefinite
                          ? "Matikan Web (Tanpa Batas Waktu)"
                          : "Aktifkan Maintenance (Matikan Web)"}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
