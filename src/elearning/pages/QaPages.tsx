import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  BadgeCheck,
  Bot,
  CheckCircle2,
  Clock,
  Eye,
  LogIn,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import { elearnKeys, useElearnPublic } from '../api';
import type { ElearningSubject, QaThread } from '../types';
import { EmptyState, PageIntro, Pill, QaCard } from '../components/ElearningBits';
import { useElearnLearner } from '../auth/ElearnAuthContext';

type QaCategoryFilter = 'All' | QaThread['category'];
const CATEGORY_FILTERS: QaCategoryFilter[] = ['All', 'Academic', 'School-based'];

const initialsOf = (name: string) =>
  name.split(' ').filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || '?';

const LoginRequired = ({ redirect, message }: { redirect: string; message: string }) => (
  <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6 text-center sm:p-8">
    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-900 text-lime-300">
      <LogIn size={20} aria-hidden="true" />
    </span>
    <p className="mt-3 text-sm font-extrabold text-ink">Sign in to continue</p>
    <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">{message}</p>
    <div className="mt-4 flex flex-wrap justify-center gap-2">
      <Link
        to={`/elearning/login?redirect=${encodeURIComponent(redirect)}`}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-emerald-900 px-5 text-sm font-extrabold text-white hover:bg-emerald-700"
      >
        <LogIn size={15} aria-hidden="true" /> Student sign in
      </Link>
      <Link
        to="/elearning/register"
        className="inline-flex min-h-11 items-center rounded-full border border-emerald-300 bg-white px-5 text-sm font-extrabold text-emerald-800 hover:border-emerald-500"
      >
        Create account
      </Link>
    </div>
  </div>
);

