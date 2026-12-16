import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { SignJWT, jwtVerify } from "jose";

function getStreamSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "dev-change-this-to-a-long-random-secret-key-2026";
  return new TextEncoder().encode(`stream:${secret}`);
}

export interface SignedPlaybackUrlResult {
  url: string;
  expiresAt: string;
  driver: "r2" | "local";
}

function getR2Client(): S3Client {
  const endpoint =
    process.env.R2_ENDPOINT ||
    (process.env.R2_ACCOUNT_ID
      ? `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
      : undefined);

  if (!endpoint || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY) {
    throw new Error(
      "Cloudflare R2 credentials missing. Set R2_ACCOUNT_ID (or R2_ENDPOINT), R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME."
    );
  }

  return new S3Client({
    region: "auto",
    endpoint,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
  });
}

/**
 * Generates a short-lived signed playback URL for a video.
 * - In production ("r2" driver): signs a Cloudflare R2 / S3 GetObject URL (supports HTTP Range requests for 4K seeking).
 * - In local dev ("local" driver): issues a short-lived JWT-signed URL to `/api/stream/[videoId]`.
 */
export async function generateSignedVideoUrl(params: {
  videoId: string;
  storageKey: string;
  userId: string;
}): Promise<SignedPlaybackUrlResult> {
  const driver = (process.env.STORAGE_DRIVER || "local").toLowerCase();
  const ttlSeconds = Math.max(
    60,
    Number(process.env.R2_SIGNED_URL_TTL_SECONDS || "300")
  );
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();

  if (driver === "r2") {
    const client = getR2Client();
    const bucket = process.env.R2_BUCKET_NAME || "video-vault-media";
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: params.storageKey,
      ResponseContentDisposition: "inline",
    });

    const url = await getSignedUrl(client, command, { expiresIn: ttlSeconds });
    return { url, expiresAt, driver: "r2" };
  }

  // Local signed token stream (works out-of-the-box without cloud keys)
  const token = await new SignJWT({
    videoId: params.videoId,
    userId: params.userId,
    storageKey: params.storageKey,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(getStreamSecret());

  return {
    url: `/api/stream/${params.videoId}?token=${encodeURIComponent(token)}`,
    expiresAt,
    driver: "local",
  };
}

export async function verifyLocalStreamToken(token: string): Promise<{
  videoId: string;
  userId: string;
  storageKey: string;
} | null> {
  try {
    const { payload } = await jwtVerify(token, getStreamSecret());
    if (
      typeof payload.videoId !== "string" ||
      typeof payload.userId !== "string" ||
      typeof payload.storageKey !== "string"
    ) {
      return null;
    }
    return {
      videoId: payload.videoId,
      userId: payload.userId,
      storageKey: payload.storageKey,
    };
  } catch {
    return null;
  }
}
