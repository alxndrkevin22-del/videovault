"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Eye,
  HardDrive,
  Link2,
  Lock,
  Maximize2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface StoryChapter {
  id: string;
  num: string;
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  bullets: string[];
}

const CHAPTERS: StoryChapter[] = [
  {
    id: "vault",
    num: "01",
    tag: "INFRASTRUCTURE",
    title: "500GB+ 4K Cloud Vault",
    subtitle: "Zero-Egress Streaming · Signed URLs",
    description:
      "Seluruh arsip pertunjukan 4K berkapasitas 500GB+ disimpan privat di Cloudflare R2 / S3. Tidak ada link publik permanen—setiap sesi pemutaran diterbitkan lewat Signed URL berdurasi singkat (5 menit) setelah server memverifikasi kepemilikan akun.",
    bullets: [
      "HTTP Range Streaming untuk seek 4K mulus di desktop & mobile",
      "Signed URL otomatis kedaluwarsa dalam 300 detik",
      "Siap menampung ratusan jam special show tanpa bottleneck server",
    ],
  },
  {
    id: "fullscreen",
    num: "02",
    tag: "PLAYBACK CONTROL",
    title: "Fullscreen-Only Cinema Lock",
    subtitle: "Auto-Pause & Frame Shield on Exit",
    description:
      "Untuk menekan perekaman layar kasual dan multi-window capture, tayangan hanya terbuka di dalam mode layar penuh. Begitu penonton menekan Esc atau keluar dari fullscreen, video otomatis berhenti dan layar langsung tertutup tirai pelindung.",
    bullets: [
      "Klik kanan, Picture-in-Picture, dan tombol download native diblokir",
      "Kontrol pemutar kustom berada di dalam container fullscreen terproteksi",
      "Kompatibel di macOS, Windows, Chrome, Firefox, Edge & Safari iOS",
    ],
  },
  {
    id: "watermark",
    num: "03",
    tag: "ANTI-PIRACY FORENSICS",
    title: "Dynamic Email Watermark",
    subtitle: "Moving ID · Anti-Crop · Tamper Guard",
    description:
      "Setiap penonton melihat identitas personalnya sendiri—email, Member ID, kode sesi unik (VV-XXXX), dan jam live—melayang berpindah posisi secara acak di layar, ditambah lapisan diagonal tipis anti-crop.",
    bullets: [
      "MutationObserver aktif: menyembunyikan watermark lewat DevTools otomatis mem-pause video",
      "Audit log forensik mencatat IP, waktu, dan kode sesi di Admin Dashboard",
      "Fitur Download Watermarked Copy men-burn email pembeli langsung ke file video",
    ],
  },
  {
    id: "commerce",
    num: "04",
    tag: "MONETIZATION & SCALE",
    title: "Instant Payment & Short URL API",
    subtitle: "Midtrans · Xendit · Multi-Platform Ready",
    description:
      "Dirancang untuk jualan langsung maupun lintas platform. Pembeli bisa checkout beberapa video sekaligus via QRIS, Virtual Account, atau kartu (Midtrans & Xendit), atau langsung dari Short URL (/v/vol11) yang dipasang di IG Bio, TikTok, dan Goers.",
    bullets: [
      "Webhook terverifikasi (SHA-512 Midtrans & Callback Token Xendit) langsung buka akses",
      "Admin Console lengkap: tambah katalog, pantau revenue, export CSV",
      "External Fulfillment API (/api/public/grant-access) untuk integrasi marketplace lain",
    ],
  },
];

