"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  ShieldCheck,
  Volume2,
  VolumeX,
} from "lucide-react";

export interface PlaybackSessionData {
  streamUrl: string | null;
  youtubeId?: string | null;
  demoStream: boolean;
  expiresAt: string;
  driver: "r2" | "local" | "blob";
  video: {
    id: string;
    title: string;
    subtitle: string;
    resolution: string;
    durationSec: number;
  };
  watermark: {
    email: string;
    fullName: string;
    userId: string;
    code: string;
    issuedAt: string;
  };
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

export function SecureFullscreenPlayer({
  session,
}: {
  session: PlaybackSessionData;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const youtubeIframeRef = useRef<HTMLIFrameElement | null>(null);
  const demoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const watermarkRef = useRef<HTMLDivElement | null>(null);
  const ghostWatermarkRef = useRef<HTMLDivElement | null>(null);

  const isYouTube = Boolean(session.youtubeId && !session.streamUrl);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(session.demoStream ? 180 : 0);
  const [watermarkPos, setWatermarkPos] = useState({ top: 18, left: 14 });
  const [liveTime, setLiveTime] = useState("");
  const [tamperAlert, setTamperAlert] = useState(false);
  const [captureBlackout, setCaptureBlackout] = useState(false);
  const [blackoutReason, setBlackoutReason] = useState<string | null>(null);
  const [watermarkNonce, setWatermarkNonce] = useState(0);
  const [fsError, setFsError] = useState<string | null>(null);

  // Helper to command the embedded YouTube IFrame via YouTube Player postMessage API
  const sendYouTubeCommand = useCallback((func: string, args: unknown[] = []) => {
    const iframe = youtubeIframeRef.current;
    if (!iframe?.contentWindow) return;
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "*"
    );
  }, []);

  useEffect(() => {
    const updateClock = () => {
      setLiveTime(
        new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const moveWatermark = () => {
      const top = 12 + Math.floor(Math.random() * 68);
      const left = 8 + Math.floor(Math.random() * 58);
      setWatermarkPos({ top, left });
    };
    const id = setInterval(moveWatermark, 5500);
    return () => clearInterval(id);
  }, []);

  // Fallback synthesized canvas stream only when neither R2/local file nor YouTube ID exists
  useEffect(() => {
    if (!session.demoStream) return;
    const canvas = demoCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let frame = 0;

    const render = () => {
      if (isPlaying && isFullscreen) {
        frame += 1;
      }
      const w = canvas.width;
      const h = canvas.height;

      const grad = ctx.createRadialGradient(
        w * (0.5 + 0.12 * Math.sin(frame * 0.015)),
        h * 0.45,
        40,
        w / 2,
        h / 2,
        w * 0.72
      );
      grad.addColorStop(0, "#292929");
      grad.addColorStop(0.55, "#111111");
      grad.addColorStop(1, "#000000");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = "#FDFDFD";
      ctx.font = "800 38px Barlow, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(session.video.title.toUpperCase(), w / 2, h / 2 - 14);

      ctx.fillStyle = "#FF6228";
      ctx.font = "700 16px Barlow, system-ui, sans-serif";
      ctx.fillText(
        `HAHAHA DIGITAL PROTECTED STREAM · ${session.video.resolution}`,
        w / 2,
        h / 2 + 24
      );

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [session.demoStream, session.video.title, session.video.resolution, isPlaying, isFullscreen]);

  useEffect(() => {
    if (!session.demoStream || !isPlaying || !isFullscreen) return;
    const id = setInterval(() => {
      setCurrentTime((t) => (t + 1 >= duration ? 0 : t + 1));
    }, 1000);
    return () => clearInterval(id);
  }, [session.demoStream, isPlaying, isFullscreen, duration]);

  const pausePlayback = useCallback(() => {
    setIsPlaying(false);
    if (isYouTube) {
      sendYouTubeCommand("pauseVideo");
    }
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
  }, [isYouTube, sendYouTubeCommand]);

  const triggerBlackout = useCallback(
    (reason: string) => {
      pausePlayback();
      setCaptureBlackout(true);
      setBlackoutReason(reason);
    },
    [pausePlayback]
  );

  useEffect(() => {
    const handleFsChange = () => {
      const active =
        document.fullscreenElement === containerRef.current ||
        (document as Document & { webkitFullscreenElement?: Element })
          .webkitFullscreenElement === containerRef.current;

      if (!isPseudoFullscreen) {
        setIsFullscreen(active);
        if (!active) {
          pausePlayback();
        }
      }
    };

    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, [pausePlayback, isPseudoFullscreen]);

  // Anti-tamper guard for watermark
  useEffect(() => {
    if (!isFullscreen) return;
    const container = containerRef.current;
    if (!container) return;

    const checkIntegrity = () => {
      const wm = watermarkRef.current;
      const ghost = ghostWatermarkRef.current;
      if (!wm || !ghost || !container.contains(wm) || !container.contains(ghost)) {
        pausePlayback();
        setTamperAlert(true);
        setWatermarkNonce((n) => n + 1);
        return;
      }

      const style = window.getComputedStyle(wm);
      const opacity = parseFloat(style.opacity || "1");
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        opacity < 0.25 ||
        wm.textContent?.includes(session.watermark.email) === false
      ) {
        pausePlayback();
        setTamperAlert(true);
        setWatermarkNonce((n) => n + 1);
      }
    };

    const observer = new MutationObserver(checkIntegrity);
    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class", "hidden"],
      characterData: true,
    });

    const interval = setInterval(checkIntegrity, 1500);
    return () => {
      observer.disconnect();
      clearInterval(interval);
    };
  }, [isFullscreen, pausePlayback, session.watermark.email, watermarkNonce]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (
        e.key === "PrintScreen" ||
        e.key === "F12" ||
        (e.metaKey && e.shiftKey && ["3", "4", "5"].includes(e.key)) ||
        (e.ctrlKey && e.shiftKey && ["s", "i", "j", "c"].includes(lower)) ||
        (e.metaKey && e.altKey && ["i", "j", "c"].includes(lower))
      ) {
        e.preventDefault();
        triggerBlackout(
          "Shortcut screenshot / developer tools terdeteksi. Layar otomatis digelapkan."
        );
        return;
      }
      if ((e.metaKey || e.ctrlKey) && ["s", "u", "p"].includes(lower)) {
        e.preventDefault();
      }
      if (e.code === "Space") {
        e.preventDefault();
        togglePlayPause();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        triggerBlackout(
          "Tab disembunyikan atau berpindah aplikasi terdeteksi. Video otomatis digelapkan."
        );
      }
    };

    const onWindowBlur = () => {
      triggerBlackout(
        "Fokus window berpindah (kemungkinan screenshare / perekam layar). Video otomatis digelapkan."
      );
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  });

  const enterFullscreenAndPlay = async () => {
    setFsError(null);
    setTamperAlert(false);
    const el = containerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> })
      | null;
    if (!el) return;

    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        setIsPseudoFullscreen(false);
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        setIsPseudoFullscreen(false);
      } else {
        // iOS Safari fallback: lock to full-viewport 100dvh fixed theater overlay
        setIsPseudoFullscreen(true);
      }

