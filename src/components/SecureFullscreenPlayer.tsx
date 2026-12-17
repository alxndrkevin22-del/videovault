"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Gauge,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  SlidersHorizontal,
  Subtitles,
  Volume2,
  VolumeX,
} from "lucide-react";

export interface PlaybackSourceOption {
  label: string;
  url: string;
  isDefault?: boolean;
}

export interface PlaybackSessionData {
  streamUrl: string | null;
  sources?: PlaybackSourceOption[];
  subtitleUrl?: string | null;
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

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${rem.toString().padStart(2, "0")}`;
  }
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
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const seekFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRestoreRef = useRef<{
    time: number;
    wasPlaying: boolean;
    rate: number;
    muted: boolean;
  } | null>(null);

  const availableSources: PlaybackSourceOption[] =
    session.sources && session.sources.length > 0
      ? session.sources
      : session.streamUrl
        ? [
            {
              label: session.video.resolution,
              url: session.streamUrl,
              isDefault: true,
            },
          ]
        : [];

  const initialSourceIdx = Math.max(
    0,
    availableSources.findIndex((s) => s.isDefault)
  );

  const [activeSourceIdx, setActiveSourceIdx] = useState(initialSourceIdx);
  const activeSource = availableSources[activeSourceIdx] || null;
  const effectiveStreamUrl = activeSource?.url || session.streamUrl;
  const isYouTube = Boolean(session.youtubeId && !effectiveStreamUrl);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(
    session.demoStream ? 180 : session.video.durationSec || 180
  );
  const [bufferedPct, setBufferedPct] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false); // Default OFF
  const [openMenu, setOpenMenu] = useState<"speed" | "quality" | null>(null);
  const [seekFeedback, setSeekFeedback] = useState<string | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);

  const [watermarkPos, setWatermarkPos] = useState({ top: 18, left: 14 });
  const [liveTime, setLiveTime] = useState("");
  const [tamperAlert, setTamperAlert] = useState(false);
  const [captureBlackout, setCaptureBlackout] = useState(false);
  const [blackoutReason, setBlackoutReason] = useState<string | null>(null);
  const [watermarkNonce, setWatermarkNonce] = useState(0);
  const [fsError, setFsError] = useState<string | null>(null);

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

  // Sync HTML5 video textTracks visibility (Default OFF)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !video.textTracks || video.textTracks.length === 0) return;
    for (let i = 0; i < video.textTracks.length; i++) {
      video.textTracks[i].mode = subtitlesEnabled ? "showing" : "hidden";
    }
  }, [subtitlesEnabled, effectiveStreamUrl]);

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
        `HAHAHA DIGITAL PROTECTED STREAM · ${activeSource?.label || session.video.resolution}`,
        w / 2,
        h / 2 + 24
      );

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [
    session.demoStream,
    session.video.title,
    session.video.resolution,
    activeSource?.label,
    isPlaying,
    isFullscreen,
  ]);

  // Progress ticker for demoStream or YouTube mode
  useEffect(() => {
    if ((!session.demoStream && !isYouTube) || !isPlaying || !isFullscreen || isScrubbing) {
      return;
    }
    const id = setInterval(() => {
      setCurrentTime((t) => {
        const next = t + playbackRate;
        return next >= duration ? 0 : next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [session.demoStream, isYouTube, isPlaying, isFullscreen, isScrubbing, duration, playbackRate]);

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

  const seekTo = useCallback(
    (targetSec: number) => {
      const clamped = Math.max(0, Math.min(duration || 0, targetSec));
      setCurrentTime(clamped);
      if (isYouTube) {
        sendYouTubeCommand("seekTo", [clamped, true]);
      } else if (videoRef.current && !session.demoStream) {
        videoRef.current.currentTime = clamped;
      }
    },
    [duration, isYouTube, sendYouTubeCommand, session.demoStream]
  );

  const seekBy = useCallback(
    (deltaSec: number) => {
      const base =
        !session.demoStream && !isYouTube && videoRef.current
          ? videoRef.current.currentTime
          : currentTime;
      seekTo(base + deltaSec);
      setSeekFeedback(deltaSec > 0 ? `+${deltaSec}s` : `${deltaSec}s`);
      if (seekFeedbackTimerRef.current) {
        clearTimeout(seekFeedbackTimerRef.current);
      }
      seekFeedbackTimerRef.current = setTimeout(() => {
        setSeekFeedback(null);
      }, 650);
    },
    [currentTime, isYouTube, seekTo, session.demoStream]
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
      } else if (e.key === "ArrowLeft" || lower === "j") {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key === "ArrowRight" || lower === "l") {
        e.preventDefault();
        seekBy(10);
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
        setIsPseudoFullscreen(true);
      }

      setIsFullscreen(true);
      setIsPlaying(true);
      if (isYouTube) {
        setTimeout(() => sendYouTubeCommand("playVideo"), 180);
      } else if (videoRef.current && effectiveStreamUrl) {
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setIsPseudoFullscreen(true);
      setIsFullscreen(true);
      setIsPlaying(true);
      if (isYouTube) {
        setTimeout(() => sendYouTubeCommand("playVideo"), 180);
      } else if (videoRef.current && effectiveStreamUrl) {
        await videoRef.current.play().catch(() => {});
      }
    }
  };

  const exitFullscreen = async () => {
    pausePlayback();
    setOpenMenu(null);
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

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    setOpenMenu(null);
    if (isYouTube) {
      sendYouTubeCommand("setPlaybackRate", [rate]);
    }
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const handleQualityChange = (idx: number) => {
    if (idx === activeSourceIdx) {
      setOpenMenu(null);
      return;
    }
    const video = videoRef.current;
    pendingRestoreRef.current = {
      time: video && !session.demoStream ? video.currentTime : currentTime,
      wasPlaying: isPlaying,
      rate: playbackRate,
      muted: isMuted,
    };
    setActiveSourceIdx(idx);
    setOpenMenu(null);
  };

  const handleToggleSubtitles = () => {
    setSubtitlesEnabled((prev) => {
      const next = !prev;
      if (isYouTube) {
        sendYouTubeCommand(next ? "loadModule" : "unloadModule", ["captions"]);
      }
      return next;
    });
  };

  // YouTube-style pointer scrubbing
  const computeScrubRatio = (clientX: number): number => {
    const bar = scrubberRef.current;
    if (!bar) return 0;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handleScrubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsScrubbing(true);
    const ratio = computeScrubRatio(e.clientX);
    setHoverRatio(ratio);
    seekTo(ratio * duration);
  };

  const handleScrubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ratio = computeScrubRatio(e.clientX);
    setHoverRatio(ratio);
    if (isScrubbing) {
      seekTo(ratio * duration);
    }
  };

  const handleScrubPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsScrubbing(false);
  };

  const youtubeEmbedSrc = session.youtubeId
    ? `https://www.youtube.com/embed/${session.youtubeId}?enablejsapi=1&controls=0&modestbranding=1&rel=0&disablekb=1&fs=0&iv_load_policy=3&cc_load_policy=0&playsinline=1`
    : null;

