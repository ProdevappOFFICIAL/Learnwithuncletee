import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUp, Sparkles } from 'lucide-react';
import { ROUTES } from '@/routes/paths';
import { ASK_PLACEHOLDERS, useTypewriter } from '@/lib/useTypewriter';

const QUICK_QUESTIONS = [
  'How do I apply for admission?',
  'What are the school fees?',
  'Book a call with the school',
  'How do I contact the school secretary?',
];

/**
 * Floating "Ask Anything" bar on the landing page. Submitting opens the
 * Learnwithuncletee Assistance page with the question prefilled and sent.
 * The placeholder types through example questions, and the bar expands with
 * quick-question chips when focused.
 */
export const AskBar = () => {
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const navigate = useNavigate();
  const placeholder = useTypewriter(ASK_PLACEHOLDERS, { enabled: value.length === 0 });

  const goToAssistance = (question: string) => {
    const clean = question.trim();
    navigate(clean ? `${ROUTES.assistance}?q=${encodeURIComponent(clean)}` : ROUTES.assistance);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    goToAssistance(value);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 sm:bottom-6">
      <form
        onSubmit={submit}
        role="search"
        aria-label="Ask anything about Learnwithuncletee"
        className={`pointer-events-auto w-full rounded-[30px] border text-white backdrop-blur transition-all duration-300 ease-out ${
          focused
            ? 'max-w-4xl border-lime-accent/45 bg-brand-900 shadow-[0_24px_70px_rgba(4,40,22,0.5)]'
            : 'max-w-2xl border-white/15 bg-brand-900/95 shadow-[0_18px_50px_rgba(4,40,22,0.35)]'
        }`}
      >
        <div className="flex items-center gap-2 p-1.5 pl-4">
          <Sparkles
            size={17}
            className={`shrink-0 text-lime-accent transition-transform duration-300 ${focused ? 'scale-110' : ''}`}
            aria-hidden="true"
          />
          <label htmlFor="landing-ask-input" className="sr-only">
            Ask anything about Learnwithuncletee
          </label>
          <input
            id="landing-ask-input"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={value ? undefined : placeholder}
            maxLength={1500}
            autoComplete="off"
            className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/60"
          />
          <span
            className={`hidden shrink-0 text-[10px] font-bold uppercase tracking-wider text-white/50 transition-opacity sm:inline ${
              focused ? 'opacity-100' : 'opacity-80'
            }`}
          >
            AI Assistance
          </span>
          <button
            type="submit"
            aria-label="Ask Learnwithuncletee Assistance"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime-accent text-brand-900 transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ArrowUp size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Expands on focus: quick questions + hint */}
        <div
          className={`grid transition-all duration-300 ease-out ${
            focused ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div className="border-t border-white/10 px-4 pb-3 pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    tabIndex={focused ? 0 : -1}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => goToAssistance(question)}
                    className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-white/80 transition hover:border-lime-accent/60 hover:text-white"
                  >
                    {question}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[10px] font-medium text-white/45">
                Press Enter to open Learnwithuncletee Assistance with your question.
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
