import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUp, Sparkles } from 'lucide-react';
import { ROUTES } from '@/routes/paths';

/**
 * Floating "Ask Anything" bar on the landing page. Submitting opens the
 * Learnwithuncletee Assistance page with the question prefilled and sent.
 */
export const AskBar = () => {
  const [value, setValue] = useState('');
  const navigate = useNavigate();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const question = value.trim();
    navigate(
      question ? `${ROUTES.assistance}?q=${encodeURIComponent(question)}` : ROUTES.assistance,
    );
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 sm:bottom-6">
      <form
        onSubmit={submit}
        role="search"
        aria-label="Ask anything about Learnwithuncletee"
        className="pointer-events-auto flex w-full max-w-2xl items-center gap-2 rounded-full border border-white/15 bg-brand-900/95 p-1.5 pl-4 text-white shadow-[0_18px_50px_rgba(4,40,22,0.35)] backdrop-blur"
      >
        <Sparkles size={17} className="shrink-0 text-lime-accent" aria-hidden="true" />
        <label htmlFor="landing-ask-input" className="sr-only">
          Ask anything about Learnwithuncletee
        </label>
        <input
          id="landing-ask-input"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Ask anything about Learnwithuncletee…"
          maxLength={1500}
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/60"
        />
        <span className="hidden shrink-0 text-[10px] font-bold uppercase tracking-wider text-white/50 sm:inline">
          AI Assistance
        </span>
        <button
          type="submit"
          aria-label="Ask Learnwithuncletee Assistance"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime-accent text-brand-900 transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
};
