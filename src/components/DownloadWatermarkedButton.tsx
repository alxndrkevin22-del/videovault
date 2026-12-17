"use client";

import { useState } from "react";
import { Check, Download, Loader2 } from "lucide-react";

interface DownloadAuthResponse {
  filenameBase: string;
  downloadSource?: {
    label: string;
    url: string;
  } | null;
  video: {
    id: string;
    title: string;
    subtitle: string;
    resolution: string;
  };
  watermark: {
    email: string;
    fullName: string;
    userId: string;
    code: string;
    issuedAt: string;
  };
}

function pickSupportedMimeType(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === "undefined") {
    return { mimeType: "video/webm", ext: "webm" };
  }
  const candidates = [
    { mimeType: "video/mp4;codecs=avc1.42E01E", ext: "mp4" },
    { mimeType: "video/mp4", ext: "mp4" },
    { mimeType: "video/webm;codecs=vp9", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: "video/webm", ext: "webm" };
}

/**
 * Generates a small (~300 KB, 4-second) playable demo video with the member's
 * personal email, member ID, and forensic download code burned directly into every frame.
 */
async function generateWatermarkedDemoVideo(
  payload: DownloadAuthResponse,
  onProgress: (pct: number) => void
): Promise<{ blob: Blob; ext: string }> {
  const width = 640;
  const height = 360;
  const durationMs = 4000;
  const fps = 24;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  const { mimeType, ext } = pickSupportedMimeType();
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 600_000, // ~300 KB for 4 seconds
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error("Video encoding failed"));
  });

  recorder.start(250);
  const startTime = performance.now();
  const issuedDate = new Date(payload.watermark.issuedAt).toLocaleString("en-GB");

  await new Promise<void>((resolve) => {
    const drawFrame = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(1, elapsed / durationMs);
      onProgress(Math.round(t * 100));

      // Monochrome HAHAHA Corp stage backdrop
      const grad = ctx.createRadialGradient(
        width * (0.5 + 0.15 * Math.sin(t * Math.PI * 2)),
        height * 0.45,
        20,
        width / 2,
        height / 2,
        width * 0.72
      );
      grad.addColorStop(0, "#2B2B2B");
      grad.addColorStop(0.6, "#111111");
      grad.addColorStop(1, "#000000");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Animated coral-orange stage sweep
      const sweepX = -100 + t * (width + 200);
      const glow = ctx.createRadialGradient(sweepX, height * 0.35, 5, sweepX, height * 0.35, 160);
      glow.addColorStop(0, "rgba(255, 98, 40, 0.32)");
      glow.addColorStop(1, "rgba(255, 98, 40, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Editorial border frame
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, width - 36, height - 36);

      // Top brand badge
      ctx.fillStyle = "#FDFDFD";
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("HAHAHA CORP · DIGITAL VAULT DEMO DOWNLOAD", 32, 44);

      // Event Title (wrapped cleanly)
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      const titleText = payload.video.title.toUpperCase();
      ctx.fillText(
        titleText.length > 36 ? titleText.slice(0, 35) + "…" : titleText,
        width / 2,
        height / 2 - 12
      );

      ctx.fillStyle = "#FF6228";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.fillText(
        `LICENSED PERSONAL COPY · ${payload.video.resolution}`,
        width / 2,
        height / 2 + 16
      );

      // Progress bar inside demo video
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.fillRect(140, height / 2 + 36, width - 280, 4);
      ctx.fillStyle = "#FF6228";
      ctx.fillRect(140, height / 2 + 36, (width - 280) * t, 4);

      // Diagonal anti-crop ghost watermark burned into pixels
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(-0.35);
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.font = "700 15px monospace";
      ctx.textAlign = "center";
      const ghostLine = `${payload.watermark.email}  ·  ${payload.watermark.code}`;
      ctx.fillText(ghostLine, 0, -90);
      ctx.fillText(ghostLine, 0, 5);
      ctx.fillText(ghostLine, 0, 100);
      ctx.restore();

      // Moving forensic watermark pill burned into every frame
      const pillW = 260;
      const pillH = 42;
      const pillX = 36 + (width - pillW - 72) * (0.5 + 0.45 * Math.sin(t * Math.PI * 2));
      const pillY = 66 + (height - pillH - 108) * (0.5 + 0.42 * Math.cos(t * Math.PI * 1.5));

      ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
      ctx.fillRect(pillX, pillY, pillW, pillH);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1;
      ctx.strokeRect(pillX, pillY, pillW, pillH);

      ctx.fillStyle = "#FDFDFD";
      ctx.font = "700 11px monospace";
      ctx.textAlign = "left";
      ctx.fillText(payload.watermark.email, pillX + 10, pillY + 17);

      ctx.fillStyle = "#C4C4C4";
      ctx.font = "500 10px monospace";
      ctx.fillText(
        `ID:${payload.watermark.userId} · ${payload.watermark.code}`,
        pillX + 10,
        pillY + 33
      );

      // Footer forensic stamp
      ctx.fillStyle = "rgba(200,200,200,0.75)";
      ctx.font = "500 10px monospace";
      ctx.textAlign = "right";
      ctx.fillText(`ISSUED ${issuedDate}`, width - 32, height - 30);

      if (elapsed < durationMs) {
        requestAnimationFrame(drawFrame);
      } else {
        resolve();
      }
    };

    requestAnimationFrame(drawFrame);
  });

  recorder.stop();
  stream.getTracks().forEach((track) => track.stop());
  const blob = await done;
  return { blob, ext };
}

export function DownloadWatermarkedButton({ videoId }: { videoId: string }) {
  const [status, setStatus] = useState<"idle" | "authorizing" | "encoding" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    setError(null);
    setProgress(0);
    setStatus("authorizing");

    try {
      const res = await fetch(`/api/videos/${videoId}/download`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Download failed.");
        setStatus("idle");
        return;
      }

      const authData = data as DownloadAuthResponse;
      if (authData.downloadSource?.url) {
        const a = document.createElement("a");
        a.href = authData.downloadSource.url;
        a.download = `${authData.filenameBase}-${authData.downloadSource.label.replace(/\s+/g, "-")}.mp4`;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        a.remove();

        setStatus("done");
        setTimeout(() => setStatus("idle"), 2500);
        return;
      }

      setStatus("encoding");
      const { blob, ext } = await generateWatermarkedDemoVideo(
        authData,
        (pct) => setProgress(pct)
      );

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${data.filenameBase}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      setStatus("done");
      setTimeout(() => setStatus("idle"), 2500);
    } catch {
      setError("Browser tidak mendukung encoding video atau terjadi gangguan.");
      setStatus("idle");
    }
  };

  return (
    <div className="mt-2.5">
      <button
        type="button"
        onClick={handleDownload}
        disabled={status === "authorizing" || status === "encoding"}
        className="font-heading flex w-full items-center justify-center gap-2 border border-[#121212] bg-[#FFFFFF] py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#121212] transition hover:bg-[#F5F5F5] disabled:opacity-60 cursor-pointer"
      >
        {status === "authorizing" ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Authorizing...</span>
          </>
        ) : status === "encoding" ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF6228]" />
            <span>Watermarking Demo ({progress}%)</span>
          </>
        ) : status === "done" ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-700" />
            <span>Downloaded!</span>
          </>
        ) : (
          <>
            <Download className="h-3.5 w-3.5" />
            <span>Download Watermarked Demo</span>
          </>
        )}
      </button>

      {error && (
        <p className="mt-1.5 text-[11px] text-red-700">{error}</p>
      )}
    </div>
  );
}
