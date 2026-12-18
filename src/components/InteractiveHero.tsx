"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, Flame, Sparkles, Ticket } from "lucide-react";
import { HahahaWordmark } from "./HahahaWordmark";

function extractYoutubeId(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

export function InteractiveHero({
  totalGb,
  heroVideoUrl,
}: {
  totalGb: number;
  heroVideoUrl?: string | null;
}) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const customTrimmed = heroVideoUrl?.trim() || "";
  const customYoutubeId = extractYoutubeId(customTrimmed);
  const isCustomDirectVideo = Boolean(customTrimmed && !customYoutubeId);
  const youtubeId = customYoutubeId || "Hg1h6tGrCu4";

  // Smooth, Safari/mobile-safe scroll-driven progress (0 at top -> 1 after 1 viewport height)
  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const vh = window.innerHeight || 800;
      const p = Math.min(1, Math.max(0, window.scrollY / (vh * 0.85)));
      setScrollProgress(p);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const scale = 1 - scrollProgress * 0.06;
  const contentOpacity = Math.max(0, 1 - scrollProgress * 1.35);
  const contentTranslateY = scrollProgress * -36;
  const dimOverlayOpacity = 0.25 + scrollProgress * 0.65;

  return (
    <section
      data-vault-gb={totalGb}
      className="sticky top-20 z-0 h-[calc(100dvh-5rem)] min-h-[540px] w-full overflow-hidden bg-[#000000]"
    >
      {/* High-Contrast Full-Color Showreel Video Layer */}
      <div
        style={{
          transform: `scale(${scale})`,
          transition: "transform 80ms linear",
        }}
        className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform"
      >
        {isCustomDirectVideo ? (
          <video
            src={customTrimmed}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 h-full w-full object-cover contrast-110 saturate-110"
          />
        ) : (
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&loop=1&playlist=${youtubeId}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&disablekb=1&fs=0&iv_load_policy=3&cc_load_policy=0`}
            title="HAHAHA Corp Official Showreel"
            allow="autoplay; encrypted-media"
            className="absolute left-1/2 top-1/2 h-[145%] w-[145%] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2 scale-125 contrast-110 saturate-110"
          />
        )}

        {/* Balanced cinema vignette: keeps video vivid & punchy while ensuring crisp white text contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.28) 38%, rgba(0,0,0,0.58) 78%, rgba(0,0,0,0.92) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at center, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.72) 100%)",
            opacity: dimOverlayOpacity,
          }}
        />
      </div>

      {/* Foreground Editorial Content (recedes smoothly on scroll) */}
      <div
        style={{
          opacity: contentOpacity,
          transform: `translateY(${contentTranslateY}px)`,
        }}
        className="relative z-10 mx-auto flex h-full max-w-4xl flex-col items-center justify-center px-4 pb-14 text-center will-change-transform sm:px-6"
      >
        <div className="animate-hc-reveal">
          <HahahaWordmark size="lg" subtitle="DIGITAL VAULT" />
        </div>

        <p
          className="animate-hc-reveal mt-6 max-w-[600px] text-base font-medium leading-relaxed text-[#FFFFFF] drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-[18px]"
          style={{ animationDelay: "90ms" }}
        >
          Panggung digital resmi dari{" "}
          <a
            href="https://hahahacorp.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-white/60 underline-offset-4 transition hover:decoration-white"
          >
            hahahacorp.com
          </a>{" "}
          — nikmati full show stand-up comedy &amp; open mic eksklusif para
          komika terbaik Tanah Air. Bukan cuma lucu, tapi juga berintegritas.
        </p>

        <div
          className="animate-hc-reveal mt-8 flex flex-wrap items-center justify-center gap-3.5"
          style={{ animationDelay: "160ms" }}
        >
          <a
            href="#catalog"
            className="font-heading inline-flex items-center justify-center bg-[#FDFDFD] px-8 py-4 text-sm font-bold uppercase tracking-[0.1em] text-[#121212] shadow-[0_6px_24px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 hover:bg-[#E5E5E5]"
          >
            LIHAT KOLEKSI VIDEO
          </a>

          <Link
            href="/auth/signup"
            className="font-heading inline-flex items-center justify-center border border-white/60 bg-black/45 px-7 py-4 text-sm font-bold uppercase tracking-[0.1em] text-[#FDFDFD] backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-white hover:bg-black/70"
          >
            DAFTAR MEMBER
          </Link>
        </div>

        {/* Sales-driven value strip matching HAHAHA Corp identity */}
        <div
          className="animate-hc-reveal mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border border-white/20 bg-black/55 px-5 py-2.5 text-xs text-[#FDFDFD] backdrop-blur-md"
          style={{ animationDelay: "230ms" }}
        >
          <span className="font-heading inline-flex items-center gap-1.5 font-bold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-[#FF6228]" />
            100% Karya Original
          </span>
          <span className="hidden text-white/30 sm:inline">|</span>
          <span className="font-heading inline-flex items-center gap-1.5 font-bold uppercase tracking-wider">
            <Flame className="h-3.5 w-3.5 text-[#FF6228]" />
            Full Show Eksklusif
          </span>
          <span className="hidden text-white/30 sm:inline">|</span>
          <span className="font-heading inline-flex items-center gap-1.5 font-bold uppercase tracking-wider">
            <Ticket className="h-3.5 w-3.5 text-[#FF6228]" />
            Sekali Beli, Tawa Seumur Hidup
          </span>
        </div>

        {/* Scroll-Driven Cue */}
        <a
          href="#catalog"
          style={{ opacity: Math.max(0, 1 - scrollProgress * 4) }}
          className="font-heading absolute bottom-6 flex flex-col items-center gap-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#FDFDFD]/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] transition hover:text-white"
        >
          <span>Scroll To Explore</span>
          <ChevronDown className="h-4 w-4 animate-bounce text-[#FF6228]" />
        </a>
      </div>
    </section>
  );
}