  const playedPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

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
          {effectiveStreamUrl && !session.demoStream ? (
            <video
              ref={videoRef}
              src={effectiveStreamUrl}
              playsInline
              crossOrigin="anonymous"
              disablePictureInPicture
              disableRemotePlayback
              controlsList="nodownload noplaybackrate noremoteplayback"
              onProgress={(e) => {
                const v = e.currentTarget;
                if (v.duration > 0 && v.buffered.length > 0) {
                  const end = v.buffered.end(v.buffered.length - 1);
                  setBufferedPct(Math.min(100, (end / v.duration) * 100));
                }
              }}
              onTimeUpdate={(e) => {
                if (!isScrubbing) {
                  setCurrentTime(e.currentTarget.currentTime);
                }
              }}
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                setDuration(v.duration || session.video.durationSec || 180);
                // Ensure subtitles stay OFF by default unless user turned them on
                if (v.textTracks && v.textTracks.length > 0) {
                  for (let i = 0; i < v.textTracks.length; i++) {
                    v.textTracks[i].mode = subtitlesEnabled ? "showing" : "hidden";
                  }
                }
                if (pendingRestoreRef.current) {
                  const r = pendingRestoreRef.current;
                  pendingRestoreRef.current = null;
                  v.currentTime = r.time;
                  v.playbackRate = r.rate;
                  v.muted = r.muted;
                  if (r.wasPlaying) {
                    v.play().catch(() => {});
                  }
                } else {
                  v.playbackRate = playbackRate;
                  v.muted = isMuted;
                }
              }}
              onPause={() => setIsPlaying(false)}
              onPlay={() => {
                if (!isFullscreen && !document.fullscreenElement && !isPseudoFullscreen) {
                  videoRef.current?.pause();
                  return;
                }
                setIsPlaying(true);
              }}
              className={`h-full w-full object-contain ${
                captureBlackout ? "invisible opacity-0" : ""
              }`}
            >
              {session.subtitleUrl && (
                <track
                  kind="subtitles"
                  src={session.subtitleUrl}
                  srcLang="id"
                  label="Indonesia"
                />
              )}
            </video>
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
                onClick={() => {
                  setOpenMenu(null);
                  togglePlayPause();
                }}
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

