import { ArrowUpRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { evaluateCatalogLabels } from "@/lib/labels";
import {
  getFontClass,
  getSiteSettings,
  parseHomepageStyles,
  parseMarqueeItems,
} from "@/lib/site-settings";
import { CatalogSection } from "@/components/CatalogSection";
import { HahahaWordmark } from "@/components/HahahaWordmark";
import { InteractiveHero } from "@/components/InteractiveHero";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [rawVideos, labelRules, siteSettings] = await Promise.all([
    prisma.video.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        slug: true,
        shortCode: true,
        youtubeId: true,
        title: true,
        subtitle: true,
        description: true,
        category: true,
        durationSec: true,
        fileSizeMb: true,
        resolution: true,
        priceIdr: true,
        thumbnailUrl: true,
        shortClicks: true,
        createdAt: true,
        _count: {
          select: { entitlements: true },
        },
      },
    }),
    prisma.catalogLabelRule.findMany({
      where: { isActive: true },
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
    }),
    getSiteSettings(),
  ]);

  const { badgeByVideoId, popupMatch } = evaluateCatalogLabels(
    rawVideos.map((v) => ({
      id: v.id,
      title: v.title,
      subtitle: v.subtitle,
      description: v.description,
      slug: v.slug,
      category: v.category,
      resolution: v.resolution,
      priceIdr: v.priceIdr,
      shortClicks: v.shortClicks,
      salesCount: v._count.entitlements,
      createdAt: v.createdAt,
    })),
    labelRules
  );

  const videos = rawVideos.map((v) => ({
    id: v.id,
    slug: v.slug,
    shortCode: v.shortCode,
    youtubeId: v.youtubeId,
    title: v.title,
    subtitle: v.subtitle,
    description: v.description,
    category: v.category,
    durationSec: v.durationSec,
    fileSizeMb: v.fileSizeMb,
    resolution: v.resolution,
    priceIdr: v.priceIdr,
    thumbnailUrl: v.thumbnailUrl,
    badge: badgeByVideoId[v.id] || null,
  }));

  const totalGb = Math.round(
    videos.reduce((sum, v) => sum + v.fileSizeMb, 0) / 1000
  );
  const marqueeItems = parseMarqueeItems(siteSettings.marqueeItems);
  const hpStyles = parseHomepageStyles(siteSettings.homepageStyles);
  const isLegacyCombinedHeading =
    !siteSettings.homepageStyles &&
    siteSettings.catalogHeading === "YANG SERU-SERU DI DIGITAL VAULT";
  const resolvedHeadingMain = isLegacyCombinedHeading
    ? "YANG SERU-SERU"
    : siteSettings.catalogHeading;
  const resolvedHeadingAccent = isLegacyCombinedHeading
    ? "DI DIGITAL VAULT"
    : hpStyles.headingAccentText;

  const marqueeFontClass = getFontClass(hpStyles.marquee.font);
  const marqueeSizeClass =
    hpStyles.marquee.size === "md"
      ? "text-sm"
      : hpStyles.marquee.size === "lg"
      ? "text-base"
      : hpStyles.marquee.size === "xl"
      ? "text-lg"
      : "text-xs";

  return (
    <div className="bg-[#000000]">
      <InteractiveHero totalGb={totalGb} heroVideoUrl={siteSettings.heroVideoUrl} />

      <div className="relative z-10 overflow-hidden rounded-t-[40px] bg-[#F5F5F5] text-[#121212] shadow-[0_-24px_60px_rgba(0,0,0,0.65)]">
        <div className="overflow-hidden border-b border-[#E5E5E5] bg-[#111111] py-3.5 text-[#FDFDFD]">
          <div className="animate-hc-marquee">
            {[...marqueeItems, ...marqueeItems].map((item, idx) => (
              <span
                key={idx}
                style={{ color: hpStyles.marquee.color || "#FDFDFD" }}
                className={`${marqueeFontClass} ${marqueeSizeClass} mx-6 inline-flex items-center gap-6 uppercase tracking-[0.18em] ${
                  hpStyles.marquee.bold !== false ? "font-bold" : "font-normal"
                } ${hpStyles.marquee.italic ? "italic" : ""}`}
              >
                <span>{item}</span>
                <span className="h-1.5 w-1.5 bg-[#FF6228]" />
              </span>
            ))}
          </div>
        </div>

        <CatalogSection
          videos={videos}
          catalogHeader={{
            promoPill: siteSettings.catalogPromoPill,
            heading: resolvedHeadingMain,
            headingAccent: resolvedHeadingAccent,
            subtitle: siteSettings.catalogSubtitle,
            styles: hpStyles,
          }}
          popupPromo={
            popupMatch
              ? {
                  label: popupMatch.label,
                  videoId: popupMatch.videoId,
                  intervalMin: popupMatch.intervalMin,
                }
              : null
          }
          contactSettings={{
            whatsappName: siteSettings.otpWhatsappSenderName,
            whatsappNumber: siteSettings.otpWhatsappNumber,
            emailName: siteSettings.otpEmailSenderName,
            emailAddress: siteSettings.otpEmailSenderAddress,
            instagramUrl: siteSettings.instagramUrl,
            tiktokUrl: siteSettings.tiktokUrl,
            youtubeUrl: siteSettings.youtubeUrl,
          }}
        />
      </div>

      <footer className="relative z-10 border-t border-white/10 bg-[#0A0A0A] text-[#FDFDFD]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <HahahaWordmark size="sm" subtitle={"DIGITAL\nVAULT"} />
            <p className="mt-3 text-xs text-[#9A9A9A]">
              Part of{" "}
              <a
                href="https://hahahacorp.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[#FDFDFD] underline decoration-white/30 underline-offset-4 hover:decoration-white"
              >
                HAHAHA Corp (hahahacorp.com)
                <ArrowUpRight className="h-3 w-3" />
              </a>{" "}
              · PT Tawa Tiada Tara
            </p>
          </div>

          <div className="flex flex-col text-xs text-[#9A9A9A] sm:items-end sm:text-right">
            <p>
              &copy; {new Date().getFullYear()} HAHAHA Corp. All rights reserved.
            </p>
            <div className="mt-3 flex sm:justify-end">
              <div className="group inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#060606] px-3.5 py-1.5 shadow-[0_0_20px_rgba(0,0,0,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF6228]/50 hover:bg-[#0D0D0D] hover:shadow-[0_8px_28px_rgba(255,98,40,0.28)] cursor-default">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/whytemilo-dog.png"
                  alt="whytemilo22"
                  className="h-8 w-8 shrink-0 object-contain transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/whytemilo-wordmark.png"
                  alt="powered by whytemilo22"
                  className="h-6 w-auto select-none object-contain opacity-95 transition-opacity duration-300 group-hover:opacity-100"
                />
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