export const QaFeedPage = () => {
  const [category, setCategory] = useState<QaCategoryFilter>('All');
  const [query, setQuery] = useState('');
  const { data: allThreads = [], isPending, isError, refetch } = useElearnPublic<QaThread[]>(elearnKeys.qa, '/questions');

  const threads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allThreads.filter((thread) => {
      if (category !== 'All' && thread.category !== category) return false;
      if (q && !`${thread.title} ${thread.body} ${thread.tags.join(' ')} ${thread.author} ${thread.subjectName ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allThreads, category, query]);

  const totalAnswers = allThreads.reduce((sum, thread) => sum + thread.answers.length, 0);

  return (
    <div>
      <PageIntro
        eyebrow="Ask & Answer"
        title="Questions from pupils, answered by teachers & AI"
        description="Stuck on a topic or a school matter? Search previous questions or ask the community — classmates, teachers and the AI Study Buddy are here to help."
      >
        <Link to="/elearning/questions/ask" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-emerald-900 px-5 text-sm font-extrabold text-white hover:bg-emerald-700">
          <Plus size={16} aria-hidden="true" /> Ask a question
        </Link>
      </PageIntro>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          { icon: MessageCircle, label: 'Questions', value: allThreads.length, tone: 'bg-emerald-50 text-emerald-800' },
          { icon: CheckCircle2, label: 'Answers', value: totalAnswers, tone: 'bg-sky-50 text-sky-800' },
          { icon: Users, label: 'Teachers & AI helping', value: 'Daily', tone: 'bg-amber-50 text-amber-800' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.tone}`}>
                <Icon size={16} aria-hidden="true" />
              </span>
              <div>
                <p className="text-base font-extrabold leading-none text-ink">{item.value}</p>
                <p className="mt-1 text-[10px] font-extrabold uppercase tracking-wide text-muted">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block min-w-0 flex-1">
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search questions, topics or tags…"
            aria-label="Search questions"
            className="min-h-11 w-full rounded-full border border-line bg-white pl-10 pr-4 text-base outline-none focus:border-emerald-500 sm:text-sm"
          />
        </label>
        <div className="flex gap-1.5" role="tablist" aria-label="Filter questions">
          {CATEGORY_FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={category === item}
              onClick={() => setCategory(item)}
              className={`min-h-10 rounded-full px-3.5 text-xs font-extrabold transition ${
                category === item ? 'bg-emerald-900 text-white' : 'border border-line bg-white text-muted hover:text-emerald-800'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {isPending ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-32 animate-pulse rounded-2xl border border-line bg-white" />
              ))}
            </div>
          ) : isError ? (
            <EmptyState emoji="📡" title="Could not load questions" message="Check your connection and try again.">
              <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white">
                <RefreshCw size={13} aria-hidden="true" /> Try again
              </button>
            </EmptyState>
          ) : threads.length === 0 ? (
            <EmptyState emoji="💬" title="No questions match your search" message="Try a different keyword, or be the first to ask this question.">
              <Link to="/elearning/questions/ask" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white">
                <Plus size={14} aria-hidden="true" /> Ask a question
              </Link>
            </EmptyState>
          ) : (
            <div className="space-y-3">
              {threads.map((thread) => (
                <QaCard key={thread.slug} thread={thread} />
              ))}
            </div>
          )}
        </div>

        <aside className="space-y-3 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-800">
              <Sparkles size={12} aria-hidden="true" /> Get unstuck faster
            </p>
            <p className="mt-1.5 text-sm font-extrabold text-ink">Need an explanation right now?</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Ask the AI Study Buddy for a step-by-step walkthrough, or post your question for teachers and classmates.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to="/elearning/ai" className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-emerald-900 px-3.5 text-[11px] font-extrabold text-white hover:bg-emerald-700">
                <Bot size={13} aria-hidden="true" /> Ask AI
              </Link>
              <Link to="/elearning/questions/ask" className="inline-flex min-h-9 items-center rounded-full border border-emerald-300 bg-white px-3.5 text-[11px] font-extrabold text-emerald-800">
                Ask community
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-white p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">How it works</p>
            <ol className="mt-2.5 space-y-2.5 text-xs leading-relaxed text-muted">
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-extrabold text-emerald-800">1</span>
                Sign in with your Elearn student account and ask a clear question.
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-extrabold text-emerald-800">2</span>
                Teachers, classmates and the AI Study Buddy answer — the best answer is marked “Accepted”.
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-extrabold text-emerald-800">3</span>
                Found it useful? Upvote the answer so other pupils can find it too.
              </li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
};

export const QaDetailPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useElearnLearner();
  const { data: thread, isPending, isError, refetch } = useElearnPublic<QaThread>(
    elearnKeys.qaThread(slug ?? ''),
    slug ? `/questions/${encodeURIComponent(slug)}` : null,
  );
  const { data: allThreads = [] } = useElearnPublic<QaThread[]>(elearnKeys.qa, '/questions');
  const [upvoted, setUpvoted] = useState(false);
  const [answerBody, setAnswerBody] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  const related = useMemo(() => {
    if (!thread) return [];
    return allThreads.filter((item) => item.slug !== thread.slug && item.subjectSlug === thread.subjectSlug).slice(0, 3);
  }, [allThreads, thread]);

  if (isPending) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="h-80 animate-pulse rounded-3xl border border-line bg-white" />
        <div className="h-40 animate-pulse rounded-2xl border border-line bg-white" />
      </div>
    );
  }

  if (isError || !thread) {
    return (
      <EmptyState emoji="💬" title="Question not found" message="This question may have been removed or hidden by a moderator.">
        <button type="button" onClick={() => refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-xs font-extrabold text-emerald-800">
          <RefreshCw size={13} aria-hidden="true" /> Retry
        </button>
        <Link to="/elearning/questions" className="inline-flex min-h-10 items-center rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white">
          Back to questions
        </Link>
      </EmptyState>
    );
  }

  const answers = thread.answers ?? [];

  const submitAnswer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!slug) return;
    const body = answerBody.trim();
    if (body.length < 4) {
      setPostError('Write a helpful answer before posting.');
      return;
    }
    setPosting(true);
    setPostError(null);
    try {
      await elearnApi.post('learner', `/public/elearn/questions/${encodeURIComponent(slug)}/answers`, { body });
      setAnswerBody('');
      setSubmitted(true);
      await refetch();
    } catch (err: any) {
      setPostError(err?.message ?? 'Could not post your answer.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div>
      <Link to="/elearning/questions" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950">
        <ArrowLeft size={14} aria-hidden="true" /> All questions
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <article className="rounded-3xl border border-line bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={thread.category === 'Academic' ? 'sky' : 'amber'}>{thread.category}</Pill>
              <span className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">
                {thread.subjectName || 'General'}
              </span>
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-muted">
                <Clock size={12} aria-hidden="true" /> {thread.createdAt}
              </span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight text-ink sm:text-[1.7rem]">{thread.title}</h1>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-ink/90">{thread.body}</p>

            {thread.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {thread.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-cream px-2.5 py-1 text-[10px] font-bold text-muted">#{tag}</span>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-900 text-[11px] font-extrabold text-lime-300">
                  {initialsOf(thread.author)}
                </span>
                <div>
                  <p className="text-xs font-extrabold text-ink">{thread.author}</p>
                  <p className="text-[10px] font-semibold text-muted">{thread.authorRole}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-[10px] font-bold text-muted">
                  <Eye size={12} aria-hidden="true" /> {thread.views} views
                </span>
                <button
                  type="button"
                  onClick={() => setUpvoted((value) => !value)}
                  aria-pressed={upvoted}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] font-extrabold transition ${
                    upvoted ? 'border-emerald-400 bg-emerald-50 text-emerald-800' : 'border-line bg-white text-muted hover:border-emerald-300 hover:text-emerald-800'
                  }`}
                >
                  <ArrowUp size={13} aria-hidden="true" /> {thread.upvotes + (upvoted ? 1 : 0)} helpful
                </button>
              </div>
            </div>
          </article>

          <section className="mt-6">
            <h2 className="font-display text-lg font-extrabold text-ink">
              {answers.length} {answers.length === 1 ? 'answer' : 'answers'}
            </h2>
            {answers.length === 0 ? (
              <p className="mt-2 rounded-2xl border border-dashed border-line bg-white px-4 py-5 text-xs text-muted">
                No answers yet. Be the first to help — or ask the AI Study Buddy for an instant explanation.
              </p>
            ) : (
              <ol className="mt-3 space-y-3">
                {answers.map((answer) => (
                  <li key={answer.id} className={`rounded-2xl border bg-white p-4 sm:p-5 ${answer.accepted ? 'border-emerald-300 ring-1 ring-emerald-200' : 'border-line'}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${answer.tone}`}>
                        {initialsOf(answer.author)}
                      </span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-ink">
                          {answer.author}
                          {answer.teacher && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-50 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-sky-800">
                              <BadgeCheck size={10} aria-hidden="true" /> Teacher
                            </span>
                          )}
                          {answer.ai && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-emerald-800">
                              <Bot size={10} aria-hidden="true" /> AI
                            </span>
                          )}
                          {answer.accepted && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
                              <CheckCircle2 size={10} aria-hidden="true" /> Accepted
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] font-semibold text-muted">{answer.role} · {answer.createdAt}</p>
                      </div>
                      <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-bold text-muted">
                        <ArrowUp size={12} aria-hidden="true" /> {answer.upvotes}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-7 text-ink/90">{answer.body}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="mt-6 rounded-3xl border border-line bg-white p-5 sm:p-6">
            <h2 className="font-display text-base font-extrabold text-ink">Your answer</h2>
            {user ? (
              <>
                <p className="mt-1 text-xs text-muted">Answering as {user.name} ({user.className ?? 'Student'}).</p>
                {submitted && (
                  <p className="mt-3 flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                    <CheckCircle2 size={14} aria-hidden="true" /> Answer posted — thank you for helping!
                  </p>
                )}
                {postError && (
                  <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{postError}</p>
                )}
                <form onSubmit={submitAnswer} className="mt-3 space-y-3">
                  <textarea
                    value={answerBody}
                    onChange={(event) => setAnswerBody(event.target.value)}
                    rows={4}
                    minLength={4}
                    required
                    placeholder="Explain the answer step by step so others can learn from it…"
                    aria-label="Your answer"
                    className="w-full rounded-2xl border border-line bg-[#f7faf8] px-4 py-3 text-base outline-none focus:border-emerald-500 sm:text-sm"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] text-muted">Be kind, clear and encouraging.</span>
                    <button type="submit" disabled={posting} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-900 px-4 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60">
                      <Send size={13} aria-hidden="true" /> {posting ? 'Posting…' : 'Post answer'}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="mt-3">
                <LoginRequired
                  redirect={`/elearning/questions/${thread.slug}`}
                  message="Sign in with your Elearn student account to post an answer. It only takes a moment."
                />
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-800">
              <Bot size={12} aria-hidden="true" /> Still confused?
            </p>
            <p className="mt-1.5 text-sm font-extrabold text-ink">Ask the AI Study Buddy</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">Get another explanation, a worked example or a quick quiz on this topic.</p>
            <Link
              to={`/elearning/ai?q=${encodeURIComponent(`I need help understanding: ${thread.title}`)}`}
              className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-emerald-900 px-3.5 text-[11px] font-extrabold text-white hover:bg-emerald-700"
            >
              <Bot size={13} aria-hidden="true" /> Open AI Study Buddy
            </Link>
          </div>

          {thread.subjectSlug && (
            <Link to={`/elearning/study/${thread.subjectSlug}`} className="block rounded-2xl border border-line bg-white p-4 transition hover:border-emerald-300">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">Related subject</p>
              <p className="mt-1 text-sm font-extrabold text-ink">{thread.subjectName || thread.subjectSlug}</p>
              <p className="mt-1 text-xs text-muted">Open the study notes for this subject.</p>
            </Link>
          )}

          {related.length > 0 && (
            <div>
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">
                More on {thread.subjectName || 'this subject'}
              </p>
              <div className="space-y-3">
                {related.map((item) => (
                  <QaCard key={item.slug} thread={item} />
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export const QaAskPage = () => {
  const { user, loading } = useElearnLearner();
  const navigate = useNavigate();
  const { data: subjects = [] } = useElearnPublic<ElearningSubject[]>(elearnKeys.subjects, '/subjects');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<QaThread['category']>('Academic');
  const [subjectSlug, setSubjectSlug] = useState('mathematics');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (cleanTitle.length < 8) return setError('Give your question a clear title of at least 8 characters.');
    if (cleanBody.length < 10) return setError('Add a little more detail so teachers and classmates can help.');
    setPosting(true);
    try {
      const res = await elearnApi.post<QaThread>('learner', '/public/elearn/questions', {
        title: cleanTitle,
        body: cleanBody,
        category: category === 'School-based' ? 'SCHOOL_BASED' : 'ACADEMIC',
        subjectSlug,
      });
      navigate(`/elearning/questions/${res.data.slug}`);
    } catch (err: any) {
      setError(err?.message ?? 'Could not post your question.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/elearning/questions" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950">
        <ArrowLeft size={14} aria-hidden="true" /> All questions
      </Link>

      <PageIntro
        eyebrow="Ask & Answer"
        title="Ask a question"
        description="Good questions get great answers. Include what you have tried and where you got stuck."
      />

      {loading ? (
        <div className="h-72 animate-pulse rounded-3xl border border-line bg-white" />
      ) : !user ? (
        <LoginRequired
          redirect="/elearning/questions/ask"
          message="Questions are linked to your Elearn student account so teachers can follow up and you can track answers. Sign in or create a free student account to ask."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
          <form onSubmit={submit} className="space-y-4 rounded-3xl border border-line bg-white p-5 sm:p-6">
            {error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</p>
            )}
            <label className="block text-xs font-extrabold text-ink">
              Question title
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. How do I find the angle in a triangle ratio question?"
                maxLength={120}
                required
                className="mt-1.5 min-h-12 w-full rounded-xl border border-line bg-[#f7faf8] px-3.5 text-base font-medium outline-none focus:border-emerald-500 sm:text-sm"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-extrabold text-ink">
                Category
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value as QaThread['category'])}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-line bg-[#f7faf8] px-3 text-base font-medium outline-none focus:border-emerald-500 sm:text-sm"
                >
                  <option value="Academic">Academic — subject or exam topic</option>
                  <option value="School-based">School-based — school life & events</option>
                </select>
              </label>
              <label className="block text-xs font-extrabold text-ink">
                Subject
                <select
                  value={subjectSlug}
                  onChange={(event) => setSubjectSlug(event.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-line bg-[#f7faf8] px-3 text-base font-medium outline-none focus:border-emerald-500 sm:text-sm"
                >
                  {subjects.map((subject) => (
                    <option key={subject.slug} value={subject.slug}>{subject.emoji} {subject.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-xs font-extrabold text-ink">
              Your question
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={6}
                placeholder="Write your question in full. Share the question number, what you already tried and where you got stuck…"
                required
                className="mt-1.5 w-full rounded-xl border border-line bg-[#f7faf8] px-3.5 py-3 text-base font-medium outline-none focus:border-emerald-500 sm:text-sm"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-[10px] leading-relaxed text-muted">Posting as {user.name} · {user.className ?? 'Student'}</p>
              <button type="submit" disabled={posting} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-emerald-900 px-5 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60">
                <Send size={15} aria-hidden="true" /> {posting ? 'Posting…' : 'Post question'}
              </button>
            </div>
          </form>

          <aside className="space-y-3">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-800">Tips for a great question</p>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-amber-950">
                <li>• Say exactly which part confuses you.</li>
                <li>• Show the working you have tried so far.</li>
                <li>• Mention your class or exam (WAEC, JAMB, NECO).</li>
                <li>• Keep the title short and specific.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-800">
                <Bot size={12} aria-hidden="true" /> Need it instantly?
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">The AI Study Buddy replies right away with step-by-step explanations and quizzes.</p>
              <Link to="/elearning/ai" className="mt-3 inline-flex min-h-9 items-center rounded-full bg-emerald-900 px-3.5 text-[11px] font-extrabold text-white hover:bg-emerald-700">
                Ask AI instead
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
