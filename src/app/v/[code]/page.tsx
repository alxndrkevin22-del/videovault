import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, HardDrive, Maximize2, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDuration, formatFileSize, formatIdr } from "@/lib/format";
import { DirectBuyButton } from "@/components/DirectBuyButton";

export const dynamic = "force-dynamic";

export default async function ShortUrlProductPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  const video = await prisma.video.findFirst({
    where: {
      isPublished: true,
      OR: [{ shortCode: code }, { slug: code }],
    },
  });

  if (!video) {
    notFound();
  }

  // Increment click analytics counter for external short-link tracking
  const [, relatedVideos] = await Promise.all([
    prisma.video.update({
      where: { id: video.id },
      data: { shortClicks: { increment: 1 } },
    }),
    prisma.video.findMany({
      where: { isPublished: true, id: { not: video.id } },
      take: 3,
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        slug: true,
        shortCode: true,
        title: true,
        category: true,
        priceIdr: true,
        thumbnailUrl: true,
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <Link
        href="/#catalog"
        className="font-heading inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#646463] transition hover:text-[#121212]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Lihat Semua Katalog</span>
      </Link>

      <div className="mt-6 grid overflow-hidden border border-[#DDDDDD] bg-[#FFFFFF] shadow-[0_12px_32px_rgba(0,0,0,0.06)] md:grid-cols-2">
        {/* Left: Official Square Poster */}
        <div className="flex flex-col bg-[#111111]">
          <div className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#FDFDFD]">
            <span className="font-heading">{video.category}</span>
            <span className="text-[#FF6228]">{video.resolution}</span>
          </div>
          <div className="relative aspect-square w-full bg-[#111111]">
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Right: Focused Conversion Panel */}
        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-[#FF6228]">
              HAHAHA Digital Official Release
            </p>
            <h1 className="font-heading mt-2 text-2xl font-bold uppercase leading-tight text-[#121212] sm:text-3xl">
              {video.title}
            </h1>
            <p className="mt-2 text-sm font-medium text-[#646463]">
              {video.subtitle}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4 border-y border-[#EEEEEE] py-3 text-xs text-[#646463]">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#121212]" />
                {formatDuration(video.durationSec)}
              </span>
              <span className="flex items-center gap-1.5">
                <HardDrive className="h-3.5 w-3.5 text-[#121212]" />
                {formatFileSize(video.fileSizeMb)}
              </span>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#4A4A4A]">
              {video.description}
            </p>

            <div className="mt-6 space-y-2 border border-[#EEEEEE] bg-[#F5F5F5] p-4 text-xs text-[#646463]">
              <p className="flex items-center gap-2">
                <Maximize2 className="h-3.5 w-3.5 shrink-0 text-[#121212]" />
                <span>Fullscreen-only protected streaming + watermarked demo download</span>
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#FF6228]" />
                <span>Personalized member email watermark for lifetime access</span>
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-[#EEEEEE] pt-5">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="font-heading text-[10px] font-bold uppercase tracking-[0.12em] text-[#757575]">
                  Harga Spesial Digital
                </p>
                <p className="font-heading text-3xl font-bold text-[#000000]">
                  {formatIdr(video.priceIdr)}
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#757575]">
                /v/{video.shortCode || video.slug}
              </span>
            </div>

            <DirectBuyButton
              videoId={video.id}
              shortCode={video.shortCode || video.slug}
            />
          </div>
        </div>
      </div>

      {/* Cross-Sell Section: Keep direct-link visitors exploring the vault */}
      {relatedVideos.length > 0 && (
        <div className="mt-14 border-t border-[#DDDDDD] pt-10">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-[#FF6228]">
                Beli 2+ Show di Katalog &amp; Hemat Hingga 20%
              </p>
              <h2 className="font-heading mt-1 text-2xl font-bold uppercase text-[#121212]">
                SERING DITONTON BERSAMA
              </h2>
            </div>
            <Link
              href="/#catalog"
              className="font-heading text-xs font-bold uppercase tracking-wider text-[#121212] underline underline-offset-4 hover:text-[#FF6228]"
            >
              Lihat Semua Show →
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {relatedVideos.map((rel) => (
              <Link
                key={rel.id}
                href={`/v/${rel.shortCode || rel.slug}`}
                className="group flex flex-col overflow-hidden border border-[#EEEEEE] bg-[#FFFFFF] transition hover:-translate-y-1 hover:border-[#121212]"
              >
                <div className="bg-[#1A1A1A] px-3.5 py-2 font-heading text-[10px] font-bold uppercase tracking-wider text-[#FDFDFD]">
                  {rel.category}
                </div>
                <div className="aspect-square overflow-hidden bg-[#111111]">
                  <img
                    src={rel.thumbnailUrl}
                    alt={rel.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <p className="font-heading text-sm font-bold uppercase leading-snug text-[#121212] group-hover:text-[#FF6228]">
                    {rel.title}
                  </p>
                  <p className="font-heading mt-1.5 text-base font-bold text-[#000000]">
                    {formatIdr(rel.priceIdr)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
