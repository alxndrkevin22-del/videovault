"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Mail, Phone, X } from "lucide-react";

interface PhoneOtpStagingModalProps {
  open: boolean;
  onClose: () => void;
}

export function PhoneOtpStagingModal({
  open,
  onClose,
}: PhoneOtpStagingModalProps) {
  const [waSender, setWaSender] = useState<{
    name: string;
    number: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch("/api/site-settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.otpWhatsappNumber) {
          setWaSender({
            name: d.otpWhatsappSenderName || "HAHAHA Corp Official WA",
            number: d.otpWhatsappNumber,
          });
        }
      })
      .catch(() => {});

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-otp-staging-title"
    >
      <div
        className="w-full max-w-md border border-[#000000] bg-[#FFFFFF] shadow-[0_24px_64px_rgba(0,0,0,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-[#1A1A1A] px-5 py-4 text-[#FDFDFD]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#FF6228]" />
            <div>
              <p className="font-heading text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF6228]">
                STAGING PHASE
              </p>
              <h2
                id="phone-otp-staging-title"
                className="font-heading text-sm font-bold uppercase tracking-wider"
              >
                OTP WHATSAPP / SMS BELUM AKTIF
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemberitahuan"
            className="flex h-7 w-7 items-center justify-center border border-white/20 text-[#C4C4C4] transition hover:border-white hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6228]" />
            <p className="leading-relaxed">
              Fitur verifikasi OTP via nomor HP / WhatsApp belum tersedia pada{" "}
              <strong>Staging Phase</strong> ini, namun sudah siap diaktifkan
              pada <strong>Go-Live Phase</strong>. Silakan gunakan verifikasi{" "}
              <strong>Email OTP</strong> untuk melanjutkan.
            </p>
          </div>

          {waSender && (
            <div className="mt-3 border border-[#DDDDDD] bg-[#F5F5F5] px-3.5 py-2.5 text-[11px] text-[#4A4A4A]">
              <p className="font-heading font-bold uppercase tracking-wider text-[#121212]">
                Nomor Pengirim Go-Live Terdaftar:
              </p>
              <p className="mt-0.5 font-mono text-[#121212]">
                {waSender.name} · {waSender.number}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="font-heading mt-5 flex w-full items-center justify-center gap-2 bg-[#000000] py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929] cursor-pointer"
          >
            <Mail className="h-4 w-4" />
            <span>GUNAKAN VERIFIKASI EMAIL</span>
          </button>
        </div>
      </div>
    </div>
  );
}