      setIsFullscreen(true);
      setIsPlaying(true);
      if (isYouTube) {
        setTimeout(() => sendYouTubeCommand("playVideo"), 180);
      } else if (videoRef.current && session.streamUrl) {
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      // Fallback to full-viewport theater if browser blocks native fullscreen
      setIsPseudoFullscreen(true);
      setIsFullscreen(true);
      setIsPlaying(true);
      if (isYouTube) {
        setTimeout(() => sendYouTubeCommand("playVideo"), 180);
      } else if (videoRef.current && session.streamUrl) {
        await videoRef.current.play().catch(() => {});
      }
    }
  };

  const exitFullscreen = async () => {
    pausePlayback();
    setIsPseudoFullscreen(false);
    setIsFullscreen(false);
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen().catch(() => {});
    }
  };

  const togglePlayPause = () => {
    if (!isFullscreen) {
      enterFullscreenAndPlay();
      return;
    }
    if (tamperAlert) {
      setTamperAlert(false);
    }
    if (isYouTube) {
      if (isPlaying) {
        sendYouTubeCommand("pauseVideo");
        setIsPlaying(false);
      } else {
        sendYouTubeCommand("playVideo");
        setIsPlaying(true);
      }
      return;
    }
    if (session.demoStream) {
      setIsPlaying((p) => !p);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    setIsMuted((m) => {
      const next = !m;
      if (isYouTube) {
        sendYouTubeCommand(next ? "mute" : "unMute");
      }
      if (videoRef.current) videoRef.current.muted = next;
      return next;
    });
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentTime(val);
    if (videoRef.current && !session.demoStream) {
      videoRef.current.currentTime = val;
    }
  };

  const youtubeEmbedSrc = session.youtubeId
    ? `https://www.youtube.com/embed/${session.youtubeId}?enablejsapi=1&controls=0&modestbranding=1&rel=0&disablekb=1&fs=0&iv_load_policy=3&playsinline=1`
    : null;

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        onContextMenu={(e) => e.preventDefault()}
        className={`no-select relative overflow-hidden bg-black ${
          isPseudoFullscreen
            ? "fixed inset-0 z-[100] flex h-[100dvh] w-screen items-center justify-center"
            : isFullscreen
            ? "flex h-screen w-screen items-center justify-center"
            : "aspect-video w-full border border-white/15 shadow-2xl"
        }`}
      >
        {/* Media Viewport — hidden unless in fullscreen */}
        <div
          className={`relative h-full w-full ${
            isFullscreen ? "block" : "invisible"
          }`}
        >
          {session.streamUrl && !session.demoStream ? (
            <video
              ref={videoRef}
              src={session.streamUrl}
              playsInline
              disablePictureInPicture
              disableRemotePlayback
              controlsList="nodownload noplaybackrate noremoteplayback"
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
              onPause={() => setIsPlaying(false)}
              onPlay={() => {
                if (!isFullscreen && !document.fullscreenElement) {
                  videoRef.current?.pause();
                  return;
                }
                setIsPlaying(true);
              }}
              className={`h-full w-full object-contain ${
                captureBlackout ? "invisible opacity-0" : ""
              }`}
            />
          ) : youtubeEmbedSrc ? (
            <>
              <iframe
                ref={youtubeIframeRef}
                src={youtubeEmbedSrc}
                title={session.video.title}
                allow="autoplay; encrypted-media"
                className={`h-full w-full border-0 ${
                  captureBlackout ? "invisible opacity-0" : ""
                }`}
              />
              {/* Transparent click-shield prevents clicking YouTube logo/context menu */}
              <div
                onClick={togglePlayPause}
                onContextMenu={(e) => e.preventDefault()}
                className="absolute inset-0 z-10 cursor-pointer"
              />
            </>
          ) : (
            <canvas
              ref={demoCanvasRef}
              width={1280}
              height={720}
              className="h-full w-full object-contain"
            />
          )}

          {/* Anti-Crop Diagonal Ghost Watermark */}
          <div
            key={`ghost-${watermarkNonce}`}
            ref={ghostWatermarkRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 flex flex-wrap items-center justify-around overflow-hidden opacity-[0.14] select-none"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="-rotate-24 whitespace-nowrap px-8 py-12 font-mono text-sm font-semibold tracking-wider text-white"
              >
                {session.watermark.email} · {session.watermark.code}
              </div>
            ))}
          </div>

          {/* Primary Moving Forensic Watermark */}
          <div
            key={`wm-${watermarkNonce}`}
            ref={watermarkRef}
            style={{
              top: `${watermarkPos.top}%`,
              left: `${watermarkPos.left}%`,
            }}
            className="pointer-events-none absolute z-30 border border-white/25 bg-black/65 px-3 py-1.5 font-mono text-xs text-white/90 backdrop-blur-sm transition-all duration-1000 ease-in-out select-none"
          >
            <p className="font-semibold tracking-wide text-[#FDFDFD]">
              {session.watermark.email}
            </p>
            <p className="text-[10px] text-[#C4C4C4]">
              ID: {session.watermark.userId} · {session.watermark.code} ·{" "}
              {liveTime}
            </p>
          </div>

          {/* Anti-Capture / Anti-Screenshare Blackout Shield */}
          {captureBlackout && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#000000] p-6 text-center">
              <ShieldCheck className="h-12 w-12 text-[#FF6228]" />
              <h3 className="font-heading mt-4 text-xl font-bold uppercase tracking-wide text-white">
                ANTI-CAPTURE BLACKOUT ACTIVE
              </h3>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[#9A9A9A]">
                {blackoutReason ||
                  "Aktivitas screenshare atau pindah window terdeteksi. Video otomatis digelapkan untuk melindungi hak cipta."}
              </p>
              <p className="mt-3 font-mono text-[11px] text-[#C4C4C4]">
                Licensed to {session.watermark.email} · {session.watermark.code}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCaptureBlackout(false);
                  setBlackoutReason(null);
                  togglePlayPause();
                }}
                className="font-heading mt-6 bg-[#FDFDFD] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#060606] hover:bg-[#E5E5E5] cursor-pointer"
              >
                Lanjutkan Menonton
              </button>
            </div>
          )}

          {/* Tamper Alert Overlay */}
          {tamperAlert && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/95 p-6 text-center">
              <AlertTriangle className="h-10 w-10 text-[#FF6228]" />
              <h3 className="font-heading mt-3 text-xl font-bold uppercase text-white">
                Playback Paused — Watermark Protection Triggered
              </h3>
              <p className="mt-1.5 max-w-md text-xs text-[#9A9A9A]">
                Watermark visibility is mandatory for playback. Restore normal
                view to continue watching.
              </p>
              <button
                onClick={() => {
                  setTamperAlert(false);
                  togglePlayPause();
                }}
                className="font-heading mt-5 bg-[#FDFDFD] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#060606] hover:bg-[#E5E5E5] cursor-pointer"
              >
                Resume Protected Stream
              </button>
            </div>
          )}

          {/* Custom Fullscreen Controls Bar */}
          <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-6 pb-5 pt-12">
            {!isYouTube && (
              <div className="mb-3 flex items-center gap-3">
                <span className="font-mono text-xs text-[#FDFDFD]">
                  {formatClock(currentTime)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(duration, 1)}
                  step={0.5}
                  value={currentTime}
                  onChange={handleSeek}
                  className="h-1.5 flex-1 cursor-pointer accent-[#FF6228]"
                />
                <span className="font-mono text-xs text-[#9A9A9A]">
                  {formatClock(duration)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={togglePlayPause}
                  className="flex h-10 w-10 items-center justify-center bg-[#FDFDFD] text-[#060606] transition hover:bg-[#E5E5E5] cursor-pointer"
                  aria-label={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 fill-current pl-0.5" />
                  )}
                </button>

                <button
                  onClick={toggleMute}
                  className="p-2 text-[#FDFDFD] hover:bg-white/10 cursor-pointer"
                  aria-label={isMuted ? "Unmute" : "Mute"}
                >
                  {isMuted ? (
                    <VolumeX className="h-5 w-5" />
                  ) : (
                    <Volume2 className="h-5 w-5" />
                  )}
                </button>

                <div className="ml-2 hidden sm:block">
                  <p className="font-heading text-sm font-bold uppercase text-white">
                    {session.video.title}
                  </p>
                  <p className="text-[11px] text-[#9A9A9A]">
                    Licensed to {session.watermark.email} ·{" "}
                    {session.video.resolution}
                  </p>
                </div>
              </div>

              <button
                onClick={exitFullscreen}
                className="font-heading flex items-center gap-1.5 border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer"
              >
                <Minimize2 className="h-4 w-4" />
                <span>Exit Fullscreen</span>
              </button>
            </div>
          </div>
        </div>

        {/* Locked Curtain shown whenever NOT in Fullscreen */}
        {!isFullscreen && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0A0A0A] p-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center border border-white/20 bg-[#1A1A1A] text-[#FDFDFD]">
              <Maximize2 className="h-7 w-7" />
            </div>
            <h2 className="font-heading mt-5 text-2xl font-bold uppercase tracking-tight text-white sm:text-3xl">
              Fullscreen-Only Protected Player
            </h2>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#9A9A9A] sm:text-sm">
              Tayangan ini hanya bisa diputar di mode layar penuh dengan
              watermark personal (
              <span className="font-mono text-[#FDFDFD]">
                {session.watermark.email}
              </span>
              ). Keluar dari fullscreen akan otomatis menghentikan video.
            </p>

            {fsError && (
              <p className="mt-3 max-w-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                {fsError}
              </p>
            )}

            <button
              onClick={enterFullscreenAndPlay}
              className="font-heading mt-7 inline-flex items-center gap-2 bg-[#FDFDFD] px-8 py-4 text-xs font-bold uppercase tracking-[0.1em] text-[#060606] shadow-[1px_0px_10px_0px_rgba(0,0,0,0.5)] transition hover:bg-[#E5E5E5] cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>ENTER FULLSCREEN &amp; PLAY</span>
            </button>
          </div>
        )}
      </div>

      {/* Forensic Session Metadata Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-[#1A1A1A] px-4 py-3 text-xs text-[#C4C4C4]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#FF6228]" />
          <span>
            Active Watermark:{" "}
            <strong className="font-mono text-[#FDFDFD]">
              {session.watermark.email}
            </strong>{" "}
            ({session.watermark.code})
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 text-[#FDFDFD]" />
          <span>
            Stream Source:{" "}
            <strong className="uppercase text-[#FDFDFD]">
              {isYouTube
                ? "YouTube Teaser (Demo)"
                : session.driver === "blob"
                ? "Cloud Vault (Blob)"
                : session.driver}
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
}