export function ScrollStorySection({ totalGb }: { totalGb: number }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [wmTick, setWmTick] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Cross-browser scroll-driven chapter observer (Safari, Chrome, Firefox, Edge, iOS, Android)
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step-index"));
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
            }
          }
        });
      },
      {
        rootMargin: "-30% 0px -45% 0px",
        threshold: 0.1,
      }
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Gentle animation tick for the live watermark visual preview in Chapter 03
  useEffect(() => {
    const id = setInterval(() => setWmTick((t) => (t + 1) % 4), 2600);
    return () => clearInterval(id);
  }, []);

  const wmCoords = [
    { top: "18%", left: "12%" },
    { top: "58%", left: "44%" },
    { top: "24%", left: "48%" },
    { top: "62%", left: "14%" },
  ][wmTick];

  return (
    <section className="relative bg-[#111111] py-20 text-[#FDFDFD] sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Intro */}
        <div className="max-w-3xl">
          <p className="font-heading inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#FF6228]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>How HAHAHA Digital Protects Every Show</span>
          </p>
          <h2 className="font-heading mt-3 text-3xl font-bold uppercase leading-[1.08] tracking-tight text-white sm:text-5xl">
            DIBANGUN UNTUK KARYA{" "}
            <span className="font-normal italic text-[#9A9A9A]">
              ANTI-BAJAKAN &amp; SIAP SKALA BESAR
            </span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#C4C4C4] sm:text-base">
            Scroll ke bawah untuk melihat bagaimana arsitektur HAHAHA Digital
            mengamankan {totalGb}+ GB tayangan 4K dari checkout hingga layar
            penuh.
          </p>
        </div>

        {/* Mobile Quick Chapter Tabs (visible on phones/tablets < lg) */}
        <div className="mt-8 flex gap-2 overflow-x-auto pb-2 lg:hidden">
          {CHAPTERS.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`font-heading shrink-0 px-4 py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                activeIndex === idx
                  ? "bg-[#FDFDFD] text-[#060606]"
                  : "border border-white/20 bg-white/5 text-[#C4C4C4]"
              }`}
            >
              {ch.num} · {ch.tag}
            </button>
          ))}
        </div>

        {/* Desktop Split Scroll-Driven Layout + Mobile Interactive Stage */}
        <div className="mt-10 grid gap-10 lg:mt-16 lg:grid-cols-12 lg:items-start">
          {/* Right Sticky Stage (rendered FIRST on mobile so users see live visual immediately!) */}
          <div className="order-1 lg:order-2 lg:col-span-6 lg:sticky lg:top-28">
            <div className="overflow-hidden border border-white/15 bg-[#060606] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
              {/* Stage Top Chrome */}
              <div className="flex items-center justify-between border-b border-white/10 bg-[#1A1A1A] px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 bg-[#FF6228]" />
                  <span className="font-heading text-[11px] font-bold uppercase tracking-[0.14em] text-[#FDFDFD]">
                    {CHAPTERS[activeIndex].num} / {CHAPTERS[activeIndex].tag}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-[#9A9A9A]">
                  LIVE ARCHITECTURE DEMO
                </span>
              </div>

              {/* Morphing Visual Stage */}
              <div className="relative flex min-h-[320px] flex-col justify-between p-6 sm:min-h-[380px] sm:p-8">
                {/* Chapter 01 Visual: 500GB+ R2 Signed URL */}
                {activeIndex === 0 && (
                  <div className="animate-hc-reveal flex flex-1 flex-col justify-between gap-6">
                    <div className="flex items-center justify-between border border-white/15 bg-[#111111] p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center bg-[#FF6228] text-white">
                          <HardDrive className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-heading text-sm font-bold uppercase text-white">
                            Cloudflare R2 Private Bucket
                          </p>
                          <p className="font-mono text-[11px] text-[#9A9A9A]">
                            {totalGb} GB Indexed · Zero Egress Fees
                          </p>
                        </div>
                      </div>
                      <span className="bg-emerald-500/20 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300">
                        ONLINE
                      </span>
                    </div>

                    <div className="space-y-2.5 font-mono text-[11px]">
                      <div className="flex items-center justify-between border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                        <span className="text-[#9A9A9A]">1. Auth &amp; Entitlement</span>
                        <span className="text-emerald-400">VERIFIED ✓</span>
                      </div>
                      <div className="flex items-center justify-between border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                        <span className="text-[#9A9A9A]">2. Presigned Stream URL</span>
                        <span className="text-[#FF6228]">TTL 300s</span>
                      </div>
                      <div className="flex items-center justify-between border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                        <span className="text-[#9A9A9A]">3. HTTP Range 206 Seek</span>
                        <span className="text-white">4K UHD 60fps</span>
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-3 font-mono text-[10px] text-[#757575]">
                      GET /videos/open-mic-vol11.mp4?X-Amz-Expires=300&amp;X-Amz-Signature=9a8f...
                    </div>
                  </div>
                )}

                {/* Chapter 02 Visual: Fullscreen Lock */}
                {activeIndex === 1 && (
                  <div className="animate-hc-reveal flex flex-1 flex-col items-center justify-center border border-white/15 bg-gradient-to-br from-[#181818] to-[#050505] p-6 text-center">
                    <div className="flex h-16 w-16 items-center justify-center border border-[#FF6228]/50 bg-[#FF6228]/15 text-[#FF6228]">
                      <Maximize2 className="h-8 w-8" />
                    </div>
                    <p className="font-heading mt-4 text-xl font-bold uppercase text-white">
                      Fullscreen-Only Enforcement
                    </p>
                    <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#9A9A9A]">
                      Mode normal selalu terkunci. Tekan{" "}
                      <kbd className="border border-white/25 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white">
                        ESC
                      </kbd>{" "}
                      → video langsung{" "}
                      <span className="text-[#FF6228]">PAUSED &amp; HIDDEN</span>.
                    </p>
                    <div className="mt-5 grid w-full max-w-xs grid-cols-2 gap-2 text-[10px] font-mono">
                      <div className="border border-white/15 bg-black/60 py-2 text-[#C4C4C4]">
                        RIGHT-CLICK: OFF
                      </div>
                      <div className="border border-white/15 bg-black/60 py-2 text-[#C4C4C4]">
                        PIP / SAVE: BLOCKED
                      </div>
                    </div>
                  </div>
                )}

                {/* Chapter 03 Visual: Live Moving Forensic Watermark */}
                {activeIndex === 2 && (
                  <div className="animate-hc-reveal relative flex flex-1 flex-col justify-between overflow-hidden border border-white/15 bg-[#0D0D0D] p-5">
                    {/* Subtle diagonal anti-crop watermark */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-around opacity-15">
                      <span className="-rotate-12 font-mono text-xs text-white">
                        member@hahahacorp.demo · VV-9A4K2F
                      </span>
                      <span className="-rotate-12 font-mono text-xs text-white">
                        member@hahahacorp.demo · VV-9A4K2F
                      </span>
                    </div>

                    {/* Live drifting watermark pill */}
                    <div
                      style={{ top: wmCoords.top, left: wmCoords.left }}
                      className="absolute z-10 border border-white/30 bg-black/80 px-3 py-1.5 font-mono text-[11px] text-white transition-all duration-1000 ease-in-out"
                    >
                      <p className="font-bold text-[#FDFDFD]">
                        member@hahahacorp.demo
                      </p>
                      <p className="text-[9px] text-[#FF6228]">
                        ID: 8F2A91 · VV-9A4K2F · LIVE
                      </p>
                    </div>

                    <div className="relative z-10 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300">
                        <Eye className="h-3 w-3" /> TAMPER GUARD: ACTIVE
                      </span>
                      <span className="font-mono text-[10px] text-[#9A9A9A]">
                        MutationObserver
                      </span>
                    </div>

                    <div className="relative z-10 mt-36 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10px] text-[#C4C4C4]">
                      <span>STREAM: VV-XXXX</span>
                      <span className="text-[#FF6228]">DOWNLOAD: DL-XXXX BURNED</span>
                    </div>
                  </div>
                )}

                {/* Chapter 04 Visual: Midtrans/Xendit + Short URL API */}
                {activeIndex === 3 && (
                  <div className="animate-hc-reveal flex flex-1 flex-col justify-between gap-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="border border-white/15 bg-[#111111] p-4">
                        <CreditCard className="h-5 w-5 text-[#FF6228]" />
                        <p className="font-heading mt-3 text-sm font-bold uppercase text-white">
                          Midtrans &amp; Xendit
                        </p>
                        <p className="mt-1 text-[11px] text-[#9A9A9A]">
                          QRIS · Virtual Account · Card · Auto-Unlock Webhook
                        </p>
                      </div>
                      <div className="border border-white/15 bg-[#111111] p-4">
                        <Link2 className="h-5 w-5 text-[#FDFDFD]" />
                        <p className="font-heading mt-3 text-sm font-bold uppercase text-white">
                          Short URL /v/vol11
                        </p>
                        <p className="mt-1 text-[11px] text-[#9A9A9A]">
                          Direct Checkout + Click Analytics + Public JSON API
                        </p>
                      </div>
                    </div>

                    <div className="border border-white/10 bg-black p-4 font-mono text-[11px] text-[#C4C4C4]">
                      <p className="text-[#FF6228]">POST /api/public/grant-access</p>
                      <p className="mt-1 text-[#9A9A9A]">
                        {`{ "email": "buyer@domain.com", "shortCode": "vol11" }`}
                      </p>
                      <p className="mt-2 text-emerald-400">
                        → 200 OK · Access Unlocked Instantly
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Stage Progress Dots */}
              <div className="flex items-center justify-between border-t border-white/10 bg-[#141414] px-5 py-3">
                <div className="flex items-center gap-2">
                  {CHAPTERS.map((ch, i) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setActiveIndex(i)}
                      aria-label={`Chapter ${ch.num}`}
                      className={`h-1.5 transition-all cursor-pointer ${
                        activeIndex === i
                          ? "w-8 bg-[#FF6228]"
                          : "w-3 bg-white/25 hover:bg-white/50"
                      }`}
                    />
                  ))}
                </div>
                <span className="font-heading text-[11px] font-bold uppercase tracking-wider text-[#9A9A9A]">
                  {CHAPTERS[activeIndex].subtitle}
                </span>
              </div>
            </div>
          </div>

          {/* Left Scrolling Story Chapters */}
          <div className="order-2 space-y-6 lg:order-1 lg:col-span-6 lg:space-y-16 lg:pb-16">
            {CHAPTERS.map((chapter, idx) => {
              const isActive = activeIndex === idx;
              return (
                <div
                  key={chapter.id}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  data-step-index={idx}
                  onClick={() => setActiveIndex(idx)}
                  className={`cursor-pointer border-l-2 pl-6 py-4 transition-all duration-300 ${
                    isActive
                      ? "border-[#FF6228] opacity-100"
                      : "border-white/15 opacity-55 hover:opacity-85"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-heading px-2 py-0.5 text-xs font-bold ${
                        isActive
                          ? "bg-[#FF6228] text-white"
                          : "bg-white/10 text-[#C4C4C4]"
                      }`}
                    >
                      {chapter.num}
                    </span>
                    <span className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-[#9A9A9A]">
                      {chapter.tag}
                    </span>
                  </div>

                  <h3 className="font-heading mt-3 text-2xl font-bold uppercase text-white sm:text-3xl">
                    {chapter.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#C4C4C4]">
                    {chapter.description}
                  </p>

                  <ul className="mt-4 space-y-2">
                    {chapter.bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-2 text-xs text-[#E5E5E5]"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF6228]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cross-Device & Browser Compatibility Trust Strip */}
        <div className="mt-14 grid gap-4 border-t border-white/10 pt-8 text-xs text-[#9A9A9A] sm:grid-cols-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF6228]" />
            <span>
              <strong className="text-white">Multi-Device Ready:</strong> Optimal
              di macOS, Windows, iOS &amp; Android
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 shrink-0 text-[#FF6228]" />
            <span>
              <strong className="text-white">Cross-Browser:</strong> Safari,
              Chrome, Edge &amp; Firefox
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-4 w-4 shrink-0 text-[#FF6228]" />
            <span>
              <strong className="text-white">Live Sandbox Demo:</strong>{" "}
              Simulasi penuh dari checkout hingga watermark
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
