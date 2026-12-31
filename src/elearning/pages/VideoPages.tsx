import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ElearnLink as Link } from '@/elearning/host';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Bot,
  CheckCircle2,
  Clock,
  Eye,
  ListVideo,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import { elearnKeys, useElearnPublic } from '../api';
import type { ElearnVideoDetail, VideoLesson } from '../types';
import { EmptyState, PageIntro, Pill, SectionTitle, VideoCard } from '../components/ElearningBits';
import { ElearnVideoPlayer, formatPlayerClock, type VideoPlayerHandle } from '../components/ElearnVideoPlayer';
import { parseVideoUrl } from '../videoEmbed';
import { useElearning } from '../state';

const videoProgressKey = (slug: string) => `lwu_elearning_video_${slug}`;

const parseClock = (value: string) => {
  const [minutes = 0, seconds = 0] = value.split(':').map((part) => Number(part) || 0);
  return minutes * 60 + seconds;
};

export const VideosLibraryPage = () => {
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [query, setQuery] = useState('');
  const { data: videos = [], isPending, isError, refetch } = useElearnPublic<VideoLesson[]>(elearnKeys.videos, '/videos');

  const videoSubjects = useMemo(() => {
    const map = new Map<string, { slug: string; name: string }>();
    for (const video of videos) {
      if (video.subjectSlug && !map.has(video.subjectSlug)) {
        map.set(video.subjectSlug, { slug: video.subjectSlug, name: video.subjectName || video.subjectSlug });
      }
    }
    return Array.from(map.values());
  }, [videos]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return videos.filter((video) => {
      if (subjectFilter !== 'all' && video.subjectSlug !== subjectFilter) return false;
      if (q && !`${video.title} ${video.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [videos, subjectFilter, query]);

  return (
    <div>
      <PageIntro
        eyebrow="Video lessons"
        title="Watch topics explained step by step"
        description="Short, focused tutorial videos for UTME, WAEC, NECO and other exam candidates. Pick a subject to find the right topic."
      />

      <div className="mb-5 space-y-3">
        <label className="relative block">
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search video lessons, e.g. photosynthesis…"
            aria-label="Search video lessons"
            className="min-h-11 w-full rounded border border-line bg-white pl-10 pr-4 text-base outline-none focus:border-brand-500 sm:text-sm"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`min-h-9 shrink-0 rounded px-3.5 text-xs font-extrabold transition ${
              subjectFilter === 'all' ? 'bg-brand-900 text-white' : 'border border-line bg-white text-muted hover:text-brand-800'
            }`}
          >
            All subjects
          </button>
          {videoSubjects.map((subject) => (
            <button
              key={subject.slug}
              type="button"
              onClick={() => setSubjectFilter(subject.slug)}
              className={`min-h-9 shrink-0 rounded px-3.5 text-xs font-extrabold transition ${
                subjectFilter === subject.slug ? 'bg-brand-900 text-white' : 'border border-line bg-white text-muted hover:text-brand-800'
              }`}
            >
              {subject.name}
            </button>
          ))}
        </div>
      </div>

      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-56 animate-pulse rounded border border-line bg-white" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState icon="wifi-off" title="Could not load video lessons" message="Check your connection and try again.">
          <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState icon="video" title="No videos match your filters" message="Try a different subject or keyword.">
          <button
            type="button"
            onClick={() => {
              setSubjectFilter('all');
              setQuery('');
            }}
            className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white"
          >
            Clear filters
          </button>
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((video) => (
            <VideoCard key={video.slug} video={video} />
          ))}
        </div>
      )}
    </div>
  );
};

export const VideoWatchPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: video, isPending, isError, refetch } = useElearnPublic<ElearnVideoDetail>(
    elearnKeys.video(slug ?? ''),
    slug ? `/videos/${encodeURIComponent(slug)}` : null,
  );
  const { bookmarks, toggleBookmark } = useElearning();
  const playerRef = useRef<VideoPlayerHandle | null>(null);

  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [savedResume, setSavedResume] = useState(0);
  const [hydratedSlug, setHydratedSlug] = useState<string | null>(null);

  const parsedUrl = useMemo(() => parseVideoUrl(video?.videoUrl), [video?.videoUrl]);
  const playable = Boolean(parsedUrl && parsedUrl.kind !== 'unknown');

  // Load saved playback position whenever the video changes.
  useEffect(() => {
    setPlaying(false);
    setFinished(false);
    if (!video) {
      setElapsed(0);
      setDuration(0);
      setSavedResume(0);
      setHydratedSlug(null);
      return;
    }
    const total = video.durationMins * 60;
    let stored = 0;
    try {
      const raw = localStorage.getItem(videoProgressKey(video.slug));
      stored = raw ? Number(raw) : 0;
    } catch {
      /* storage unavailable */
    }
    const safe = Number.isFinite(stored) ? Math.min(Math.max(0, Math.round(stored)), total) : 0;
    setDuration(total);
    setElapsed(safe >= total && total > 0 ? 0 : safe);
    setSavedResume(safe >= total && total > 0 ? 0 : safe);
    setHydratedSlug(video.slug);
  }, [video]);

  // Persist progress once the saved position for this video has loaded.
  useEffect(() => {
    if (!video || hydratedSlug !== video.slug) return;
    try {
      localStorage.setItem(videoProgressKey(video.slug), String(Math.round(elapsed)));
    } catch {
      /* ignore */
    }
  }, [elapsed, hydratedSlug, video]);

  if (isPending) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="aspect-video animate-pulse rounded bg-brand-900/10" />
        <div className="h-60 animate-pulse rounded border border-line bg-white" />
      </div>
    );
  }

  if (isError || !video) {
    return (
      <EmptyState icon="video" title="Video lesson not found" message="This video may have been moved or unpublished.">
        <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-4 text-xs font-extrabold text-brand-800">
          <RefreshCw size={13} aria-hidden="true" /> Retry
        </button>
        <Link to="/elearning/videos" className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
          Back to videos
        </Link>
      </EmptyState>
    );
  }

  const bookmarkId = `video:${video.slug}`;
  const bookmarked = bookmarks.includes(bookmarkId);
  const fallbackTotal = video.durationMins * 60;
  const effectiveDuration = duration > 0 ? duration : fallbackTotal;
  const chapters = video.chapters.map((chapter) => ({
    ...chapter,
    seconds: Math.min(
      effectiveDuration > 0 ? effectiveDuration : Number.POSITIVE_INFINITY,
      chapter.atSeconds ?? parseClock(chapter.at),
    ),
  }));
  const activeChapterIndex = chapters.reduce(
    (active, chapter, chapterIndex) => (chapter.seconds <= elapsed + 1 ? chapterIndex : active),
    0,
  );
  const percent = effectiveDuration > 0 ? Math.min(100, (elapsed / effectiveDuration) * 100) : 0;
  const watched = finished || (effectiveDuration > 0 && elapsed >= effectiveDuration - 1 && elapsed > 0);
  const related = video.related ?? [];

  const seekTo = (seconds: number) => {
    if (!playable) return;
    setFinished(false);
    setElapsed(seconds);
    playerRef.current?.seek(seconds, true);
  };

  return (
    <div>
      <Link to="/elearning/videos" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-900">
        <ArrowLeft size={14} aria-hidden="true" /> Video lessons
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <section className="overflow-hidden rounded border border-line bg-white" aria-label="Video player">
            <ElearnVideoPlayer
              ref={playerRef}
              url={video.videoUrl}
              title={video.title}
              gradient={video.gradient}
              icon={video.icon ?? 'video'}
              subjectIcon={video.subjectIcon}
              initialSeek={savedResume}
              onTime={(seconds, total, isPlaying) => {
                setElapsed(seconds);
                setPlaying(isPlaying);
                if (total > 0) setDuration(total);
                if (isPlaying) setFinished(false);
              }}
              onEnded={() => {
                setPlaying(false);
                setFinished(true);
              }}
            />

            {playable && (
              <div className="bg-brand-900 px-4 pb-4 pt-3 text-white sm:px-5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => playerRef.current?.toggle()}
                    aria-label={playing ? 'Pause video' : 'Play video'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-brand-900 hover:bg-lime-accent"
                  >
                    {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} className="ml-0.5" aria-hidden="true" />}
                  </button>
                  <span className="shrink-0 text-[11px] font-bold tabular-nums">
                    {formatPlayerClock(elapsed)} / {formatPlayerClock(effectiveDuration)}
                  </span>
                  <div className="ml-auto flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wide text-white/70">
                    {finished ? 'Finished' : playing ? 'Playing' : 'Paused'}
                  </div>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded bg-white/20">
                  <div className="h-full rounded bg-lime-accent transition-[width] duration-500" style={{ width: `${percent}%` }} />
                </div>
              </div>
            )}
          </section>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted">
            {video.videoUrl ? (
              <a href={video.videoUrl} target="_blank" rel="noreferrer" className="font-bold text-brand-800 underline">
                Open video on original site
              </a>
            ) : (
              <span>The video stream link has not been added yet.</span>
            )}
            <span>Playback progress is saved on this device.</span>
            {playable && savedResume > 5 && (
              <span className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => seekTo(savedResume)}
                  className="rounded border border-brand-200 bg-brand-50 px-2 py-0.5 font-extrabold text-brand-800 hover:border-brand-400"
                >
                  Resume at {formatPlayerClock(savedResume)}
                </button>
                <button
                  type="button"
                  onClick={() => seekTo(0)}
                  className="inline-flex items-center gap-1 rounded border border-line bg-white px-2 py-0.5 font-extrabold text-muted hover:text-ink"
                >
                  <RotateCcw size={11} aria-hidden="true" /> Start over
                </button>
              </span>
            )}
          </div>

          <article className="mt-4 rounded border border-line bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="emerald">{video.subjectName || 'Video lesson'}</Pill>
              {watched && <Pill tone="amber"><CheckCircle2 size={11} aria-hidden="true" /> Watched</Pill>}
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight text-ink sm:text-3xl">{video.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-muted">
              <span className="inline-flex items-center gap-1"><Clock size={12} aria-hidden="true" /> {video.durationMins} min</span>
              <span className="inline-flex items-center gap-1"><Eye size={12} aria-hidden="true" /> {video.views.toLocaleString()} views</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">{video.description}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleBookmark(bookmarkId)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded border px-4 text-xs font-extrabold transition ${
                  bookmarked ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-line bg-white text-brand-800 hover:border-brand-400'
                }`}
              >
                {bookmarked ? (
                  <><BookmarkCheck size={14} aria-hidden="true" /> Saved to My Learning</>
                ) : (
                  <><Bookmark size={14} aria-hidden="true" /> Save for later</>
                )}
              </button>
              <Link to="/elearning/cbt" className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700">
                Practise CBT
              </Link>
              <Link
                to={`/elearning/ai?q=${encodeURIComponent(`Please explain "${video.title}" in simple terms with an example.`)}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded border border-brand-300 bg-brand-50 px-4 text-xs font-extrabold text-brand-800 hover:border-brand-500"
              >
                <Bot size={14} aria-hidden="true" /> Ask AI about this video
              </Link>
            </div>
          </article>
        </div>

        <aside className="space-y-4">
          {chapters.length > 0 && (
            <section className="rounded border border-line bg-white p-4">
              <h2 className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">
                <ListVideo size={13} aria-hidden="true" /> Chapters
              </h2>
              <ol className="mt-2.5 space-y-1">
                {chapters.map((chapter, chapterIndex) => {
                  const active = chapterIndex === activeChapterIndex;
                  return (
                    <li key={`${chapter.at}-${chapter.label}`}>
                      <button
                        type="button"
                        disabled={!playable}
                        onClick={() => seekTo(chapter.seconds)}
                        title={playable ? `Jump to ${chapter.at}` : 'Chapter seeking becomes available once a video is attached'}
                        className={`flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-xs transition disabled:cursor-not-allowed disabled:opacity-60 ${
                          active && playable ? 'bg-brand-50 font-extrabold text-brand-900' : 'text-ink hover:bg-cream'
                        }`}
                      >
                        <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${active && playable ? 'bg-brand-900 text-white' : 'bg-cream text-muted'}`}>
                          {chapter.at}
                        </span>
                        <span className="min-w-0 flex-1 leading-snug">{chapter.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              {!playable && (
                <p className="mt-3 border-t border-line pt-3 text-[11px] text-muted">
                  Chapter seeking is enabled when the video is playable.
                </p>
              )}
            </section>
          )}

          {related.length > 0 && (
            <section>
              <SectionTitle eyebrow="Keep watching" title="Related videos" />
              <div className="grid gap-3">
                {related.map((item) => (
                  <VideoCard key={item.slug} video={item} />
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};
