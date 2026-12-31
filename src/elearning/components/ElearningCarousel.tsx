import { useEffect, useRef, useState } from 'react';
import { ElearnLink as Link } from '@/elearning/host';
import {
  ArrowRight,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Target,
  type LucideIcon,
} from 'lucide-react';

interface Slide {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  icon: LucideIcon;
  cta: { label: string; to: string };
  secondary: { label: string; to: string };
}

const SLIDES: Slide[] = [
  {
    id: 'cbt',
    eyebrow: 'CBT Practice',
    title: 'Practise like it’s exam day',
    text: 'Timed JAMB, WAEC, NECO and BECE drills with instant scoring, corrections and explanations.',
    icon: Target,
    cta: { label: 'Start CBT practice', to: '/elearning/cbt' },
    secondary: { label: 'Past questions', to: '/elearning/past-questions' },
  },
  {
    id: 'study',
    eyebrow: 'Study Library',
    title: 'Study notes for UTME and external candidates',
    text: 'Clear lessons, key points and worked examples across every subject, with syllabus, videos and past questions.',
    icon: BookOpen,
    cta: { label: 'Browse study notes', to: '/elearning/study' },
    secondary: { label: 'Watch video lessons', to: '/elearning/videos' },
  },
  {
    id: 'qa',
    eyebrow: 'Ask & Answer',
    title: 'Ask a question, get answers',
    text: 'Classmates, teachers and the AI Study Buddy help you understand faster.',
    icon: MessageSquare,
    cta: { label: 'Ask a question', to: '/elearning/questions' },
    secondary: { label: 'See recent questions', to: '/elearning/questions' },
  },
  {
    id: 'ai',
    eyebrow: 'AI Study Buddy',
    title: 'A study helper that explains step by step',
    text: 'Ask for explanations, quizzes or a study plan whenever you need one.',
    icon: Bot,
    cta: { label: 'Open AI Study Buddy', to: '/elearning/ai' },
    secondary: { label: 'My Learning', to: '/elearning/me' },
  },
];

/**
 * Home page hero carousel. Mirrors the landing page Hero behaviour:
 * auto-advance, arrows + dots, touch swipe, pause on hover/focus and respect
 * prefers-reduced-motion.
 */
export const ElearningCarousel = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(
      () => setActiveIndex((index) => (index + 1) % SLIDES.length),
      6000,
    );
    return () => window.clearInterval(timer);
  }, [paused]);

  const showSlide = (index: number) => setActiveIndex((index + SLIDES.length) % SLIDES.length);

  return (
    <section
      className="relative overflow-hidden border border-brand-900 bg-brand-900 text-white"
      aria-roledescription="carousel"
      aria-label="Elearning highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchStartX.current === null) return;
        const endX = event.changedTouches[0]?.clientX;
        if (endX !== undefined && Math.abs(endX - touchStartX.current) > 45) {
          showSlide(activeIndex + (endX < touchStartX.current ? 1 : -1));
        }
        touchStartX.current = null;
      }}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 85% 15%, rgba(183,227,107,.22), transparent 42%), radial-gradient(circle at 8% 90%, rgba(11,107,58,.55), transparent 50%)',
        }}
      />
      <div className="relative grid">
        {SLIDES.map((slide, index) => {
          const Icon = slide.icon;
          const active = index === activeIndex;
          return (
            <div
              key={slide.id}
              className={`col-start-1 row-start-1 transition-opacity duration-500 ${
                active ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
              aria-hidden={!active}
            >
              <div className="flex items-center justify-between gap-6 px-6 py-9 sm:px-10 sm:py-12">
                <div className="min-w-0 max-w-2xl">
                  <p className="inline-flex items-center gap-2 border border-lime-accent/40 bg-lime-accent/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-lime-accent">
                    <Icon size={14} aria-hidden="true" /> {slide.eyebrow}
                  </p>
                  <h2 className="mt-4 font-display text-3xl font-extrabold leading-[1.08] sm:text-4xl lg:text-[2.75rem]">
                    {slide.title}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
                    {slide.text}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      to={slide.cta.to}
                      tabIndex={active ? 0 : -1}
                      className="inline-flex min-h-11 items-center gap-2 rounded bg-lime-accent px-5 py-2.5 text-sm font-bold text-brand-900 transition hover:bg-white"
                    >
                      {slide.cta.label} <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                    <Link
                      to={slide.secondary.to}
                      tabIndex={active ? 0 : -1}
                      className="inline-flex min-h-11 items-center gap-2 rounded border border-white/50 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/10"
                    >
                      {slide.secondary.label}
                    </Link>
                  </div>
                </div>
                <div className="hidden shrink-0 lg:flex">
                  <span className="flex h-40 w-40 items-center justify-center border border-white/15 bg-white/[0.04]">
                    <Icon size={84} strokeWidth={1.25} className="text-lime-accent" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="relative flex items-center justify-between gap-3 border-t border-white/10 bg-black/10 px-6 py-3 sm:px-10">
        <div className="flex items-center gap-2">
          {SLIDES.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => showSlide(index)}
              aria-label={`Show slide ${index + 1}: ${slide.title}`}
              aria-current={index === activeIndex}
              className={`h-2.5 rounded-full transition-all ${
                index === activeIndex ? 'w-8 bg-lime-accent' : 'w-2.5 bg-white/40 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => showSlide(activeIndex - 1)}
            aria-label="Previous slide"
            className="flex h-9 w-9 items-center justify-center rounded border border-white/35 text-white hover:bg-white/10"
          >
            <ChevronLeft size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => showSlide(activeIndex + 1)}
            aria-label="Next slide"
            className="flex h-9 w-9 items-center justify-center rounded border border-white/35 text-white hover:bg-white/10"
          >
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};
