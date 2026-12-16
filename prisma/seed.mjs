import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const HAHAHA_EVENTS = [
  {
    slug: "open-mic-hahaha-corp-vol-11",
    title: "OPEN MIC HAHAHA CORP VOL. 11",
    subtitle:
      "23 Oktober 2026 · Senyawa+ Space Cikini, Jakarta — Ernest Prakasa, Ge Pamungkas, Boah Sartika & Soleh Solihun",
    description:
      "Showcase Open Mic eksklusif HAHAHA Corp Vol. 11 yang menghadirkan Ernest Prakasa, Ge Pamungkas, Boah Sartika, dan Soleh Solihun dalam satu panggung intim di Senyawa+ Space Cikini, Jakarta.",
    category: "Open Mic",
    durationSec: 4800,
    fileSizeMb: 84200,
    resolution: "4K UHD · Live",
    priceIdr: 149000,
    thumbnailUrl: "https://hahahacorp.com/wp-content/uploads/2026/10/1_1-3.png",
    storageKey: "videos/open-mic-hahaha-corp-vol11.mp4",
    youtubeId: "6-5oQ3eyBS8",
    shortCode: "vol11",
    createdAt: new Date(Date.now() - 3 * 86_400_000),
  },
  {
    slug: "pertigapuluhan-rerun-priska-baru-segu",
    title: "PERTIGAPULUHAN RE-RUN — Priska Baru Segu",
    subtitle:
      "19 September · Gedung Usmar Ismail, Jakarta — Stand-Up Comedy Special",
    description:
      "Rekaman spesial pertunjukan ulang Pertigapuluhan oleh Priska Baru Segu. Mengupas keresahan usia kepala tiga, tekanan sosial, dan cerita personal khas Priska dengan komedi yang jujur dan pecah.",
    category: "Stand-Up Special",
    durationSec: 4500,
    fileSizeMb: 89500,
    resolution: "4K UHD · Special",
    priceIdr: 179000,
    thumbnailUrl: "https://hahahacorp.com/wp-content/uploads/2026/07/1_1.png",
    storageKey: "videos/pertigapuluhan-priska-baru-segu.mp4",
    youtubeId: "cv-JdR4E15g",
    shortCode: "priska",
    createdAt: new Date(Date.now() - 45 * 86_400_000),
  },
  {
    slug: "di-atas-roda-boah-sartika",
    title: "DI ATAS RODA — Boah Sartika",
    subtitle:
      "25 Juli 2026 · Gedung Usmar Ismail, Jakarta — Stand-Up Comedy Special",
    description:
      "Panggung tunggal spesial Boah Sartika bertajuk Di Atas Roda. Kelanjutan perjalanan setelah Se-Boah Perjalanan yang merangkum dinamika hidup, pendewasaan diri, dan realita sehari-hari.",
    category: "Stand-Up Special",
    durationSec: 4200,
    fileSizeMb: 78400,
    resolution: "4K UHD · Special",
    priceIdr: 169000,
    thumbnailUrl:
      "https://hahahacorp.com/wp-content/uploads/2026/05/IMG_4887.jpeg",
    storageKey: "videos/di-atas-roda-boah-sartika.mp4",
    youtubeId: "lbp8QVgkiNA",
    shortCode: "boah",
    createdAt: new Date(Date.now() - 62 * 86_400_000),
  },
  {
    slug: "mungkin-ada-benarnya-tour-arie-kriting",
    title: "MUNGKIN ADA BENARNYA TOUR — Arie Kriting",
    subtitle:
      "Juli 2026 · Special Tour Edition — Stand-Up Comedy Special Arie Kriting",
    description:
      "Edisi tur Stand-Up Comedy Special Mungkin Ada Benarnya dari Arie Kriting. Menyajikan materi observasi sosial tajam, kisah perjalanan tur lintas kota, dan punchline khas Indonesia Timur.",
    category: "Comedy Tour",
    durationSec: 5100,
    fileSizeMb: 96800,
    resolution: "4K UHD · Tour Cut",
    priceIdr: 199000,
    thumbnailUrl: "https://hahahacorp.com/wp-content/uploads/2026/05/1_1.jpg",
    storageKey: "videos/mungkin-ada-benarnya-tour-arie-kriting.mp4",
    youtubeId: "m2BIJZeaJZk",
    shortCode: "arie-tour",
    createdAt: new Date(Date.now() - 75 * 86_400_000),
  },
  {
    slug: "mungkin-ada-benarnya-jakarta-arie-kriting",
    title: "MUNGKIN ADA BENARNYA (JAKARTA) — Arie Kriting",
    subtitle:
      "2 Mei 2026 · Graha Bhakti Budaya, Jakarta — Stand-Up Comedy Special",
    description:
      "Pertunjukan utama Mungkin Ada Benarnya di Graha Bhakti Budaya, Taman Ismail Marzuki, Jakarta. Full show dengan tata panggung teatrikal dan kualitas audio-video sinematik.",
    category: "Stand-Up Special",
    durationSec: 5400,
    fileSizeMb: 102400,
    resolution: "4K UHD · Master",
    priceIdr: 189000,
    thumbnailUrl:
      "https://hahahacorp.com/wp-content/uploads/2026/02/IMG_1677.png",
    storageKey: "videos/mungkin-ada-benarnya-jakarta-arie-kriting.mp4",
    youtubeId: "A_k740C0sg0",
    shortCode: "arie-jkt",
    createdAt: new Date(Date.now() - 120 * 86_400_000),
  },
  {
    slug: "hahaha-corp-open-mic-vol-10",
    title: "HAHAHA CORP OPEN MIC VOL. 10",
    subtitle:
      "14 Agustus 2026 · Senyawa+ Space Cikini, Lt. 3 — HAHAHA Corp Showcase",
    description:
      "Edisi ke-10 dari rangkaian Open Mic rutin HAHAHA Corp di Senyawa+ Space Cikini. Dipenuhi uji materi baru, roasting spontan, dan energi panggung komedi yang intim.",
    category: "Open Mic",
    durationSec: 4100,
    fileSizeMb: 68200,
    resolution: "4K UHD · Live",
    priceIdr: 129000,
    thumbnailUrl:
      "https://hahahacorp.com/wp-content/uploads/2026/08/IMG_9891.png",
    storageKey: "videos/open-mic-hahaha-corp-vol10.mp4",
    youtubeId: "evAd0gB4HQA",
    shortCode: "vol10",
    createdAt: new Date(Date.now() - 90 * 86_400_000),
  },
];

