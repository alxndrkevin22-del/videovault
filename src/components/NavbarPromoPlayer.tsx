"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Music2, Pause, Play } from "lucide-react";
import { extractYouTubeId } from "@/lib/youtube";

interface PublicBgmSettings {
  bgmEnabled: boolean;
  bgmAutoplay: boolean;
  bgmCaption: string;
  bgmTitle: string;
  bgmAudioUrl: string | null;
  bgmLogoUrl: string | null;
}

const DEFAULT_PUBLIC_BGM: PublicBgmSettings = {
  bgmEnabled: false,
  bgmAutoplay: true,
  bgmCaption: "TONTON PULKAM SEKARANG DI BIOSKOP TERDEKAT",
  bgmTitle: "Pulo Samosir — Axelo Nababan (OST Pulang Kampung)",
  bgmAudioUrl:
    "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/54/c6/2a/54c62aa0-7562-75f5-54ac-6b3375e7df97/mzaf_13350326652603089935.plus.aac.p.m4a",
  bgmLogoUrl:
    "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/6a/d4/d7/6ad4d7b6-891f-def3-7171-d8ca997136fd/26UM1IM46598.rgb.jpg/300x300bb.jpg",
};

export function NavbarPromoPlayer() {
  const [settings, setSettings] = useState<PublicBgmSettings>(DEFAULT_PUBLIC_BGM);
  const [playing, setPlaying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const ytReadyRef = useRef(false);
  const pendingYtPlayRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const synthTimerRef = useRef<number | null>(null);
  const userPausedRef = useRef(false);
  const autoplayAttemptedRef = useRef(false);

  const youtubeId = extractYouTubeId(settings.bgmAudioUrl);

const DEFAULT_BGM_VOLUME = 75;

  const sendYtCommand = useCallback(
    (func: "playVideo" | "pauseVideo" | "setVolume", args: unknown[] = []) => {
      ytIframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func, args }),
        "*"
      );
    },
    []
  );

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch(`/api/site-settings?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setSettings({
        bgmEnabled: Boolean(data.bgmEnabled),
        bgmAutoplay: data.bgmAutoplay !== undefined ? Boolean(data.bgmAutoplay) : true,
        bgmCaption: data.bgmCaption || DEFAULT_PUBLIC_BGM.bgmCaption,
        bgmTitle: data.bgmTitle || DEFAULT_PUBLIC_BGM.bgmTitle,
        bgmAudioUrl: data.bgmAudioUrl || null,
        bgmLogoUrl: data.bgmLogoUrl || null,
      });
    } catch {
    }
  }, []);

  useEffect(() => {
    fetchSettings();
    const onUpdated = (event: Event) => {
      if (event instanceof CustomEvent && event.detail) {
        const detail = event.detail as Partial<PublicBgmSettings>;
        setSettings((prev) => ({
          bgmEnabled: detail.bgmEnabled ?? prev.bgmEnabled,
          bgmAutoplay: detail.bgmAutoplay ?? prev.bgmAutoplay,
          bgmCaption: detail.bgmCaption || prev.bgmCaption,
          bgmTitle: detail.bgmTitle || prev.bgmTitle,
          bgmAudioUrl:
            detail.bgmAudioUrl !== undefined
              ? detail.bgmAudioUrl || null
              : prev.bgmAudioUrl,
          bgmLogoUrl:
            detail.bgmLogoUrl !== undefined
              ? detail.bgmLogoUrl || null
              : prev.bgmLogoUrl,
        }));
      } else {
        fetchSettings();
      }
    };
    window.addEventListener("hahaha:site-settings-updated", onUpdated);
    return () => {
      window.removeEventListener("hahaha:site-settings-updated", onUpdated);
    };
  }, [fetchSettings]);

  const stopSynthFallback = useCallback(() => {
    if (synthTimerRef.current !== null) {
      window.clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const startSynthFallback = useCallback(() => {
    stopSynthFallback();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;

    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ];
    let step = 0;

    const playChord = () => {
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") return;
      const now = ctx.currentTime;
      const notes = chords[step % chords.length];
      step += 1;

      notes.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.01875, now + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.35);
      });
    };

    playChord();
    synthTimerRef.current = window.setInterval(playChord, 2400);
  }, [stopSynthFallback]);

  useEffect(() => {
    ytReadyRef.current = false;
  }, [youtubeId]);

  useEffect(() => {
    if (!youtubeId) return;
    const onMessage = (event: MessageEvent) => {
      if (
        typeof event.origin === "string" &&
        !event.origin.includes("youtube.com") &&
        !event.origin.includes("youtube-nocookie.com")
      ) {
        return;
      }
      if (typeof event.data !== "string") return;
      try {
        const msg = JSON.parse(event.data);
        const state =
          msg?.event === "onStateChange"
            ? msg.info
            : msg?.event === "infoDelivery"
            ? msg.info?.playerState
            : undefined;
        if (state === 1) {
          pendingYtPlayRef.current = false;
          setPlaying(true);
        } else if (state === 2) {
          setPlaying(false);
        } else if (state === 0 && !userPausedRef.current) {
          sendYtCommand("playVideo");
        }
      } catch {
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [youtubeId, sendYtCommand]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      stopSynthFallback();
    };
  }, [stopSynthFallback]);

  useEffect(() => {
    if (!settings.bgmEnabled && playing) {
      if (audioRef.current) audioRef.current.pause();
      if (youtubeId) sendYtCommand("pauseVideo");
      stopSynthFallback();
      setPlaying(false);
    }
  }, [settings.bgmEnabled, playing, youtubeId, sendYtCommand, stopSynthFallback]);

  useEffect(() => {
    if (!settings.bgmEnabled || !settings.bgmAutoplay || userPausedRef.current || playing) return;

    let cancelled = false;
    let interactionBound = false;

    const cleanupListeners = () => {
      if (!interactionBound) return;
      interactionBound = false;
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };

    const startPlayback = async (isGesture: boolean) => {
      if (cancelled || userPausedRef.current) return false;
      if (youtubeId) {
        pendingYtPlayRef.current = true;
        if (ytReadyRef.current) {
          sendYtCommand("setVolume", [DEFAULT_BGM_VOLUME]);
          sendYtCommand("playVideo");
        }
        return false;
      }
      if (settings.bgmAudioUrl && audioRef.current) {
        try {
          audioRef.current.volume = DEFAULT_BGM_VOLUME / 100;
          await audioRef.current.play();
          if (!cancelled) {
            setPlaying(true);
            cleanupListeners();
          }
          return true;
        } catch {
          if (isGesture) {
            startSynthFallback();
            if (!cancelled) {
              setPlaying(true);
              cleanupListeners();
            }
            return true;
          }
          return false;
        }
      } else if (isGesture) {
        startSynthFallback();
        if (!cancelled) {
          setPlaying(true);
          cleanupListeners();
        }
        return true;
      }
      return false;
    };

    const onFirstGesture = () => {
      void startPlayback(true);
    };

    if (!autoplayAttemptedRef.current) {
      autoplayAttemptedRef.current = true;
      void startPlayback(false).then((started) => {
        if (!started && !cancelled && !userPausedRef.current) {
          interactionBound = true;
          window.addEventListener("pointerdown", onFirstGesture, { once: true });
          window.addEventListener("keydown", onFirstGesture, { once: true });
        }
      });
    } else {
      interactionBound = true;
      window.addEventListener("pointerdown", onFirstGesture, { once: true });
      window.addEventListener("keydown", onFirstGesture, { once: true });
    }

    return () => {
      cancelled = true;
      cleanupListeners();
    };
  }, [
    settings.bgmEnabled,
    settings.bgmAutoplay,
    settings.bgmAudioUrl,
    youtubeId,
    playing,
    sendYtCommand,
    startSynthFallback,
  ]);

  const togglePlay = useCallback(async () => {
    if (playing) {
      userPausedRef.current = true;
      pendingYtPlayRef.current = false;
      if (youtubeId) sendYtCommand("pauseVideo");
      if (audioRef.current) audioRef.current.pause();
      stopSynthFallback();
      setPlaying(false);
      return;
    }

    userPausedRef.current = false;
    if (youtubeId) {
      stopSynthFallback();
      if (audioRef.current) audioRef.current.pause();
      pendingYtPlayRef.current = true;
      sendYtCommand("setVolume", [DEFAULT_BGM_VOLUME]);
      sendYtCommand("playVideo");
      setPlaying(true);
      return;
    }
    if (settings.bgmAudioUrl && audioRef.current) {
      stopSynthFallback();
      try {
        audioRef.current.volume = DEFAULT_BGM_VOLUME / 100;
        await audioRef.current.play();
        setPlaying(true);
      } catch {
        startSynthFallback();
        setPlaying(true);
      }
    } else {
      startSynthFallback();
      setPlaying(true);
    }
  }, [
    playing,
    youtubeId,
    settings.bgmAudioUrl,
    sendYtCommand,
    startSynthFallback,
    stopSynthFallback,
  ]);

  useEffect(() => {
    const broadcast = () => {
      window.dispatchEvent(
        new CustomEvent("hahaha:bgm-state", {
          detail: { enabled: settings.bgmEnabled, playing },
        })
      );
    };
    broadcast();
    window.addEventListener("hahaha:bgm-request-state", broadcast);
    return () => {
      window.removeEventListener("hahaha:bgm-request-state", broadcast);
    };
  }, [settings.bgmEnabled, playing]);

  useEffect(() => {
    const onToggle = () => {
      if (!settings.bgmEnabled) return;
      void togglePlay();
    };
    window.addEventListener("hahaha:bgm-toggle", onToggle);
    return () => {
      window.removeEventListener("hahaha:bgm-toggle", onToggle);
    };
  }, [settings.bgmEnabled, togglePlay]);

  if (!settings.bgmEnabled) return null;

  return (
    <div className="flex min-w-0 flex-1 max-w-[190px] items-center gap-2.5 border-l border-white/15 pl-3 sm:max-w-[280px] md:max-w-[360px] lg:max-w-[400px] xl:max-w-[500px] 2xl:max-w-[580px]">
      {youtubeId ? (
        <iframe
          ref={ytIframeRef}
          src={`https://www.youtube.com/embed/${youtubeId}?enablejsapi=1&autoplay=0&controls=0&loop=1&playlist=${youtubeId}&rel=0&modestbranding=1&playsinline=1`}
          title="Navbar background audio"
          allow="autoplay; encrypted-media"
          aria-hidden="true"
          tabIndex={-1}
          onLoad={() => {
            ytReadyRef.current = true;
            ytIframeRef.current?.contentWindow?.postMessage(
              JSON.stringify({ event: "listening", id: 1 }),
              "*"
            );
            sendYtCommand("setVolume", [DEFAULT_BGM_VOLUME]);
            if (pendingYtPlayRef.current && !userPausedRef.current) {
              sendYtCommand("playVideo");
            }
          }}
          className="pointer-events-none fixed -left-[9999px] -top-[9999px] h-px w-px opacity-0"
        />
      ) : settings.bgmAudioUrl ? (
        <audio
          ref={audioRef}
          src={settings.bgmAudioUrl}
          loop
          preload="none"
          onEnded={() => setPlaying(false)}
        />
      ) : null}

      <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden">
        {settings.bgmLogoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={settings.bgmLogoUrl}
            src={settings.bgmLogoUrl}
            alt="Promo soundtrack logo"
            className="h-full w-full object-contain"
          />
        ) : (
          <Music2 className="h-3.5 w-3.5 text-[#FF6228]" />
        )}
      </div>

      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? "Pause background song" : "Play background song"}
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition cursor-pointer ${
          playing
            ? "bg-[#FF6228] text-white hover:bg-[#e5531e]"
            : "bg-white/10 text-[#FDFDFD] hover:bg-[#FF6228] hover:text-white"
        }`}
      >
        {playing ? (
          <Pause className="h-3.5 w-3.5" />
        ) : (
          <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
        )}
      </button>

      <div className="min-w-0 flex-1 space-y-0.5 leading-tight">
        <div className="flex items-center gap-1.5">
          {playing && (
            <span className="inline-block h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#FF6228]" />
          )}
          <div className="navbar-marquee-mask min-w-0 flex-1">
            <div className="animate-navbar-marquee-top font-heading text-[9px] font-bold uppercase tracking-[0.1em] text-[#FF6228]">
              <span className="shrink-0 whitespace-nowrap pr-6">
                {settings.bgmCaption}
              </span>
              <span className="shrink-0 whitespace-nowrap pr-6" aria-hidden="true">
                {settings.bgmCaption}
              </span>
            </div>
          </div>
        </div>
        <div className="navbar-marquee-mask w-full">
          <div className="animate-navbar-marquee-bottom text-[11px] font-medium text-[#FDFDFD]">
            <span className="shrink-0 whitespace-nowrap pr-6">
              {settings.bgmTitle}
            </span>
            <span className="shrink-0 whitespace-nowrap pr-6" aria-hidden="true">
              {settings.bgmTitle}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
