import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { ArrowUp, Bot, CheckCircle2, ExternalLink, Loader2, Phone, Sparkles, User } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Container } from '@/components/ui/Container';
import { apiGetPublic, apiPostPublic } from '@/lib/api';
import { ASK_PLACEHOLDERS, useTypewriter } from '@/lib/useTypewriter';
import { ROUTES } from '@/routes/paths';
import { useSiteGlobal } from '@/site/SiteContent';

type AssistanceField = {
  name: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'textarea';
  required: boolean;
  placeholder?: string;
  autoComplete?: string;
};

type AssistanceFormAction = {
  id: string;
  type: 'form';
  kind: 'CONTACT' | 'CALLBACK' | 'ADMISSION';
  title: string;
  description?: string;
  submitLabel: string;
  fields: AssistanceField[];
};

type AssistanceLinksAction = {
  id: string;
  type: 'links';
  title: string;
  links: Array<{ label: string; href: string; style: 'primary' | 'secondary' }>;
};

type AssistanceAction = AssistanceFormAction | AssistanceLinksAction;

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: AssistanceAction[];
  error?: boolean;
};

type AssistanceInfo = {
  name: string;
  tagline?: string;
  contact: {
    address?: string;
    email?: string;
    hours?: string;
    phones: Array<{ label: string; number: string; href?: string }>;
  };
  suggestions?: string[];
};

const FALLBACK_SUGGESTIONS = [
  'How do I apply for admission?',
  'What are the school fees?',
  'Book a call with the school',
  'How do I create a student account?',
];

const WELCOME: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hello! I'm **Learnwithuncletee Assistance**. Ask me anything about the school — admissions, programmes, fees guidance, contacting the office, or creating a student/parent account.",
};

const fieldClass =
  'mt-1.5 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

const isExternalHref = (href: string) =>
  /^(https?:|tel:|mailto:)/i.test(href);