          {/* Seek -10s / +10s Center Feedback Pill */}
          {seekFeedback && (
            <div className="pointer-events-none absolute left-1/2 top-1/2 z-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/80 px-5 py-2.5 font-heading text-lg font-bold tracking-wider text-white ring-1 ring-white/25 backdrop-blur-sm">
              {seekFeedback}
            </div>
          )}

          {/* Subtitle fallback notice if CC toggled ON when no .vtt uploaded */}
          {subtitlesEnabled && !isYouTube && !session.subtitleUrl && (
            <div className="pointer-events-none absolute bottom-24 left-1/2 z-30 -translate-x-1/2 bg-black/80 px-3.5 py-1.5 text-center text-xs text-[#FDFDFD] ring-1 ring-white/15">
              Subtitle (CC) aktif — file .vtt belum diupload untuk video ini.
            </div>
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
          <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-4 pb-4 pt-12 sm:px-6 sm:pb-5">
            {/* YouTube-Style Draggable / Clickable Scrubber Timeline */}
            <div className="mb-3 flex items-center gap-3">
              <span className="font-mono text-xs text-[#FDFDFD]">
                {formatClock(currentTime)}
              </span>

              <div
                ref={scrubberRef}
                role="slider"
                aria-label="Video timeline"
                aria-valuemin={0}
                aria-valuemax={Math.max(duration, 1)}
                aria-valuenow={Math.floor(currentTime)}
                onPointerDown={handleScrubPointerDown}
                onPointerMove={handleScrubPointerMove}
                onPointerUp={handleScrubPointerUp}
                onPointerLeave={() => {
                  if (!isScrubbing) setHoverRatio(null);
                }}
                className="group relative flex h-5 flex-1 cursor-pointer items-center touch-none"
              >
                {/* Hover timestamp tooltip */}
                {hoverRatio !== null && (
                  <div
                    style={{ left: `${hoverRatio * 100}%` }}
                    className="pointer-events-none absolute -top-7 -translate-x-1/2 bg-black/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-white ring-1 ring-white/20"
                  >
                    {formatClock(hoverRatio * duration)}
                  </div>
                )}

                {/* Track */}
                <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/25 transition-all group-hover:h-2">
                  {/* Buffered bar */}
                  <div
                    style={{ width: `${bufferedPct}%` }}
                    className="absolute inset-y-0 left-0 bg-white/30"
                  />
                  {/* Played bar */}
                  <div
                    style={{ width: `${playedPct}%` }}
                    className="absolute inset-y-0 left-0 bg-[#FF6228]"
                  />
                </div>

                {/* Draggable thumb dot */}
                <div
                  style={{ left: `${playedPct}%` }}
                  className={`pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-[#FF6228] shadow ring-2 ring-white transition-transform ${
                    isScrubbing
                      ? "scale-125"
                      : "scale-0 group-hover:scale-100"
                  }`}
                />
              </div>

              <span className="font-mono text-xs text-[#9A9A9A]">
                {formatClock(duration)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Left controls: Play/Pause, -10s, +10s, Volume, Title */}
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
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
                  type="button"
                  onClick={() => seekBy(-10)}
                  className="flex h-9 items-center gap-1 px-2 text-xs font-bold text-[#FDFDFD] transition hover:bg-white/15 cursor-pointer"
                  aria-label="Rewind 10 seconds"
                  title="Mundur 10 detik (J / ←)"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span className="font-mono text-[11px]">10</span>
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  className="flex h-9 items-center gap-1 px-2 text-xs font-bold text-[#FDFDFD] transition hover:bg-white/15 cursor-pointer"
                  aria-label="Forward 10 seconds"
                  title="Maju 10 detik (L / →)"
                >
                  <span className="font-mono text-[11px]">10</span>
                  <RotateCw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-2 text-[#FDFDFD] hover:bg-white/15 cursor-pointer"
                  aria-label={isMuted ? "Unmute" : "Mute"}
                >
                  {isMuted ? (
                    <VolumeX className="h-5 w-5" />
                  ) : (
                    <Volume2 className="h-5 w-5" />
                  )}
                </button>

                <div className="ml-1 hidden md:block">
                  <p className="font-heading text-sm font-bold uppercase text-white">
                    {session.video.title}
                  </p>
                  <p className="text-[11px] text-[#9A9A9A]">
                    Licensed to {session.watermark.email} ·{" "}
                    {activeSource?.label || session.video.resolution}
                  </p>
                </div>
              </div>

              {/* Right controls: CC Subtitle (Default OFF), Speed, Resolution, Exit */}
              <div className="relative flex items-center gap-1.5 sm:gap-2">
                {/* Auto Subtitle Toggle (Default OFF) */}
                <button
                  type="button"
                  onClick={handleToggleSubtitles}
                  aria-pressed={subtitlesEnabled}
                  title="Subtitle / CC (Default OFF)"
                  className={`font-heading inline-flex items-center gap-1.5 border px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                    subtitlesEnabled
                      ? "border-[#FF6228] bg-[#FF6228] text-white"
                      : "border-white/25 bg-white/10 text-[#C4C4C4] hover:border-white hover:text-white"
                  }`}
                >
                  <Subtitles className="h-3.5 w-3.5" />
                  <span>CC</span>
                </button>

                {/* Playback Speed Menu */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu((m) => (m === "speed" ? null : "speed"))
                    }
                    className="font-heading inline-flex items-center gap-1.5 border border-white/25 bg-white/10 px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-white hover:border-white cursor-pointer"
                    title="Playback Speed"
                  >
                    <Gauge className="h-3.5 w-3.5 text-[#FF6228]" />
                    <span className="font-mono">{playbackRate}x</span>
                  </button>

                  {openMenu === "speed" && (
                    <div className="absolute bottom-11 right-0 z-50 w-28 border border-white/20 bg-[#111111] py-1 shadow-2xl">
                      <p className="border-b border-white/10 px-3 py-1.5 font-heading text-[10px] font-bold uppercase tracking-wider text-[#9A9A9A]">
                        Speed
                      </p>
                      {SPEED_OPTIONS.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => handleSpeedChange(rate)}
                          className={`flex w-full items-center justify-between px-3 py-1.5 font-mono text-xs transition cursor-pointer ${
                            playbackRate === rate
                              ? "bg-[#FF6228] font-bold text-white"
                              : "text-[#FDFDFD] hover:bg-white/10"
                          }`}
                        >
                          <span>{rate}x</span>
                          {rate === 1 && (
                            <span className="text-[9px] uppercase opacity-75">
                              Normal
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Resolution Selector */}
                {availableSources.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenu((m) => (m === "quality" ? null : "quality"))
                      }
                      className="font-heading inline-flex items-center gap-1.5 border border-white/25 bg-white/10 px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-white hover:border-white cursor-pointer"
                      title="Pilih Resolusi Video"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF6228]" />
                      <span className="max-w-[90px] truncate">
                        {activeSource?.label || session.video.resolution}
                      </span>
                    </button>

                    {openMenu === "quality" && (
                      <div className="absolute bottom-11 right-0 z-50 w-48 border border-white/20 bg-[#111111] py-1 shadow-2xl">
                        <p className="border-b border-white/10 px-3 py-1.5 font-heading text-[10px] font-bold uppercase tracking-wider text-[#9A9A9A]">
                          Resolusi Video
                        </p>
                        {availableSources.map((src, idx) => (
                          <button
                            key={`${src.label}-${idx}`}
                            type="button"
                            onClick={() => handleQualityChange(idx)}
                            className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition cursor-pointer ${
                              activeSourceIdx === idx
                                ? "bg-[#FF6228] font-bold text-white"
                                : "text-[#FDFDFD] hover:bg-white/10"
                            }`}
                          >
                            <span className="truncate">{src.label}</span>
                            {src.isDefault && (
                              <span className="shrink-0 bg-black/30 px-1.5 py-0.5 text-[9px] uppercase">
                                Default
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={exitFullscreen}
                  className="font-heading flex items-center gap-1.5 border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/20 cursor-pointer"
                >
                  <Minimize2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Exit Fullscreen</span>
                </button>
              </div>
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
                ? `Cloud Vault (${activeSource?.label || session.video.resolution})`
                : session.driver}
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
}
