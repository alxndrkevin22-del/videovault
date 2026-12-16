import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { verifyLocalStreamToken } from "@/lib/storage";

export async function GET(
  request: Request,
  context: { params: Promise<{ videoId: string }> }
) {
  const { videoId } = await context.params;
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Missing stream token" }, { status: 401 });
  }

  const payload = await verifyLocalStreamToken(token);
  if (!payload || payload.videoId !== videoId) {
    return NextResponse.json({ error: "Invalid or expired stream token" }, { status: 403 });
  }

  const storageRoot = path.join(process.cwd(), "storage");
  const candidateExact = path.resolve(storageRoot, payload.storageKey);
  const candidateFallback = path.resolve(storageRoot, "sample.mp4");

  // Prevent path traversal outside storageRoot
  const safeExact = candidateExact.startsWith(storageRoot) ? candidateExact : "";
  const filePath =
    safeExact && fs.existsSync(safeExact)
      ? safeExact
      : fs.existsSync(candidateFallback)
      ? candidateFallback
      : null;

  if (!filePath) {
    return NextResponse.json(
      {
        error:
          "No local video file found. Place an MP4 in storage/sample.mp4 or configure Cloudflare R2 in .env.",
      },
      { status: 404 }
    );
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = request.headers.get("range");

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 1024 * 1024 * 2, fileSize - 1);
    const chunkSize = end - start + 1;
    const nodeStream = fs.createReadStream(filePath, { start, end });

    const webStream = new ReadableStream({
      start(controller) {
        nodeStream.on("data", (chunk) => controller.enqueue(chunk));
        nodeStream.on("end", () => controller.close());
        nodeStream.on("error", (err) => controller.error(err));
      },
      cancel() {
        nodeStream.destroy();
      },
    });

    return new Response(webStream, {
      status: 206,
      headers: {
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunkSize.toString(),
        "Content-Type": "video/mp4",
        "Cache-Control": "private, no-store",
      },
    });
  }

  const nodeStream = fs.createReadStream(filePath);
  const webStream = new ReadableStream({
    start(controller) {
      nodeStream.on("data", (chunk) => controller.enqueue(chunk));
      nodeStream.on("end", () => controller.close());
      nodeStream.on("error", (err) => controller.error(err));
    },
    cancel() {
      nodeStream.destroy();
    },
  });

  return new Response(webStream, {
    status: 200,
    headers: {
      "Content-Length": fileSize.toString(),
      "Content-Type": "video/mp4",
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
    },
  });
}
