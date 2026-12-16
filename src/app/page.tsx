import { ArrowUpRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { evaluateCatalogLabels } from "@/lib/labels";
import { CatalogSection } from "@/components/CatalogSection";
import { HahahaWordmark } from "@/components/HahahaWordmark";
import { InteractiveHero } from "@/components/InteractiveHero";
import { ScrollStorySection } from "@/components/ScrollStorySection";

export const dynamic = "force-dynamic";

const MARQUEE_ITEMS = [
  "HAHAHA DIGITAL VAULT",
  "500GB+ 4K COMEDY SPECIALS",
  "ERNEST PRAKASA",
  "ARIE KRITING",
  "BOAH SARTIKA",
  "PRISKA BARU SEGU",
  "GE PAMUNGKAS",
  "SOLEH SOLIHUN",
  "FULLSCREEN PROTECTED PLAYER",
  "PERSONAL EMAIL WATERMARK",
];

export default async function HomePage() {
  const [rawVideos, labelRules] = await Promise.all([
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
  ]);

  const { badgeByVideoId, popupMatch } = evaluateCatalogLabels(
    rawVideos.map((v) => ({
      id: v.id,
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

  return (
    <div className="bg-[#000000]">
      {/* Sticky Full-Viewport High-Contrast Showreel Hero */}
      <InteractiveHero totalGb={totalGb} />

      {/* Scroll-Driven Rising Editorial Sheet gliding cleanly over the Showreel */}
      <div className="relative z-10 overflow-hidden rounded-t-[40px] bg-[#F5F5F5] text-[#121212] shadow-[0_-24px_60px_rgba(0,0,0,0.65)]">
        {/* Monochrome Marquee Strip capping the rising sheet */}
        <div className="overflow-hidden border-b border-[#E5E5E5] bg-[#111111] py-3.5 text-[#FDFDFD]">
          <div className="animate-hc-marquee">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={idx}
                className="font-heading mx-6 inline-flex items-center gap-6 text-xs font-bold uppercase tracking-[0.18em] text-[#FDFDFD]"
              >
                <span>{item}</span>
                <span className="h-1.5 w-1.5 bg-[#FF6228]" />
              </span>
            ))}
          </div>
        </div>

        <CatalogSection
          videos={videos}
          popupPromo={
            popupMatch
              ? {
                  label: popupMatch.label,
                  videoId: popupMatch.videoId,
                  intervalMin: popupMatch.intervalMin,
                }
              : null
          }
        />
      </div>

      {/* Scroll-Driven Storytelling: Anti-Piracy, 500GB+ Vault & Multi-Platform Commerce */}
      <div className="relative z-10">
        <ScrollStorySection totalGb={totalGb} />
      </div>

      {/* Dark Footer matching hahahacorp.com */}
      <footer className="relative z-10 border-t border-white/10 bg-[#0A0A0A] text-[#FDFDFD]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <HahahaWordmark size="sm" subtitle="DIGITAL" />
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

          <div className="text-xs text-[#9A9A9A] sm:text-right">
            <p className="font-heading uppercase tracking-wider text-[#FDFDFD]">
              Sandbox Demo Accounts
            </p>
            <p className="mt-1">
              Member: <code className="text-[#FDFDFD]">member@videovault.demo</code> /{" "}
              <code className="text-[#FDFDFD]">DemoPass123!</code>
            </p>
            <p className="mt-0.5">
              Admin: <code className="text-[#FDFDFD]">admin@hahahacorp.demo</code> /{" "}
              <code className="text-[#FDFDFD]">AdminPass123!</code>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
