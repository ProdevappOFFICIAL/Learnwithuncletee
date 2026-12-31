import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ElearnIcon, contentIconKey } from '../icons';
import { parseVideoUrl, type ParsedVideo } from '../videoEmbed';

export interface VideoPlayerHandle {
  seek: (seconds: number, autoplay?: boolean) => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
}

interface Props {
  url?: string | null;
  title?: string;
  gradient?: string;
  icon?: string | null;
  subjectIcon?: string | null;
  poster?: string | null;
  /** Seconds to resume from the first time playback starts. */
  initialSeek?: number;
  className?: string;
  onTime?: (seconds: number, duration: number, playing: boolean) => void;
  onEnded?: () => void;
  onError?: (message: string) => void;
}

let ytApiPromise: Promise<any> | null = null;
const loadYouTubeApi = (): Promise<any> => {
  if (typeof window === 'undefined') return Promise.reject(new Error('YouTube is only available in the browser.'));
  const existing = (window as any).YT;
  if (existing?.Player) return Promise.resolve(existing);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const previous = (window as any).onYouTubeIframeAPIReady;
    const timer = window.setTimeout(() => {
      ytApiPromise = null;
      reject(new Error('YouTube player script timed out. Check your connection and try again.'));
    }, 15_000);
    (window as any).onYouTubeIframeAPIReady = () => {
      if (typeof previous === 'function') previous();
      window.clearTimeout(timer);
      resolve((window as any).YT);
    };
    const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timer);
        ytApiPromise = null;
        reject(new Error('Could not load the YouTube player. Check your connection and try again.'));
      };
      document.head.appendChild(script);
    }
  });
  return ytApiPromise;
};

