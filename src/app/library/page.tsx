import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  HardDrive,
  Maximize2,
  Play,
  ShieldCheck,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDuration, formatFileSize } from "@/lib/format";
import { DownloadWatermarkedButton } from "@/components/DownloadWatermarkedButton";
import { PendingOrderPoller } from "@/components/PendingOrderPoller";

export const dynamic = "force-dynamic";

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ unlocked?: string; order?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth/signin?next=/library");
  }

  const sp = await searchParams;
  const unlockedOrder = sp.unlocked || sp.order;

  const [entitlements, targetOrder] = await Promise.all([
    prisma.entitlement.findMany({
      where: { userId: user.id },
      orderBy: { grantedAt: "desc" },
      include: { video: true },
    }),
    unlockedOrder
      ? prisma.order.findFirst({
          where: { orderCode: unlockedOrder, userId: user.id },
          select: {
            status: true,
            items: { select: { videoId: true } },
          },
        })
      : Promise.resolve(null),
  ]);

  if (
    unlockedOrder &&
    (targetOrder?.status === "FAILED" || targetOrder?.status === "EXPIRED")
  ) {
    redirect(
      `/checkout/${encodeURIComponent(unlockedOrder)}?status=${targetOrder.status.toLowerCase()}`
    );
  }

  if (
    unlockedOrder &&
    targetOrder?.status === "PAID" &&
    targetOrder.items.length === 1
  ) {
    redirect(
      `/watch/${targetOrder.items[0].videoId}?unlocked=${encodeURIComponent(unlockedOrder)}`
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-[#DDDDDD] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-[#FF6228]">
            HAHAHA Digital Member Vault
          </p>
          <h1 className="font-heading mt-1 text-3xl font-bold uppercase text-[#121212] sm:text-5xl">
            MY LIBRARY{" "}
            <span className="font-normal italic text-[#757575]">
              ({entitlements.length})
            </span>
          </h1>
          <p className="mt-2 text-sm text-[#646463]">
            Signed in as{" "}
            <span className="font-mono font-semibold text-[#121212]">
              {user.email}
            </span>{" "}
            · Semua tayangan dilengkapi watermark personal.
          </p>
        </div>

        <Link
          href="/#catalog"
          className="font-heading inline-flex items-center justify-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929]"
        >
          <span>Browse More Videos</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {unlockedOrder && targetOrder?.status === "PENDING" && (
        <PendingOrderPoller
          orderCode={unlockedOrder}
          singleVideoId={
            targetOrder.items.length === 1 ? targetOrder.items[0].videoId : null
          }
        />
      )}

      {unlockedOrder && targetOrder?.status !== "PENDING" && (
        <div className="mt-6 flex items-center gap-3 border border-emerald-500/50 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-900">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
          <span>
            Order <strong className="font-mono">{unlockedOrder}</strong>{" "}
            terkonfirmasi! Video kamu sudah siap ditonton di bawah ini.
          </span>
        </div>
      )}

      {entitlements.length === 0 ? (
        <div className="mt-12 border border-[#DDDDDD] bg-[#FFFFFF] p-12 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#9A9A9A]" />
          <h2 className="font-heading mt-4 text-xl font-bold uppercase text-[#121212]">
            Library Masih Kosong
          </h2>
          <p className="mt-1.5 text-sm text-[#646463]">
            Pilih tayangan dari katalog dan selesaikan pembayaran untuk membuka
            streaming fullscreen ber-watermark.
          </p>
          <Link
            href="/#catalog"
            className="font-heading mt-6 inline-flex items-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] hover:bg-[#292929]"
          >
            <span>Lihat Koleksi Video</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {entitlements.map(({ id, video, grantedAt }) => (
            <article
              key={id}
              className="flex flex-col overflow-hidden border border-[#EEEEEE] bg-[#FFFFFF] transition hover:border-[#CFCFCF] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
            >
              <div className="flex items-center justify-between bg-[#1A1A1A] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#FDFDFD]">
                <span className="font-heading">{video.category}</span>
                <span className="text-[#C4C4C4]">{video.resolution}</span>
              </div>

              <div className="relative aspect-square bg-[#111111]">
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-3 text-xs text-[#757575]">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(video.durationSec)}
                  </span>
                  <span className="flex items-center gap-1">
                    <HardDrive className="h-3.5 w-3.5" />
                    {formatFileSize(video.fileSizeMb)}
                  </span>
                </div>

                <h3 className="font-heading mt-3 text-xl font-bold uppercase leading-tight text-[#121212]">
                  {video.title}
                </h3>
                <p className="mt-1 text-xs text-[#757575]">
                  Unlocked {new Date(grantedAt).toLocaleDateString("en-GB")}
                </p>

                <Link
                  href={`/watch/${video.id}`}
                  className="font-heading mt-5 flex items-center justify-center gap-2 bg-[#000000] py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Play in Fullscreen</span>
                  <Maximize2 className="h-3.5 w-3.5" />
                </Link>

                <DownloadWatermarkedButton videoId={video.id} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
