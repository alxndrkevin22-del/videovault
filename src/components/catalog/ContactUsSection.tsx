"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Headset,
  Loader2,
  Mail,
  MessageSquare,
  Send,
} from "lucide-react";
import type { ContactSettingsProps } from "../CatalogSection";

function toWaDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

interface ContactUsSectionProps {
  contactSettings?: ContactSettingsProps;
  user?: {
    fullName?: string | null;
    email?: string | null;
    phone?: string | null;
  } | null;
}

export function ContactUsSection({
  contactSettings,
  user,
}: ContactUsSectionProps) {
  const [liveContact, setLiveContact] = useState<ContactSettingsProps>({
    whatsappName: contactSettings?.whatsappName || "HAHAHA Corp Official WA",
    whatsappNumber: contactSettings?.whatsappNumber || "+62 812-3456-7890",
    emailName: contactSettings?.emailName || "HAHAHA Digital",
    emailAddress: contactSettings?.emailAddress || "onboarding@resend.dev",
    instagramUrl:
      contactSettings?.instagramUrl || "https://www.instagram.com/hahaha_corp/",
    tiktokUrl:
      contactSettings?.tiktokUrl || "https://www.tiktok.com/@hahaha_corp",
    youtubeUrl:
      contactSettings?.youtubeUrl || "https://www.youtube.com/@hahaha_tv",
  });
  const [contactName, setContactName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [contactMsg, setContactMsg] = useState("");
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const contactSectionRef = useRef<HTMLDivElement | null>(null);
  const [isContactInView, setIsContactInView] = useState(false);
  const [talentZoom, setTalentZoom] = useState({ x: 50, y: 50, active: false });

  useEffect(() => {
    const el = contactSectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsContactInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (user) {
      setContactName((prev) => prev || user.fullName || "");
      setContactInfo((prev) => prev || user.email || user.phone || "");
    }
  }, [user]);

  useEffect(() => {
    const onSettingsUpdated = (e: Event) => {
      const detail = (
        e as CustomEvent<
          Partial<
            ContactSettingsProps & {
              otpWhatsappSenderName?: string;
              otpWhatsappNumber?: string;
              otpEmailSenderName?: string;
              otpEmailSenderAddress?: string;
            }
          >
        >
      ).detail;
      if (!detail) return;
      setLiveContact((prev) => ({
        whatsappName:
          detail.otpWhatsappSenderName || detail.whatsappName || prev.whatsappName,
        whatsappNumber:
          detail.otpWhatsappNumber || detail.whatsappNumber || prev.whatsappNumber,
        emailName:
          detail.otpEmailSenderName || detail.emailName || prev.emailName,
        emailAddress:
          detail.otpEmailSenderAddress || detail.emailAddress || prev.emailAddress,
        instagramUrl: detail.instagramUrl || prev.instagramUrl,
        tiktokUrl: detail.tiktokUrl || prev.tiktokUrl,
        youtubeUrl: detail.youtubeUrl || prev.youtubeUrl,
      }));
    };
    window.addEventListener("hahaha:site-settings-updated", onSettingsUpdated);
    return () =>
      window.removeEventListener(
        "hahaha:site-settings-updated",
        onSettingsUpdated
      );
  }, []);

  const handleSendContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSent(false);
    setContactSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: contactName.trim() || undefined,
          contactInfo: contactInfo.trim(),
          message: contactMsg.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setContactError(data.error || "Gagal mengirim pesan.");
        return;
      }
      setContactSent(true);
      setContactMsg("");
    } catch {
      setContactError("Koneksi terputus saat mengirim pesan.");
    } finally {
      setContactSending(false);
    }
  };

  return (
    <>
      <div className="mt-16 grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col overflow-hidden border border-[#1A1A1A] bg-[#000000] lg:col-span-7">
          <div
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.max(
                0,
                Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)
              );
              const y = Math.max(
                0,
                Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)
              );
              setTalentZoom({ x, y, active: true });
            }}
            onMouseLeave={() =>
              setTalentZoom({ x: 50, y: 50, active: false })
            }
            className="relative flex min-h-[260px] flex-1 cursor-zoom-in items-center justify-center overflow-hidden bg-[#000000] sm:min-h-[320px]"
          >
            <img
              src="https://hahahacorp.com/wp-content/uploads/2026/01/ALL-TALENT-1024x563.png"
              alt="HAHAHA Corp All Talent"
              style={{
                transformOrigin: `${talentZoom.x}% ${talentZoom.y}%`,
                transform: talentZoom.active ? "scale(1.55)" : "scale(1)",
              }}
              className="h-full w-full object-contain transition-transform duration-300 ease-out will-change-transform"
            />
          </div>
          <div className="border-t border-white/10 bg-[#0A0A0A] p-6 text-[#FDFDFD]">
            <p className="font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF6228]">
              PT Tawa Tiada Tara
            </p>
            <h4 className="font-heading mt-1 text-2xl font-bold uppercase leading-tight sm:text-3xl">
              BUKAN HANYA LUCU, TAPI JUGA BERINTEGRITAS.
            </h4>
            <p className="mt-2 max-w-lg text-xs leading-relaxed text-[#C4C4C4]">
              Setiap pembelian di HAHAHA Digital mendukung langsung komika dan
              produksi stand-up comedy original Indonesia.
            </p>
          </div>
        </div>

        <div
          id="contact-us"
          ref={contactSectionRef}
          className="grid scroll-mt-24 gap-5 lg:col-span-5"
        >
          <div className="border border-[#EEEEEE] bg-[#FFFFFF] p-6 transition hover:border-[#121212]">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center bg-[#111111] text-[#FDFDFD]">
                <MessageSquare className="h-5 w-5" />
              </div>
              <span className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#757575]">
                01 / CONTACT US
              </span>
            </div>
            <h4 className="font-heading mt-4 text-lg font-bold uppercase text-[#121212]">
              Kirim Pesan ke Tim Kami
            </h4>
            <p className="mt-1 text-xs text-[#646463]">
              Ada pertanyaan soal pembelian, akses video, atau kerja sama?
              Pesanmu langsung masuk ke tim HAHAHA Corp.
            </p>

            <form onSubmit={handleSendContact} className="mt-4 space-y-2.5">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  maxLength={80}
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Nama (Opsional)"
                  className="w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="Email / No. HP (WA) *"
                  className="w-full border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                />
              </div>
              <textarea
                rows={2}
                required
                maxLength={2000}
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                placeholder="Tulis pesan kamu di sini..."
                className="w-full resize-none border border-[#CFCFCF] bg-[#FDFDFD] px-3 py-2 text-xs text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
              />

              {contactError && (
                <p className="border border-red-300 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-800">
                  {contactError}
                </p>
              )}

              {contactSent && (
                <div className="flex items-center gap-2 border border-emerald-400/60 bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-900">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span>
                    Pesan terkirim ke tim HAHAHA Corp! Kami akan segera
                    menghubungi kamu.
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={contactSending}
                className="font-heading flex w-full items-center justify-center gap-2 bg-[#000000] py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#FF6228] disabled:opacity-60 cursor-pointer"
              >
                {contactSending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{contactSending ? "MENGIRIM..." : "KIRIM PESAN"}</span>
              </button>
            </form>
          </div>

          <div className="border border-[#1A1A1A] bg-[#111111] p-6 text-[#FDFDFD]">
            <div className="flex items-center justify-between">
              <span className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF6228]">
                02 / OFFICIAL CHANNELS
              </span>
              <span className="font-heading text-[10px] uppercase tracking-wider text-[#9A9A9A]">
                FAST RESPONSE
              </span>
            </div>
            <h4 className="font-heading mt-3 text-lg font-bold uppercase text-white">
              Hubungi Langsung
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-[#C4C4C4]">
              Butuh respon cepat? Chat langsung via WhatsApp atau kirim email
              lewat Gmail.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <a
                href={`https://wa.me/${toWaDigits(liveContact.whatsappNumber)}?text=${encodeURIComponent("Halo tim HAHAHA Digital, saya mau tanya seputar video vault.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between border border-white/15 bg-[#1A1A1A] p-3.5 transition hover:border-[#25D366] hover:bg-[#1E2A22]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center bg-[#25D366] text-black">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4 fill-current"
                      aria-hidden="true"
                    >
                      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .16 5.33.16 11.9c0 2.1.55 4.15 1.59 5.96L0 24l6.31-1.65a11.86 11.86 0 0 0 5.75 1.47h.01c6.57 0 11.9-5.33 11.9-11.9 0-3.18-1.24-6.17-3.45-8.44Zm-8.46 18.32h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.85 9.85 0 0 1-1.51-5.27c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.46-4.44 9.9-9.9 9.9Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
                    </svg>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#9A9A9A] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#25D366]" />
                </div>
                <div className="mt-3">
                  <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#9A9A9A]">
                    WhatsApp Official
                  </p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-white">
                    {liveContact.whatsappNumber}
                  </p>
                </div>
              </a>

              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(liveContact.emailAddress)}&su=${encodeURIComponent("Pertanyaan — HAHAHA Digital")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between border border-white/15 bg-[#1A1A1A] p-3.5 transition hover:border-[#FF6228] hover:bg-[#241814]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center bg-[#FF6228] text-white">
                    <Mail className="h-4 w-4" />
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#9A9A9A] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF6228]" />
                </div>
                <div className="mt-3">
                  <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#9A9A9A]">
                    Email / Gmail
                  </p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-white">
                    {liveContact.emailAddress}
                  </p>
                </div>
              </a>
            </div>

            <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="font-heading text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A9A9A]">
                Social Media
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={
                    liveContact.instagramUrl ||
                    "https://www.instagram.com/hahaha_corp/"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram Official HAHAHA Corp"
                  title="Instagram @hahaha_corp"
                  className="flex h-8 w-8 items-center justify-center border border-white/15 bg-[#1A1A1A] text-white transition hover:border-[#E1306C] hover:bg-gradient-to-tr hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 fill-current"
                    aria-hidden="true"
                  >
                    <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5Zm9.65 1.45a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z" />
                  </svg>
                </a>
                <a
                  href={
                    liveContact.tiktokUrl ||
                    "https://www.tiktok.com/@hahaha_corp"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok Official HAHAHA Corp"
                  title="TikTok @hahaha_corp"
                  className="flex h-8 w-8 items-center justify-center border border-white/15 bg-[#1A1A1A] text-white transition hover:border-[#00F2EA] hover:bg-[#000000] hover:text-[#00F2EA]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 fill-current"
                    aria-hidden="true"
                  >
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.26 8.26 0 0 0 4.76 1.5v-3.4a4.85 4.85 0 0 1-1-.22Z" />
                  </svg>
                </a>
                <a
                  href={
                    liveContact.youtubeUrl ||
                    "https://www.youtube.com/@hahaha_tv"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube Official HAHAHA TV"
                  title="YouTube @hahaha_tv"
                  className="flex h-8 w-8 items-center justify-center border border-white/15 bg-[#1A1A1A] text-white transition hover:border-[#FF0000] hover:bg-[#FF0000] hover:text-white"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 fill-current"
                    aria-hidden="true"
                  >
                    <path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.52A3.01 3.01 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.13c1.88.52 9.38.52 9.38.52s7.5 0 9.38-.52a3.01 3.01 0 0 0 2.12-2.13A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.57V8.43L15.82 12 9.6 15.57Z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          contactSectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          })
        }
        aria-label="Customer Service — Hubungi HAHAHA Corp"
        className={`group fixed bottom-4 left-4 z-30 flex items-center border border-white/20 bg-[#111111] p-2 text-[#FDFDFD] shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all duration-300 hover:border-[#FF6228] hover:bg-[#1A1A1A] sm:bottom-5 sm:left-5 cursor-pointer ${
          isContactInView
            ? "pointer-events-none translate-y-3 opacity-0"
            : "translate-y-0 opacity-50 hover:opacity-100"
        }`}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#FF6228] text-white">
          <Headset className="h-4 w-4" />
        </span>
        <span className="font-heading max-w-0 overflow-hidden whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.12em] text-white opacity-0 transition-all duration-300 group-hover:ml-2.5 group-hover:mr-1.5 group-hover:max-w-[140px] group-hover:opacity-100">
          Customer Service
        </span>
      </button>
    </>
  );
}
