import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bot,
  BrainCircuit,
  CircleHelp,
  ListChecks,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  UserRound,
  Wand2,
} from 'lucide-react';
import type { PracticeQuestion } from '../types';
import { buildAiReply, type AiLink } from '../aiBrain';
import { PageIntro } from '../components/ElearningBits';

interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  links?: AiLink[];
}

const STORAGE_KEY = 'lwu_elearning_ai_chat_v1';

const SUGGESTIONS = [
  'Quiz me on Mathematics',
  'Explain photosynthesis simply',
  'How do I solve simultaneous equations?',
  'Give me a JAMB study plan',
];

const CAPABILITIES = [
  { icon: BrainCircuit, title: 'Explain any topic', hint: 'Simple steps with examples' },
  { icon: ListChecks, title: 'Quiz you', hint: 'Instant marking & explanations' },
  { icon: Wand2, title: 'Solve problems', hint: 'Worked, step-by-step methods' },
  { icon: Sparkles, title: 'Study coaching', hint: 'Plans, exam tips & focus' },
];

export const AiBuddyPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = (searchParams.get('q') ?? '').trim();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [quiz, setQuiz] = useState<PracticeQuestion | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const handledPromptRef = useRef<string | null>(null);

  // Load chat history for this browser tab.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setMessages(
            parsed.filter(
              (item): item is ChatMessage =>
                item &&
                typeof item === 'object' &&
                (item.role === 'user' || item.role === 'ai') &&
                typeof item.text === 'string',
            ),
          );
        }
      }
    } catch {
      /* storage unavailable */
    }
    setHydrated(true);
  }, []);

  // Persist the conversation for this tab.
  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      /* ignore */
    }
  }, [messages, hydrated]);

  // Clean up any pending reply timer on unmount.
  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;
    const userMessage: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setTyping(true);
    let reply: Awaited<ReturnType<typeof buildAiReply>>;
    try {
      reply = await buildAiReply(text, quiz);
    } catch {
      reply = {
        text: 'Sorry — I could not reach the Elearn library just now. Please try again in a moment.',
        links: [{ label: '📘 Study notes', to: '/elearning/study' }],
        nextQuiz: quiz,
      };
    }
    setQuiz(reply.nextQuiz);
    const delay = Math.min(1500, 500 + reply.text.length * 3);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'ai',
          text: reply.text,
          ...(reply.links?.length ? { links: reply.links } : {}),
        },
      ]);
      setTyping(false);
      timerRef.current = null;
    }, delay);
  };

  // Auto-ask prompts passed through links, e.g. /elearning/ai?q=Explain%20photosynthesis
  useEffect(() => {
    if (!hydrated) return;
    if (!qParam || handledPromptRef.current === qParam) return;
    handledPromptRef.current = qParam;
    sendMessage(qParam);
    setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, qParam]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input);
    }
  };

  const clearChat = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setTyping(false);
    setMessages([]);
    setQuiz(null);
    setInput('');
    handledPromptRef.current = null;
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  return (
    <div>
      <PageIntro
        eyebrow="AI Study Buddy"
        title="Your personal study helper, anytime"
        description="Ask questions, get step-by-step explanations and quiz yourself. Preview replies are built from the Elearning library right on this device."
      >
        <button
          type="button"
          onClick={clearChat}
          disabled={messages.length === 0 && !typing}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-xs font-extrabold text-emerald-800 hover:border-emerald-400 disabled:opacity-40"
        >
          <RotateCcw size={14} aria-hidden="true" /> New chat
        </button>
      </PageIntro>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
        {/* Chat panel */}
        <section className="flex min-h-[62vh] flex-col overflow-hidden rounded-3xl border border-line bg-white lg:h-[72vh]">
          <header className="flex items-center gap-3 border-b border-line bg-emerald-950 px-4 py-3 text-white sm:px-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lime-300 text-emerald-950">
              <Bot size={19} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold leading-tight">Learnwithuncletee AI Study Buddy</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold text-emerald-100/75">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-lime-300" />
                Online · preview mode
              </p>
            </div>
            <span className="hidden rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide text-emerald-50 sm:inline">
              Sample AI
            </span>
          </header>

          <div
            ref={scrollRef}
            className="flex-1 space-y-4 overflow-y-auto bg-[#fbfdfc] px-4 py-5 sm:px-5"
            aria-live="polite"
            aria-label="Chat conversation"
          >
            {messages.length === 0 && !typing && (
              <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-4">
                <p className="flex items-center gap-2 text-sm font-extrabold text-ink">
                  <span className="text-lg" aria-hidden="true">
                    👋
                  </span>{' '}
                  Hi! I’m your AI Study Buddy.
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Ask me to explain a topic, walk through a problem, quiz you, or suggest what to
                  study next. Pick a suggestion below to get started.
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {CAPABILITIES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="flex items-center gap-2.5 rounded-xl border border-line bg-[#f7faf8] px-3 py-2"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                          <Icon size={14} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[11px] font-extrabold text-ink">
                            {item.title}
                          </span>
                          <span className="block truncate text-[10px] text-muted">{item.hint}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {messages.map((message) =>
              message.role === 'user' ? (
                <div key={message.id} className="flex justify-end gap-2">
                  <div className="max-w-[86%]">
                    <div className="whitespace-pre-line rounded-2xl rounded-br-md bg-emerald-900 px-4 py-2.5 text-sm leading-relaxed text-white">
                      {message.text}
                    </div>
                  </div>
                  <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                    <UserRound size={14} aria-hidden="true" />
                  </span>
                </div>
              ) : (
                <div key={message.id} className="flex items-start gap-2">
                  <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-900 text-lime-300">
                    <Bot size={14} aria-hidden="true" />
                  </span>
                  <div className="max-w-[90%]">
                    <div className="whitespace-pre-line rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3 text-sm leading-relaxed text-ink/90">
                      {message.text}
                    </div>
                    {message.links && message.links.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {message.links.map((link) => (
                          <Link
                            key={link.to}
                            to={link.to}
                            className="inline-flex min-h-9 items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-800 transition hover:border-emerald-400 hover:bg-emerald-100"
                          >
                            {link.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ),
            )}

            {typing && (
              <div className="flex items-start gap-2" aria-label="AI Study Buddy is typing">
                <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-900 text-lime-300">
                  <Bot size={14} aria-hidden="true" />
                </span>
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" />
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-line bg-white px-3 pb-3 pt-2.5 sm:px-4">
            <div className="mb-2 flex gap-1.5 overflow-x-auto pb-0.5" aria-label="Suggested prompts">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={typing}
                  onClick={() => sendMessage(suggestion)}
                  className="min-h-9 shrink-0 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 text-[11px] font-extrabold text-emerald-800 transition hover:border-emerald-400 hover:bg-emerald-50 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="flex items-end gap-2">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Message the AI Study Buddy</span>
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  maxLength={600}
                  placeholder="Ask about any topic… (Enter to send)"
                  className="max-h-32 min-h-11 w-full resize-none rounded-2xl border border-line bg-[#f7faf8] px-3.5 py-2.5 text-base outline-none focus:border-emerald-500 sm:text-sm"
                />
              </label>
              <button
                type="submit"
                disabled={typing || !input.trim()}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-900 text-white transition hover:bg-emerald-700 disabled:opacity-40"
              >
                <Send size={16} aria-hidden="true" />
              </button>
            </form>
            <p className="mt-1.5 text-center text-[10px] text-muted">
              Preview responses are rule-based and may be incomplete. Always check with your teacher.
            </p>
          </div>
        </section>

        {/* Sidebar */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-800">
              <MessageSquareText size={12} aria-hidden="true" /> How to ask good questions
            </p>
            <ul className="mt-2 space-y-2 text-xs leading-relaxed text-emerald-950">
              <li>• Name the subject and topic: “Explain linear equations”.</li>
              <li>• Ask for a quiz: “Quiz me on Biology”.</li>
              <li>• Request a plan: “JAMB study plan for 6 weeks”.</li>
              <li>• Tap the linked notes to read the full lesson.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-line bg-white p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">
              Prefer a human?
            </p>
            <p className="mt-1.5 text-sm font-extrabold text-ink">Ask a teacher or classmate</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Post your question in Ask & Answer and the school community will help you out.
            </p>
            <Link
              to="/elearning/questions/ask"
              className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-emerald-900 px-3.5 text-[11px] font-extrabold text-white hover:bg-emerald-700"
            >
              <CircleHelp size={13} aria-hidden="true" /> Ask the community
            </Link>
          </div>

          <div className="rounded-2xl border border-line bg-white p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">
              While you wait
            </p>
            <div className="mt-2 space-y-1.5">
              {[
                { label: '📘 Study notes library', to: '/elearning/study' },
                { label: '🎬 Video lessons', to: '/elearning/videos' },
                { label: '🧪 CBT practice centre', to: '/elearning/practice' },
                { label: '📜 Past questions', to: '/elearning/past-questions' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex min-h-9 items-center rounded-xl px-2.5 text-xs font-bold text-ink transition hover:bg-emerald-50 hover:text-emerald-800"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
