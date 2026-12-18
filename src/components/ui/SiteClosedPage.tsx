import { ShieldAlert } from 'lucide-react';
import { PageMetadata } from '@/components/ui/PageMetadata';
import type { SiteStatus } from '@/lib/siteStatus';

/**
 * Full-page owner kill switch screen. Works in Vike SSR and in the SPA shell.
 * No navigation, no owner-login link, no application content is rendered.
 */
export const SiteClosedPage = ({ status }: { status: SiteStatus }) => {
  const code = status.statusCode || 503;
  const title = status.title || 'Website unavailable';
  const message = status.message || 'The website is temporarily unavailable. Please try again later.';

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-900 px-5 py-16 text-white">
      <PageMetadata title={`${code} — ${title}`} description={message} robots="noindex, nofollow" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(183,227,107,.55), transparent 42%), radial-gradient(circle at 82% 72%, rgba(11,107,58,.9), transparent 50%)',
        }}
      />
      <section className="relative w-full max-w-2xl rounded-2xl border border-white/15 bg-white/5 px-6 py-10 text-center shadow-2xl backdrop-blur sm:px-12 sm:py-14">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-lime-accent text-brand-900">
          <ShieldAlert size={26} aria-hidden="true" />
        </span>
        <p className="mt-7 font-display text-[76px] font-extrabold leading-none tracking-tight text-lime-accent sm:text-[104px]">
          {code}
        </p>
        <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">{title}</h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-white/75 sm:text-base">{message}</p>
        <div className="mx-auto mt-8 h-px w-24 bg-white/20" />
        <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.2em] text-white/45">
          Learnwithuncletee
        </p>
        {typeof window !== 'undefined' && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-7 min-h-11 rounded border border-white/30 px-6 text-sm font-bold text-white hover:bg-white/10"
          >
            Try again
          </button>
        )}
      </section>
    </main>
  );
};
