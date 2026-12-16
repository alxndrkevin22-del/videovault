import { prisma } from "./prisma";

export function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    return xff.split(",")[0].trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function checkRateLimit(
  key: string,
  maxAttempts = 5,
  windowMs = 15 * 60_000
): Promise<{ allowed: boolean; retryAfterSec?: number }> {
  try {
    const now = new Date();
    const bucket = await prisma.rateLimitBucket.findUnique({ where: { key } });
    if (!bucket) return { allowed: true };

    if (bucket.blockedUntil && bucket.blockedUntil > now) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((bucket.blockedUntil.getTime() - now.getTime()) / 1000)
      );
      return { allowed: false, retryAfterSec };
    }

    if (now.getTime() - bucket.windowStart.getTime() > windowMs) {
      return { allowed: true };
    }

    if (bucket.attempts >= maxAttempts) {
      const blockedUntil = new Date(now.getTime() + windowMs);
      await prisma.rateLimitBucket.update({
        where: { key },
        data: { blockedUntil },
      });
      return { allowed: false, retryAfterSec: Math.ceil(windowMs / 1000) };
    }

    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}

export async function recordRateLimitAttempt(
  key: string,
  maxAttempts = 5,
  windowMs = 15 * 60_000
): Promise<void> {
  try {
    const now = new Date();
    const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });

    if (!existing || now.getTime() - existing.windowStart.getTime() > windowMs) {
      await prisma.rateLimitBucket.upsert({
        where: { key },
        create: {
          key,
          attempts: 1,
          windowStart: now,
          blockedUntil: maxAttempts <= 1 ? new Date(now.getTime() + windowMs) : null,
        },
        update: {
          attempts: 1,
          windowStart: now,
          blockedUntil: null,
        },
      });
      return;
    }

    const nextAttempts = existing.attempts + 1;
    await prisma.rateLimitBucket.update({
      where: { key },
      data: {
        attempts: nextAttempts,
        blockedUntil:
          nextAttempts >= maxAttempts
            ? new Date(now.getTime() + windowMs)
            : null,
      },
    });
  } catch {
    // ignore transient rate-limit write errors
  }
}

export async function clearRateLimit(key: string): Promise<void> {
  try {
    await prisma.rateLimitBucket.delete({ where: { key } });
  } catch {
    // ignore if bucket doesn't exist
  }
}
