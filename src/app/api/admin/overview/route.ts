import { NextResponse } from "next/server";
import { list } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import {
  ADMIN_ROLES,
  getEffectivePermissions,
  getExternalApiKey,
  requireAdmin,
} from "@/lib/admin";
import { evaluateCatalogLabels } from "@/lib/labels";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const [videos, orders, memberUsers, playbackLogs, promos, labelRules, adminUsers] =
    await Promise.all([
      prisma.video.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: {
              entitlements: true,
              playbackLogs: true,
            },
          },
        },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 200,
        include: {
          user: {
            select: { fullName: true, email: true },
          },
          items: {
            select: {
              priceIdr: true,
              video: {
                select: {
                  id: true,
                  title: true,
                  subtitle: true,
                  category: true,
                  thumbnailUrl: true,
                },
              },
            },
          },
        },
      }),
      prisma.user.findMany({
        where: { role: "MEMBER" },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          gender: true,
          domicile: true,
          ageGroup: true,
          isRevoked: true,
          createdAt: true,
          orders: {
            where: { status: "PAID" },
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              totalIdr: true,
              paidAt: true,
              createdAt: true,
              items: {
                select: {
                  video: {
                    select: { title: true, category: true },
                  },
                },
              },
            },
          },
          _count: {
            select: { entitlements: true },
          },
        },
      }),
      prisma.playbackLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          user: { select: { email: true, fullName: true } },
          video: { select: { title: true } },
        },
      }),
      prisma.promotion.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.catalogLabelRule.findMany({
        orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
      }),
      admin.permissions.includes("team:manage")
        ? prisma.user.findMany({
            where: { role: { in: [...ADMIN_ROLES] } },
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              email: true,
              fullName: true,
              phone: true,
              role: true,
              adminPermissions: true,
              isRevoked: true,
              createdAt: true,
            },
          })
        : Promise.resolve([]),
    ]);

  let dbSizeBytes: number | null = null;
  try {
    const res = await prisma.$queryRaw<Array<{ size_bytes: bigint | number }>>`
      SELECT pg_database_size(current_database()) AS size_bytes
    `;
    if (res[0]?.size_bytes !== undefined) {
      dbSizeBytes = Number(res[0].size_bytes);
    }
  } catch {
    dbSizeBytes = null;
  }

  let uploadedVideoBytes = 0;
  let uploadedVideoCount = 0;
  let uploadedTotalBytes = 0;
  try {
    const { blobs } = await list({ limit: 1000 });
    for (const b of blobs) {
      uploadedTotalBytes += b.size;
      if (b.pathname.startsWith("videos/")) {
        uploadedVideoBytes += b.size;
        uploadedVideoCount += 1;
      }
    }
  } catch {
    // Fallback if BLOB_READ_WRITE_TOKEN is unavailable locally
  }

  const labelEval = evaluateCatalogLabels(
    videos
      .filter((v) => v.isPublished)
      .map((v) => ({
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

  const paidOrders = orders.filter((o) => o.status === "PAID");
  const totalRevenueIdr = paidOrders.reduce((sum, o) => sum + o.totalIdr, 0);
  const catalogStorageGb = Number(
    (videos.reduce((sum, v) => sum + v.fileSizeMb, 0) / 1000).toFixed(1)
  );
  const totalStorageGb = Math.round(catalogStorageGb);
  const uploadedVideoMb = Number((uploadedVideoBytes / (1024 * 1024)).toFixed(2));
  const uploadedVideoGb = Number(
    (uploadedVideoBytes / (1024 * 1024 * 1024)).toFixed(3)
  );
  const uploadedTotalMb = Number((uploadedTotalBytes / (1024 * 1024)).toFixed(2));
  const dbSizeMb =
    dbSizeBytes !== null ? Number((dbSizeBytes / (1024 * 1024)).toFixed(2)) : null;

  const nowMs = Date.now();
  const members = memberUsers.map((m) => {
    const totalSpentIdr = m.orders.reduce((sum, o) => sum + o.totalIdr, 0);
    const categories = Array.from(
      new Set(
        m.orders.flatMap((o) => o.items.map((i) => i.video.category))
      )
    );
    const lastPurchaseAt =
      m.orders.length > 0
        ? m.orders[0].paidAt || m.orders[0].createdAt
        : null;

    return {
      id: m.id,
      fullName: m.fullName,
      email: m.email,
      phone: m.phone || "-",
      gender: m.gender || "-",
      domicile: m.domicile || "-",
      ageGroup: m.ageGroup || "-",
      isRevoked: m.isRevoked,
      createdAt: m.createdAt,
      accountAgeDays: Math.max(
        0,
        Math.floor((nowMs - new Date(m.createdAt).getTime()) / 86_400_000)
      ),
      paidOrdersCount: m.orders.length,
      ownedVideosCount: m._count.entitlements,
      totalSpentIdr,
      categories,
      lastPurchaseAt,
    };
  });

  return NextResponse.json({
    currentAdmin: {
      id: admin.id,
      email: admin.email,
      role: admin.role,
      permissions: admin.permissions,
    },
    teamMembers: adminUsers.map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone || "-",
      role: u.role,
      permissions: getEffectivePermissions(u),
      isRevoked: u.isRevoked,
      createdAt: u.createdAt,
    })),
    stats: {
      totalRevenueIdr,
      paidOrdersCount: paidOrders.length,
      pendingOrdersCount: orders.filter((o) => o.status === "PENDING").length,
      totalMembers: memberUsers.length,
      totalVideos: videos.length,
      publishedVideos: videos.filter((v) => v.isPublished).length,
      totalStorageGb,
    },
    storage: {
      uploadedVideoMb,
      uploadedVideoGb,
      uploadedVideoCount,
      uploadedTotalMb,
      vaultCapacityGb: 520,
      blobCapacityMb: 1000,
      dbSizeMb,
      dbCapacityMb: 512,
    },
    members,
    videos: videos.map((v) => ({
      id: v.id,
      slug: v.slug,
      title: v.title,
      subtitle: v.subtitle,
      description: v.description,
      category: v.category,
      durationSec: v.durationSec,
      fileSizeMb: v.fileSizeMb,
      resolution: v.resolution,
      priceIdr: v.priceIdr,
      thumbnailUrl: v.thumbnailUrl,
      storageKey: v.storageKey,
      youtubeId: v.youtubeId,
      shortCode: v.shortCode,
      shortClicks: v.shortClicks,
      isPublished: v.isPublished,
      salesCount: v._count.entitlements,
      streamsCount: v._count.playbackLogs,
      createdAt: v.createdAt,
    })),
    orders,
    playbackLogs,
    promos,
    labelRules,
    videoBadges: labelEval.badgeByVideoId,
    ruleMatches: labelEval.matchedVideoIdsByRule,
    popupMatch: labelEval.popupMatch,
    externalApiKey: getExternalApiKey(),
  });
}