async function main() {
  const newSlugs = HAHAHA_EVENTS.map((v) => v.slug);

  // Remove old placeholder catalog items so only real HAHAHA Corp events appear
  await prisma.video.deleteMany({
    where: {
      slug: { notIn: newSlugs },
    },
  });

  for (const video of HAHAHA_EVENTS) {
    await prisma.video.upsert({
      where: { slug: video.slug },
      update: video,
      create: video,
    });
  }

  const demoEmail = "member@videovault.demo";
  const passwordHash = await bcrypt.hash("DemoPass123!", 10);

  await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      email: demoEmail,
      fullName: "Demo Member",
      phone: "+6281234567890",
      passwordHash,
      role: "MEMBER",
    },
  });

  const adminEmail = "admin@hahahacorp.demo";
  const adminPasswordHash = await bcrypt.hash("AdminPass123!", 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN" },
    create: {
      email: adminEmail,
      fullName: "HAHAHA Corp Admin",
      phone: "+628111000222",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });

  // Seed 2 ready-to-test sample promotions
  await prisma.promotion.upsert({
    where: { code: "ERNEST15" },
    update: {},
    create: {
      name: "Referral Ernest Prakasa",
      type: "REFERRAL_CODE",
      discountPercent: 15,
      code: "ERNEST15",
      maxUses: 100,
      isActive: true,
    },
  });

  const existingFirstPurchase = await prisma.promotion.findFirst({
    where: { type: "PURCHASE_NTH", nthPurchase: 1 },
  });
  if (!existingFirstPurchase) {
    await prisma.promotion.create({
      data: {
        name: "Welcome Pembelian Pertama",
        type: "PURCHASE_NTH",
        discountPercent: 15,
        nthPurchase: 1,
        isActive: true,
      },
    });
  }

  const existingBundle2 = await prisma.promotion.findFirst({
    where: { type: "BUNDLE", minItems: 2 },
  });
  if (!existingBundle2) {
    await prisma.promotion.create({
      data: {
        name: "Bundle Hemat 2+ Show",
        type: "BUNDLE",
        discountPercent: 10,
        minItems: 2,
        isActive: true,
      },
    });
  }

  const existingBundle3 = await prisma.promotion.findFirst({
    where: { type: "BUNDLE", minItems: 3 },
  });
  if (!existingBundle3) {
    await prisma.promotion.create({
      data: {
        name: "All-Access Bundle (3+ Show)",
        type: "BUNDLE",
        discountPercent: 20,
        minItems: 3,
        isActive: true,
      },
    });
  }

  const labelCount = await prisma.catalogLabelRule.count();
  if (labelCount === 0) {
    await prisma.catalogLabelRule.createMany({
      data: [
        {
          label: "NEW RELEASE",
          priority: 1,
          isActive: true,
          showAsPopup: true,
          releasedWithinDays: 30,
          scopeType: "ALL",
        },
        {
          label: "MOST POPULAR",
          priority: 2,
          isActive: true,
          showAsPopup: false,
          topSalesRank: 1,
          minSales: 1,
          scopeType: "ALL",
        },
        {
          label: "FAN FAVORITE",
          priority: 3,
          isActive: true,
          showAsPopup: false,
          topClicksRank: 1,
          minClicks: 1,
          scopeType: "ALL",
        },
        {
          label: "TOUR EDITION",
          priority: 4,
          isActive: true,
          showAsPopup: false,
          scopeType: "CATEGORY",
          scopeCategory: "Comedy Tour",
        },
        {
          label: "BEST VALUE",
          priority: 5,
          isActive: true,
          showAsPopup: false,
          maxPriceIdr: 150000,
          scopeType: "ALL",
        },
        {
          label: "FULL SHOW 4K",
          priority: 6,
          isActive: true,
          showAsPopup: false,
          resolutionContains: "4K",
          scopeType: "ALL",
        },
      ],
    });
  } else {
    const popupCount = await prisma.catalogLabelRule.count({
      where: { showAsPopup: true },
    });
    if (popupCount === 0) {
      await prisma.catalogLabelRule.updateMany({
        where: { label: "NEW RELEASE" },
        data: { showAsPopup: true },
      });
    }
  }

  console.log(
    "Seeded 6 HAHAHA Corp events, demo member, demo admin, 4 promos, and 6 auto-label rules."
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
