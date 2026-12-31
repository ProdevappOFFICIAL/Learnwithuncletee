import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ElearnLink as Link } from '@/elearning/host';
import { ArrowLeft, ArrowRight, Bot, Check, Clock, Copy, GraduationCap, RefreshCw } from 'lucide-react';
import { elearnKeys, useElearnPublic } from '../api';
import { ElearnIcon, contentIconKey } from '../icons';
import type { ElearningArticle } from '../types';
import { ArticleCard, EmptyState, PageIntro, Pill, SectionTitle } from '../components/ElearningBits';
import { ArticleBody } from '@/components/news/ArticleBody';

export const ElearningNewsPage = () => {
  const [category, setCategory] = useState('All');
  const { data: articles = [], isPending, isError, refetch } = useElearnPublic<ElearningArticle[]>(
    elearnKeys.news,
    '/news',
  );
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(articles.map((article) => article.category)))],
    [articles],
  );
  const filtered = useMemo(
    () => articles.filter((article) => category === 'All' || article.category === category),
    [articles, category],
  );
  const featured = filtered[0] ?? null;
  const rest = filtered.slice(1);

  return (
    <div>
      <PageIntro
        eyebrow="News & study tips"
        title="Study smarter, not harder"
        description="Exam updates, subject guides and practical study habits from Learnwithuncletee teachers — written for JAMB, WAEC and NECO candidates."
      />

      <div className="mb-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter articles by category">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={category === item}
            onClick={() => setCategory(item)}
            className={`min-h-9 rounded px-3.5 text-xs font-extrabold transition ${
              category === item ? 'bg-brand-900 text-white' : 'border border-line bg-white text-muted hover:text-brand-800'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-64 animate-pulse rounded border border-line bg-white" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState icon="wifi-off" title="Could not load articles" message="Check your connection and try again.">
          <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
            <RefreshCw size={13} aria-hidden="true" /> Try again
          </button>
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState icon="newspaper" title="No articles in this category yet" message="Check back soon." />
      ) : (
        <>
          {featured && (
            <Link to={`/elearning/news/${featured.slug}`} className="group mb-6 grid overflow-hidden rounded border border-line bg-white transition hover:border-brand-300 lg:grid-cols-[.9fr_1.1fr]">
              <div className={`relative flex min-h-52 items-center justify-center overflow-hidden bg-gradient-to-br ${featured.gradient}`}>
                {featured.coverUrl ? (
                  <img src={featured.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                ) : (
                  <ElearnIcon name={contentIconKey(featured.icon, 'newspaper')} size={52} strokeWidth={1.5} className="text-white" />
                )}
                <span className="absolute left-4 top-4 rounded bg-black/55 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white backdrop-blur">Featured guide</span>
              </div>
              <div className="flex flex-col justify-center p-5 sm:p-7">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="emerald">{featured.category}</Pill>
                  <span className="text-[10px] font-semibold text-muted">{featured.date} · {featured.readMins} min read</span>
                </div>
                <h2 className="mt-2.5 font-display text-xl font-extrabold leading-snug text-ink group-hover:text-brand-800 sm:text-2xl">{featured.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{featured.excerpt}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-brand-700">
                  Read the guide <ArrowRight size={14} aria-hidden="true" />
                </span>
              </div>
            </Link>
          )}
          {rest.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((article) => (
                <ArticleCard key={article.slug} article={article} />
              ))}
            </div>
          )}
        </>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded border border-brand-200 bg-brand-50/70 p-5">
        <div>
          <p className="text-sm font-extrabold text-ink">Looking for official school notices?</p>
          <p className="mt-0.5 text-xs text-muted">Term dates, fees and events from the school office live on the main school website.</p>
        </div>
        <Link to="/news" className="inline-flex min-h-10 items-center gap-1.5 rounded bg-white px-4 text-xs font-extrabold text-brand-800 ring-1 ring-brand-300 hover:bg-brand-50">
          School news & events <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
};

export const ElearningArticlePage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: article, isPending, isError, refetch } = useElearnPublic<ElearningArticle>(
    elearnKeys.article(slug ?? ''),
    slug ? `/news/${encodeURIComponent(slug)}` : null,
  );
  const { data: articles = [] } = useElearnPublic<ElearningArticle[]>(elearnKeys.news, '/news');
  const [copied, setCopied] = useState(false);

  if (isPending) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-56 animate-pulse rounded bg-brand-900/10" />
        <div className="h-72 animate-pulse rounded border border-line bg-white" />
      </div>
    );
  }

  if (isError || !article) {
    return (
      <EmptyState icon="newspaper" title="Article not found" message="This guide may have been moved or unpublished.">
        <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-4 text-xs font-extrabold text-brand-800">
          <RefreshCw size={13} aria-hidden="true" /> Retry
        </button>
        <Link to="/elearning/news" className="inline-flex min-h-10 items-center rounded bg-brand-900 px-4 text-xs font-extrabold text-white">
          Back to articles
        </Link>
      </EmptyState>
    );
  }

  const related = [
    ...articles.filter((item) => item.slug !== article.slug && item.category === article.category),
    ...articles.filter((item) => item.slug !== article.slug && item.category !== article.category),
  ].slice(0, 3);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/elearning/news" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 hover:text-brand-900">
        <ArrowLeft size={14} aria-hidden="true" /> News & study tips
      </Link>

      <article className="overflow-hidden rounded border border-line bg-white">
        <header
          className={`relative flex min-h-44 flex-col justify-end overflow-hidden bg-gradient-to-br p-5 text-white sm:min-h-56 sm:p-8 ${article.coverUrl ? 'bg-brand-900' : article.gradient}`}
          style={
            article.coverUrl
              ? {
                  backgroundImage: `linear-gradient(90deg, rgba(4,46,26,.94) 0%, rgba(4,58,33,.72) 55%, rgba(4,58,33,.28) 100%), url(${article.coverUrl})`,
                  backgroundPosition: 'center',
                  backgroundSize: 'cover',
                }
              : undefined
          }
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                'radial-gradient(circle at 85% 15%, rgba(255,255,255,.28), transparent 45%), radial-gradient(circle at 10% 95%, rgba(0,0,0,.35), transparent 55%)',
            }}
          />
          <span className="absolute right-5 top-4 flex h-14 w-14 items-center justify-center rounded bg-white/15 backdrop-blur sm:right-8 sm:top-6">
            <ElearnIcon name={contentIconKey(article.icon, 'newspaper')} size={30} className="text-white" />
          </span>
          <div className="relative">
            <span className="inline-flex items-center rounded bg-white/20 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] backdrop-blur">{article.category}</span>
            <h1 className="mt-3 max-w-2xl font-display text-2xl font-extrabold leading-tight sm:text-3xl">{article.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-white/85">
              <span className="inline-flex items-center gap-1"><Clock size={12} aria-hidden="true" /> {article.readMins} min read</span>
              <span>{article.date}</span>
              <span>Learnwithuncletee</span>
            </p>
          </div>
        </header>

        <div className="p-5 sm:p-8">
          <p className="border-l-4 border-brand-400 bg-brand-50/60 px-4 py-3 text-sm font-semibold leading-relaxed text-brand-900">{article.excerpt}</p>
          <div className="mt-5">
            {article.body.trim() ? (
              <ArticleBody markdown={article.body} />
            ) : (
              <p className="text-sm text-muted">This article has no body content yet.</p>
            )}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-[11px] text-muted">Found this helpful? Share it with a classmate.</p>
            <button type="button" onClick={copyLink} className="inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-white px-4 text-xs font-extrabold text-brand-800 hover:border-brand-400">
              {copied ? (<><Check size={14} aria-hidden="true" /> Link copied</>) : (<><Copy size={14} aria-hidden="true" /> Copy link</>)}
            </button>
          </div>
        </div>
      </article>

      <section className="mt-5 grid gap-3 rounded border border-brand-200 bg-gradient-to-br from-brand-50 to-brand-50 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div>
          <p className="text-sm font-extrabold text-ink">Put the advice into practice</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">Try a timed CBT drill or ask the AI Study Buddy to build a study plan for your subjects.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/elearning/practice" className="inline-flex min-h-10 items-center gap-1.5 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700">
            <GraduationCap size={14} aria-hidden="true" /> Start CBT
          </Link>
          <Link to="/elearning/ai" className="inline-flex min-h-10 items-center gap-1.5 rounded border border-brand-300 bg-white px-4 text-xs font-extrabold text-brand-800 hover:border-brand-500">
            <Bot size={14} aria-hidden="true" /> Ask AI
          </Link>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-9">
          <SectionTitle eyebrow="Keep reading" title="More study guides" />
          <div className="grid gap-4 sm:grid-cols-3">
            {related.map((item) => (
              <ArticleCard key={item.slug} article={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