const formatClock = (totalSeconds: number) => {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

export const ElearnVideoPlayer = forwardRef<VideoPlayerHandle, Props>(function ElearnVideoPlayer(
  { url, title, gradient = 'from-brand-700 to-teal-900', icon, subjectIcon, poster, initialSeek = 0, className = '', onTime, onEnded, onError },
  ref,
) {
  const parsed: ParsedVideo | null = parseVideoUrl(url);
  const kind = parsed?.kind ?? 'unknown';
  const thumb = poster || parsed?.thumbnailUrl || null;
  const [started, setStarted] = useState(false);
  const [vimeoStart, setVimeoStart] = useState(Math.max(0, Math.floor(initialSeek || 0)));
  const [vimeoAutoplay, setVimeoAutoplay] = useState(false);
  const [vimeoNonce, setVimeoNonce] = useState(0);
  const [ytError, setYtError] = useState<string | null>(null);
  const [ytHostReady, setYtHostReady] = useState(false);

  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const ytPendingSeek = useRef<number | null>(initialSeek > 1 ? initialSeek : null);
  const ytStartedRef = useRef(false);
  const vimeoRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const callbacksRef = useRef({ onTime, onEnded, onError });
  callbacksRef.current = { onTime, onEnded, onError };

  const report = (seconds: number, duration: number, playing: boolean) => {
    callbacksRef.current.onTime?.(Math.max(0, seconds || 0), Math.max(0, duration || 0), playing);
  };

  // Reset when the source changes.
  useEffect(() => {
    setStarted(false);
    setYtError(null);
    setYtHostReady(false);
    ytStartedRef.current = false;
    ytPendingSeek.current = initialSeek > 1 ? initialSeek : null;
    setVimeoStart(Math.max(0, Math.floor(initialSeek || 0)));
    setVimeoAutoplay(false);
    if (ytPlayerRef.current?.destroy) {
      try {
        ytPlayerRef.current.destroy();
      } catch {
        /* ignore */
      }
      ytPlayerRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // If the parent loads a saved resume point after mount (e.g. after fetching
  // the lesson), apply it to the next playback start.
  useEffect(() => {
    if (started) return;
    ytPendingSeek.current = initialSeek > 1 ? initialSeek : null;
    setVimeoStart(Math.max(0, Math.floor(initialSeek || 0)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSeek]);

  // Create/destroy the YouTube IFrame API player.
  useEffect(() => {
    if (kind !== 'youtube' || !started || !parsed?.id) return;
    let cancelled = false;
    setYtError(null);
    setYtHostReady(false);
    const boot = async () => {
      try {
        const YT = await loadYouTubeApi();
        if (cancelled || !ytHostRef.current) return;
        setYtHostReady(true);
        // Let React mount the host div before YT replaces it.
        await new Promise((resolve) => window.setTimeout(resolve, 0));
        if (cancelled || !ytHostRef.current) return;
        const host = document.createElement('div');
        host.className = 'h-full w-full';
        ytHostRef.current.innerHTML = '';
        ytHostRef.current.appendChild(host);
        const player = new YT.Player(host, {
          videoId: parsed.id,
          width: '100%',
          height: '100%',
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            iv_load_policy: 3,
          },
          events: {
            onReady: (event: any) => {
              if (cancelled) return;
              ytPlayerRef.current = event.target;
              if (ytPendingSeek.current !== null) {
                const at = Math.max(0, ytPendingSeek.current);
                ytPendingSeek.current = null;
                try {
                  event.target.seekTo(at, true);
                } catch {
                  /* ignore */
                }
              }
              if (ytStartedRef.current) {
                try {
                  event.target.playVideo();
                } catch {
                  /* ignore */
                }
              }
            },
            onStateChange: (event: any) => {
              const state = Number(event.data);
              // 0 = ended, 1 = playing, 2 = paused, 3 = buffering
              if (state === 0) callbacksRef.current.onEnded?.();
            },
          },
        });
        ytPlayerRef.current = player;
      } catch (err: any) {
        if (cancelled) return;
        const message = err?.message ?? 'Could not load the YouTube player.';
        setYtError(message);
        callbacksRef.current.onError?.(message);
      }
    };
    void boot();
    return () => {
      cancelled = true;
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          /* ignore */
        }
        ytPlayerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, started, parsed?.id]);

  // Poll YouTube playback position while playing.
  useEffect(() => {
    if (kind !== 'youtube' || !started) return;
    const id = window.setInterval(() => {
      const player = ytPlayerRef.current;
      if (!player || typeof player.getCurrentTime !== 'function') return;
      try {
        const current = Number(player.getCurrentTime?.() ?? 0);
        const duration = Number(player.getDuration?.() ?? 0);
        const state = Number(player.getPlayerState?.() ?? -1);
        report(current, duration, state === 1 || state === 3);
      } catch {
        /* player not ready */
      }
    }, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, started]);

  // Listen to Vimeo's postMessage progress events.
  useEffect(() => {
    if (kind !== 'vimeo' || !started) return;
    const onMessage = (event: MessageEvent) => {
      if (!/^https:\/\/player\.vimeo\.com$/i.test(event.origin)) return;
      let data: any = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== 'object') return;
      if (data.event === 'ready') {
        try {
          vimeoRef.current?.contentWindow?.postMessage({ method: 'addEventListener', value: 'playProgress' }, '*');
          vimeoRef.current?.contentWindow?.postMessage({ method: 'addEventListener', value: 'finish' }, '*');
        } catch {
          /* ignore */
        }
      }
      if (data.event === 'playProgress' && data.data) {
        report(Number(data.data.seconds ?? 0), Number(data.data.duration ?? 0), true);
      }
      if (data.event === 'finish') {
        callbacksRef.current.onEnded?.();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, started]);

  // Direct file: apply the saved resume position once metadata is ready.
  useEffect(() => {
    if (kind !== 'file') return;
    const el = videoRef.current;
    if (!el) return;
    const apply = () => {
      if (initialSeek > 1 && Number.isFinite(el.duration) && initialSeek < el.duration - 1) {
        try {
          el.currentTime = initialSeek;
        } catch {
          /* ignore */
        }
      }
    };
    if (el.readyState >= 1) apply();
    else el.addEventListener('loadedmetadata', apply, { once: true });
    return () => el.removeEventListener('loadedmetadata', apply);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, url, initialSeek]);

  const startPlayback = () => {
    if (!parsed || parsed.kind === 'unknown') return;
    ytStartedRef.current = true;
    setYtError(null);
    if (parsed.kind === 'vimeo') {
      // Make sure chapter seeks before the first play start at the right spot.
      setVimeoAutoplay(true);
      setVimeoNonce((n) => n + 1);
    }
    setStarted(true);
    if (parsed.kind === 'file') {
      const el = videoRef.current;
      if (el) {
        if (initialSeek > 1 && el.currentTime < 1) {
          try {
            el.currentTime = initialSeek;
          } catch {
            /* ignore */
          }
        }
        void el.play().catch(() => {});
      }
    }
  };

  useImperativeHandle(ref, () => ({
    seek(seconds: number, autoplay = true) {
      const target = Math.max(0, Math.floor(Number(seconds) || 0));
      if (kind === 'youtube') {
        const player = ytPlayerRef.current;
        if (player && typeof player.seekTo === 'function') {
          try {
            player.seekTo(target, autoplay);
            if (autoplay) player.playVideo?.();
          } catch {
            /* ignore */
          }
        } else {
          ytPendingSeek.current = target;
          ytStartedRef.current = autoplay;
          if (!started) setStarted(true);
        }
        return;
      }
      if (kind === 'vimeo') {
        if (!started) {
          setVimeoStart(target);
          setVimeoAutoplay(autoplay);
          setVimeoNonce((n) => n + 1);
          setStarted(true);
        } else {
          try {
            vimeoRef.current?.contentWindow?.postMessage({ method: 'setCurrentTime', value: target }, '*');
            if (autoplay) vimeoRef.current?.contentWindow?.postMessage({ method: 'play' }, '*');
          } catch {
            /* ignore */
          }
        }
        return;
      }
      if (kind === 'file') {
        const el = videoRef.current;
        if (!el) return;
        try {
          el.currentTime = target;
          if (autoplay) void el.play().catch(() => {});
        } catch {
          /* ignore */
        }
      }
    },
    play() {
      if (kind === 'youtube') {
        if (!started) {
          ytStartedRef.current = true;
          setStarted(true);
        } else {
          try {
            ytPlayerRef.current?.playVideo?.();
          } catch {
            /* ignore */
          }
        }
      } else if (kind === 'vimeo') {
        if (!started) {
          setVimeoAutoplay(true);
          setVimeoNonce((n) => n + 1);
          setStarted(true);
        } else {
          try {
            vimeoRef.current?.contentWindow?.postMessage({ method: 'play' }, '*');
          } catch {
            /* ignore */
          }
        }
      } else if (kind === 'file') {
        void videoRef.current?.play().catch(() => {});
      }
    },
    pause() {
      if (kind === 'youtube') {
        try {
          ytPlayerRef.current?.pauseVideo?.();
        } catch {
          /* ignore */
        }
      } else if (kind === 'vimeo') {
        try {
          vimeoRef.current?.contentWindow?.postMessage({ method: 'pause' }, '*');
        } catch {
          /* ignore */
        }
      } else if (kind === 'file') {
        videoRef.current?.pause();
      }
    },
    toggle() {
      if (kind === 'youtube') {
        if (!started) {
          ytStartedRef.current = true;
          setStarted(true);
        } else {
          try {
            const state = ytPlayerRef.current?.getPlayerState?.();
            if (state === 1) ytPlayerRef.current?.pauseVideo?.();
            else ytPlayerRef.current?.playVideo?.();
          } catch {
            /* ignore */
          }
        }
      } else if (kind === 'vimeo') {
        if (!started) {
          setVimeoAutoplay(true);
          setVimeoNonce((n) => n + 1);
          setStarted(true);
        } else {
          try {
            vimeoRef.current?.contentWindow?.postMessage({ method: 'play' }, '*');
          } catch {
            /* ignore */
          }
        }
      } else if (kind === 'file') {
        const el = videoRef.current;
        if (!el) return;
        if (el.paused) void el.play().catch(() => {});
        else el.pause();
      }
    },
  }));

  if (!parsed || kind === 'unknown') {
    return (
      <div className={`relative flex aspect-video w-full items-center justify-center overflow-hidden rounded bg-gradient-to-br ${gradient} text-white ${className}`}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(255,255,255,.25), transparent 45%), radial-gradient(circle at 80% 85%, rgba(0,0,0,.35), transparent 50%)',
          }}
        />
        <div className="relative flex flex-col items-center gap-2 px-6 text-center">
          <ElearnIcon name={contentIconKey(icon ?? subjectIcon, 'video')} size={60} strokeWidth={1.4} className="text-white" />
          <p className="text-sm font-extrabold">{url ? 'This video link is not a supported YouTube, Vimeo or MP4/WebM URL.' : 'Video coming soon'}</p>
          <p className="max-w-md text-xs text-white/80">
            {url ? 'The teacher can replace the link with a YouTube, Vimeo or direct video URL.' : 'The teacher has not attached a video stream to this lesson yet.'}
          </p>
        </div>
      </div>
    );
  }

  if (kind === 'file') {
    return (
      <div className={`relative aspect-video w-full overflow-hidden rounded bg-black ${className}`}>
        <video
          ref={videoRef}
          src={parsed.sourceUrl}
          poster={thumb ?? undefined}
          controls
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-contain"
          onTimeUpdate={(event) => {
            const el = event.currentTarget;
            report(el.currentTime, Number.isFinite(el.duration) ? el.duration : 0, !el.paused);
          }}
          onPlay={(event) => {
            const el = event.currentTarget;
            report(el.currentTime, Number.isFinite(el.duration) ? el.duration : 0, true);
          }}
          onPause={(event) => {
            const el = event.currentTarget;
            report(el.currentTime, Number.isFinite(el.duration) ? el.duration : 0, false);
          }}
          onEnded={(event) => {
            const el = event.currentTarget;
            report(el.currentTime, Number.isFinite(el.duration) ? el.duration : 0, false);
            onEnded?.();
          }}
          aria-label={title ? `Video: ${title}` : 'Video lesson'}
        />
      </div>
    );
  }

  if (!started) {
    return (
      <div className={`relative aspect-video w-full overflow-hidden rounded bg-gradient-to-br ${gradient} text-white ${className}`}>
        {thumb ? (
          <img src={thumb} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <ElearnIcon name={contentIconKey(icon ?? subjectIcon, 'video')} size={64} strokeWidth={1.4} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white/90" />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/10" />
        <button
          type="button"
          onClick={startPlayback}
          aria-label={title ? `Play video: ${title}` : 'Play video'}
          className="absolute inset-0 flex items-center justify-center focus-visible:outline-none"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-brand-900 shadow-lg transition hover:scale-105">
            <Play size={26} className="ml-1" aria-hidden="true" />
          </span>
        </button>
        <span className="pointer-events-none absolute left-4 top-4 rounded bg-black/55 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white backdrop-blur">
          {kind === 'youtube' ? 'YouTube' : 'Vimeo'} · click to play
        </span>
      </div>
    );
  }

  if (kind === 'youtube') {
    if (ytError) {
      return (
        <div className={`relative flex aspect-video w-full flex-col items-center justify-center gap-2 overflow-hidden rounded bg-brand-900 p-5 text-center text-white ${className}`}>
          <p className="text-sm font-extrabold">Could not start the YouTube player</p>
          <p className="max-w-md text-xs text-white/75">{ytError}</p>
          <div className="mt-1 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setYtError(null);
                setStarted(false);
                window.setTimeout(startPlayback, 0);
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded border border-white/30 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20"
            >
              <RotateCcw size={13} aria-hidden="true" /> Try again
            </button>
            <a href={parsed.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center rounded bg-white px-3 text-xs font-extrabold text-brand-900">
              Open on YouTube
            </a>
          </div>
        </div>
      );
    }
    return (
      <div className={`relative aspect-video w-full overflow-hidden rounded bg-black ${className}`}>
        <div ref={ytHostRef} className="absolute inset-0 h-full w-full [&>iframe]:h-full [&>iframe]:w-full" />
        {!ytHostReady && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/70 text-xs font-bold text-white">
            Loading YouTube player…
          </div>
        )}
      </div>
    );
  }

  // Vimeo
  const vimeoQuery = new URLSearchParams({
    api: '1',
    autoplay: vimeoAutoplay ? '1' : '0',
    title: '0',
    byline: '0',
    portrait: '0',
    dnt: '1',
  });
  const vimeoSrc = `https://player.vimeo.com/video/${parsed.id}?${vimeoQuery.toString()}${vimeoStart > 0 ? `#t=${vimeoStart}s` : ''}`;
  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded bg-black ${className}`}>
      <iframe
        key={`${parsed.id}-${vimeoStart}-${vimeoNonce}`}
        ref={vimeoRef}
        src={vimeoSrc}
        title={title ? `Video: ${title}` : 'Video lesson'}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
        className="absolute inset-0 h-full w-full"
        onLoad={(event) => {
          try {
            event.currentTarget.contentWindow?.postMessage({ method: 'addEventListener', value: 'playProgress' }, '*');
            event.currentTarget.contentWindow?.postMessage({ method: 'addEventListener', value: 'finish' }, '*');
          } catch {
            /* ignore */
          }
        }}
      />
    </div>
  );
});

export { formatClock as formatPlayerClock };
