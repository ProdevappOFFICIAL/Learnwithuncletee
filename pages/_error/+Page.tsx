import { usePageContext } from 'vike-react/usePageContext';
import { siteLogoSrc } from '@/lib/branding';

export default function Page() {
  const pageContext = usePageContext();
  const status = pageContext.abortStatusCode;
  const notFound = pageContext.is404 || status === 404;
  const title = notFound ? 'Page not found' : 'Something went wrong';
  const message = notFound
    ? 'The page you are looking for has moved or no longer exists.'
    : 'We could not load this page. Please try again in a moment.';

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <a href="/" className="flex items-center gap-3">
            <img src={siteLogoSrc()} alt="Learnwithuncletee" className="h-10 w-10 object-contain" />
            <span className="text-lg font-extrabold tracking-tight">Learnwithuncletee</span>
          </a>
          <a
            href="/"
            className="rounded-full bg-brand-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-800"
          >
            Back to home
          </a>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-20">
        <div className="max-w-xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.3em] text-brand-700">{status ?? 500}</p>
          <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">{title}</h1>
          <p className="mt-4 text-base leading-relaxed text-muted">{message}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href="/"
              className="rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-800"
            >
              Go to homepage
            </a>
            <a
              href="/contact"
              className="rounded-full border border-line bg-white px-6 py-3 text-sm font-bold text-ink transition hover:border-brand-300"
            >
              Contact the school
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