const FormActionCard = ({ action }: { action: AssistanceFormAction }) => {
  const [values, setValues] = useState<Record<string, string>>({});
  const [honeypot, setHoneypot] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const response = await apiPostPublic<{ id?: string }>('/assistance/actions', {
        kind: action.kind,
        fields: values,
        website: honeypot,
      });
      setDone(response.message ?? 'Thank you — your details have been sent to the school.');
    } catch (err: any) {
      setError(err?.message ?? 'Could not send your details. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <p className="flex items-start gap-2 font-semibold">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{done}</span>
        </p>
        <p className="mt-2 text-xs text-emerald-800/80">
          The school will reach out using the contact details you provided.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-brand-200 bg-white p-4 shadow-sm">
      <p className="font-display text-base font-extrabold text-ink">{action.title}</p>
      {action.description && <p className="mt-1 text-xs leading-relaxed text-muted">{action.description}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {action.fields.map((field) => (
          <label
            key={field.name}
            className={`block text-xs font-bold text-ink ${field.type === 'textarea' ? 'sm:col-span-2' : ''}`}
          >
            {field.label}
            {field.required && <span className="text-rose-600"> *</span>}
            {field.type === 'textarea' ? (
              <textarea
                name={field.name}
                required={field.required}
                placeholder={field.placeholder}
                rows={3}
                value={values[field.name] ?? ''}
                onChange={(event) => setValues((prev) => ({ ...prev, [field.name]: event.target.value }))}
                className={`${fieldClass} py-2.5`}
              />
            ) : (
              <input
                name={field.name}
                type={field.type}
                required={field.required}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                value={values[field.name] ?? ''}
                onChange={(event) => setValues((prev) => ({ ...prev, [field.name]: event.target.value }))}
                className={fieldClass}
              />
            )}
          </label>
        ))}
        <input
          type="text"
          value={honeypot}
          onChange={(event) => setHoneypot(event.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />
      </div>
      {error && (
        <p role="alert" className="mt-3 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="mt-3 inline-flex min-h-11 items-center justify-center rounded bg-brand-500 px-4 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-60"
      >
        {busy ? 'Sending…' : action.submitLabel}
      </button>
    </form>
  );
};

const LinksActionCard = ({ action }: { action: AssistanceLinksAction }) => (
  <div className="rounded-xl border border-line bg-white p-3">
    <p className="text-xs font-extrabold uppercase tracking-wide text-muted">{action.title}</p>
    <div className="mt-2 flex flex-wrap gap-2">
      {action.links.map((link) =>
        isExternalHref(link.href) ? (
          <a
            key={`${link.label}:${link.href}`}
            href={link.href}
            target={link.href.startsWith('https:') ? '_blank' : undefined}
            rel="noreferrer"
            className={`inline-flex min-h-10 items-center gap-1.5 rounded px-3.5 py-2 text-xs font-bold transition ${
              link.style === 'primary'
                ? 'bg-brand-500 text-white hover:bg-brand-700'
                : 'border border-line bg-white text-brand-800 hover:border-brand-500'
            }`}
          >
            {link.label}
            {link.href.startsWith('https:') && <ExternalLink size={12} aria-hidden="true" />}
          </a>
        ) : (
          <Link
            key={`${link.label}:${link.href}`}
            to={link.href}
            className={`inline-flex min-h-10 items-center rounded px-3.5 py-2 text-xs font-bold transition ${
              link.style === 'primary'
                ? 'bg-brand-500 text-white hover:bg-brand-700'
                : 'border border-line bg-white text-brand-800 hover:border-brand-500'
            }`}
          >
            {link.label}
          </Link>
        ),
      )}
    </div>
  </div>
);

export const AssistancePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const site = useSiteGlobal();
  const initialQuestion = useRef(searchParams.get('q')?.trim() ?? '');
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState('');
  const typedPlaceholder = useTypewriter(ASK_PLACEHOLDERS, {
    enabled: input.length === 0,
    holdMs: 2200,
  });
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>(FALLBACK_SUGGESTIONS);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const autoSent = useRef(false);

  const info = useQuery({
    queryKey: ['assistance-info'],
    queryFn: async () => (await apiGetPublic<AssistanceInfo>('/assistance/info')).data,
    staleTime: 5 * 60_000,
  });
  useEffect(() => {
    if (info.data?.suggestions?.length) setSuggestions(info.data.suggestions);
  }, [info.data]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  const ask = useCallback(
    async (raw: string, current: ChatMessage[]) => {
      const text = raw.trim();
      if (!text) return;
      const history = current
        .filter((message) => !message.error && message.id !== 'welcome')
        .slice(-10)
        .map((message) => ({ role: message.role, content: message.content }));
      const userMessage: ChatMessage = { id: `u-${Date.now()}`, role: 'user', content: text };
      setMessages((prev) => [...prev, userMessage]);
      setBusy(true);
      try {
        const response = await apiPostPublic<{
          reply: string;
          actions?: AssistanceAction[];
          suggestions?: string[];
        }>('/assistance/chat', { message: text, history });
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: response.data.reply,
            actions: Array.isArray(response.data.actions) ? response.data.actions : [],
          },
        ]);
        if (Array.isArray(response.data.suggestions) && response.data.suggestions.length) {
          setSuggestions(response.data.suggestions);
        }
      } catch (err: any) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            error: true,
            content:
              err?.message ??
              'Sorry, I could not answer right now. Please try again or contact the school office.',
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (autoSent.current) return;
    const q = initialQuestion.current;
    if (!q) return;
    autoSent.current = true;
    const next = new URLSearchParams(searchParams);
    next.delete('q');
    setSearchParams(next, { replace: true });
    void ask(q, [WELCOME]);
  }, [ask, searchParams, setSearchParams]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!input.trim() || busy) return;
    const text = input;
    setInput('');
    void ask(text, messages);
  };

  const contact = info.data?.contact;
  const phones = contact?.phones?.length
    ? contact.phones
    : ((site.phoneContacts ?? []) as Array<{ label?: string; number?: string; href?: string }>).map((item) => ({
        label: String(item.label ?? 'Phone'),
        number: String(item.number ?? ''),
        href: item.href,
      }));

  return (
    <Layout hideCta>
      <section className="bg-cream py-10 sm:py-14">
        <Container className="max-w-4xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-700">
                <Sparkles size={13} aria-hidden="true" /> Learnwithuncletee Assistance
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold text-ink sm:text-4xl">
                Ask us anything about the school
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                Get quick answers about admissions, programmes, fees guidance and school contact details. You can
                also send an enquiry, book a callback or create a student/parent account.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-brand-800">
              <Bot size={13} aria-hidden="true" /> AI assistant
            </span>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
            <div
              ref={scrollRef}
              className="max-h-[62vh] min-h-[340px] space-y-4 overflow-y-auto overscroll-contain bg-cream/50 p-4 sm:p-5"
              aria-live="polite"
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-2.5 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {message.role === 'assistant' && (
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-900 text-lime-accent">
                      <Bot size={15} aria-hidden="true" />
                    </span>
                  )}
                  <div className={`max-w-[85%] space-y-2 ${message.role === 'user' ? 'items-end' : ''}`}>
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        message.role === 'user'
                          ? 'rounded-br-md bg-brand-900 text-white'
                          : message.error
                            ? 'rounded-bl-md border border-rose-200 bg-rose-50 text-rose-900'
                            : 'rounded-bl-md border border-line bg-white text-ink'
                      }`}
                    >
                      {message.role === 'user' ? (
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      ) : (
                        <div className="space-y-2 [&_a]:font-bold [&_a]:text-brand-700 [&_a]:underline [&_li]:ml-4 [&_ol]:list-decimal [&_p]:leading-relaxed [&_ul]:list-disc">
                          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
                            {message.content}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                    {message.actions?.map((action) =>
                      action.type === 'form' ? (
                        <FormActionCard key={action.id} action={action} />
                      ) : (
                        <LinksActionCard key={action.id} action={action} />
                      ),
                    )}
                  </div>
                  {message.role === 'user' && (
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-800">
                      <User size={15} aria-hidden="true" />
                    </span>
                  )}
                </div>
              ))}
              {busy && (
                <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Assistance is typing…
                </div>
              )}
            </div>

            <div className="border-t border-line bg-white p-3 sm:p-4">
              {messages.length <= 2 && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      disabled={busy}
                      onClick={() => void ask(suggestion, messages)}
                      className="rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-brand-800 transition hover:border-brand-500 disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
              <form onSubmit={submit} className="flex items-end gap-2">
                <label htmlFor="assistance-input" className="sr-only">
                  Ask a question
                </label>
                <textarea
                  id="assistance-input"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      if (!busy && input.trim()) {
                        const text = input;
                        setInput('');
                        void ask(text, messages);
                      }
                    }
                  }}
                  rows={1}
                  maxLength={1500}
                  placeholder={typedPlaceholder || 'Ask a question about Learnwithuncletee…'}
                  className="max-h-32 min-h-12 flex-1 resize-y rounded-xl border border-line bg-white px-3.5 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  aria-label="Send question"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white transition hover:bg-brand-700 disabled:opacity-50"
                >
                  <ArrowUp size={18} aria-hidden="true" />
                </button>
              </form>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                AI answers use the school's public information and may be incomplete. For official confirmation,
                please contact the school office or send an enquiry. Never share passwords or payment details.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-white p-4 text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Call the school</p>
              <ul className="mt-2 space-y-1.5">
                {phones.map((phone) => (
                  <li key={`${phone.label}:${phone.number}`}>
                    <a
                      href={phone.href || `tel:${phone.number.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-ink hover:text-brand-700"
                    >
                      <Phone size={13} aria-hidden="true" />
                      {phone.number}
                      <span className="text-xs font-normal text-muted">({phone.label})</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-line bg-white p-4 text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Email</p>
              <p className="mt-2 break-words font-semibold text-ink">
                {contact?.email || (site.email as string) || 'info@learnwithuncletee.org'}
              </p>
              <Link to={ROUTES.contact} className="mt-2 inline-block text-xs font-bold text-brand-700 underline">
                Send an enquiry instead
              </Link>
            </div>
            <div className="rounded-xl border border-line bg-white p-4 text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Visit / portal</p>
              <p className="mt-2 text-ink">{contact?.address || (site.address as string) || ''}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs font-bold text-brand-700">
                <Link to={`${ROUTES.login}?mode=signup`} className="underline">
                  Create account
                </Link>
                <Link to={ROUTES.login} className="underline">
                  Portal login
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </Layout>
  );
};
