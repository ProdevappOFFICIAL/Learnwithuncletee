import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Bot,
  CheckCircle2,
  ChevronDown,
  EyeOff,
  MessageSquare,
  RefreshCw,
  Send,
  Trash2,
  Trophy,
} from 'lucide-react';
import { elearnApi } from '@/lib/elearnApi';
import {
  btnDanger,
  btnGhost,
  btnPrimary,
  ErrorBanner,
  FilterTabs,
  LoadingBlock,
  PageHeader,
  SearchField,
  StatusPill,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';

const QA_STATUS_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'ANSWERED', label: 'Answered' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'HIDDEN', label: 'Hidden' },
];

export const ElearnQaPage = () => {
  const { data, loading, error, reload, setError } = useElearnStaffList<any>('/qa/threads');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((thread) => {
      if (statusFilter !== 'ALL' && thread.status !== statusFilter) return false;
      if (!q) return true;
      return `${thread.title} ${thread.body} ${thread.author}`.toLowerCase().includes(q);
    });
  }, [data, query, statusFilter]);

  const act = async (key: string, fn: () => Promise<any>) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
      await reload();
      return true;
    } catch (err: any) {
      setError(err?.message ?? 'Action failed.');
      return false;
    } finally {
      setBusy(null);
    }
  };

  const changeStatus = (thread: any, status: string) =>
    act(`thread-${thread.id}`, () => elearnApi.patch('staff', `/qa/threads/${thread.id}`, { status }));

  const deleteThread = (thread: any) => {
    if (!window.confirm('Delete this question thread and all its answers?')) return;
    act(`thread-${thread.id}`, () => elearnApi.del('staff', `/qa/threads/${thread.id}`));
  };

  const updateAnswer = (answer: any, payload: any) =>
    act(`answer-${answer.id}`, () => elearnApi.patch('staff', `/qa/answers/${answer.id}`, payload));

  const deleteAnswer = (answer: any) => {
    if (!window.confirm('Delete this answer?')) return;
    act(`answer-${answer.id}`, () => elearnApi.del('staff', `/qa/answers/${answer.id}`));
  };

  const postReply = async (thread: any) => {
    if (replyBody.trim().length < 2) {
      setError('Write an answer before posting.');
      return;
    }
    const ok = await act(`reply-${thread.id}`, () =>
      elearnApi.post('staff', `/qa/threads/${thread.id}/answers`, { body: replyBody.trim() }),
    );
    if (ok) {
      setReplyBody('');
      setReplyFor(null);
      setExpandedId(thread.id);
    }
  };

  return (
    <div>
      <PageHeader
        title="Ask & Answer"
        description="Moderate pupil questions. Answer as a teacher, mark the accepted answer, hide or remove anything inappropriate."
        action={
          <button type="button" onClick={reload} className={btnGhost} disabled={loading}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
          </button>
        }
      />
      <ErrorBanner message={error} />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <SearchField value={query} onChange={setQuery} placeholder="Search questions or authors…" className="md:max-w-sm md:flex-1" />
        <FilterTabs options={QA_STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} label="Filter threads by status" />
      </div>

      {loading ? (
        <LoadingBlock />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          <MessageSquare size={22} className="mx-auto mb-2 text-muted/60" aria-hidden="true" />
          No questions match these filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((thread) => {
            const expanded = expandedId === thread.id;
            return (
              <article key={thread.id} className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${thread.category === 'Academic' ? 'bg-sky-50 text-sky-800' : 'bg-amber-50 text-amber-800'}`}>
                    {thread.category}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">
                    {thread.subjectName || 'General'} · {thread.author} · {thread.createdAt}
                  </span>
                  <span className="ml-auto flex items-center gap-2">
                    <StatusPill status={thread.status} />
                    <span className="text-[10px] font-semibold text-muted">{thread.answers.length} answer{thread.answers.length === 1 ? '' : 's'}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : thread.id)}
                  aria-expanded={expanded}
                  className="mt-2 flex w-full items-start justify-between gap-3 text-left"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-extrabold leading-snug text-ink">{thread.title}</span>
                    {!expanded && <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted">{thread.body}</span>}
                  </span>
                  <ChevronDown size={16} className={`mt-0.5 shrink-0 text-muted transition ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>

                {expanded && (
                  <div className="mt-3 space-y-3 border-t border-line pt-3">
                    <p className="whitespace-pre-line text-sm leading-7 text-ink/90">{thread.body}</p>

                    {thread.answers.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-line bg-[#fbfdfc] px-3.5 py-3 text-xs text-muted">No answers yet. Be the first to help.</p>
                    ) : (
                      <ul className="space-y-2.5">
                        {thread.answers.map((answer: any) => (
                          <li key={answer.id} className={`rounded-xl border p-3 ${answer.hidden ? 'border-rose-200 bg-rose-50/50' : answer.accepted ? 'border-emerald-300 bg-emerald-50/40' : 'border-line bg-[#fbfdfc]'}`}>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-extrabold text-ink">{answer.author}</span>
                              <span className="text-[10px] font-semibold text-muted">{answer.role}</span>
                              {answer.teacher && <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-100 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-sky-800"><BadgeCheck size={10} aria-hidden="true" /> Teacher</span>}
                              {answer.ai && <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-800"><Bot size={10} aria-hidden="true" /> AI</span>}
                              {answer.accepted && <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white"><CheckCircle2 size={10} aria-hidden="true" /> Accepted</span>}
                              {answer.hidden && <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white"><EyeOff size={10} aria-hidden="true" /> Hidden</span>}
                              <span className="ml-auto text-[10px] font-semibold text-muted">{answer.createdAt}</span>
                            </div>
                            <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-ink/90">{answer.body}</p>
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              <button type="button" disabled={busy === `answer-${answer.id}`} onClick={() => updateAnswer(answer, { isAccepted: !answer.accepted })} className="min-h-8 rounded-full border border-line bg-white px-2.5 text-[10px] font-extrabold text-emerald-800 hover:border-emerald-400 disabled:opacity-50">
                                {answer.accepted ? 'Unaccept' : 'Accept'}
                              </button>
                              <button type="button" disabled={busy === `answer-${answer.id}`} onClick={() => updateAnswer(answer, { isHidden: !answer.hidden })} className="min-h-8 rounded-full border border-line bg-white px-2.5 text-[10px] font-extrabold text-amber-800 hover:border-amber-400 disabled:opacity-50">
                                {answer.hidden ? 'Unhide' : 'Hide'}
                              </button>
                              <button type="button" disabled={busy === `answer-${answer.id}`} onClick={() => deleteAnswer(answer)} className="min-h-8 rounded-full border border-rose-200 bg-rose-50 px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-400 disabled:opacity-50">
                                Delete
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}

                    {replyFor === thread.id ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                        <label className="block text-[11px] font-extrabold text-ink">
                          Answer as {thread.authorRole === 'Student' ? 'staff' : 'staff'} (shows a Teacher badge)
                          <textarea value={replyBody} onChange={(e) => setReplyBody(e.target.value)} rows={3} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500" placeholder="Write a clear, encouraging answer…" />
                        </label>
                        <div className="mt-2 flex gap-2">
                          <button type="button" onClick={() => postReply(thread)} disabled={busy === `reply-${thread.id}`} className={btnPrimary}>
                            <Send size={12} aria-hidden="true" /> {busy === `reply-${thread.id}` ? 'Posting…' : 'Post answer'}
                          </button>
                          <button type="button" onClick={() => { setReplyFor(null); setReplyBody(''); }} className={btnGhost}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <button type="button" onClick={() => { setReplyFor(thread.id); setReplyBody(''); }} className={btnPrimary}>
                        <MessageSquare size={13} aria-hidden="true" /> Answer as staff
                      </button>
                    )}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <label className="flex items-center gap-1.5 text-[10px] font-extrabold text-muted">
                    Status
                    <select
                      value={thread.status}
                      onChange={(e) => changeStatus(thread, e.target.value)}
                      disabled={busy === `thread-${thread.id}`}
                      className="min-h-8 rounded-full border border-line bg-white px-2.5 text-[10px] font-extrabold text-ink outline-none focus:border-emerald-500"
                    >
                      <option value="OPEN">Open</option>
                      <option value="ANSWERED">Answered</option>
                      <option value="CLOSED">Closed</option>
                      <option value="HIDDEN">Hidden</option>
                    </select>
                  </label>
                  <span className="text-[10px] font-semibold text-muted">{thread.views} views · {thread.upvotes} helpful</span>
                  <button type="button" onClick={() => deleteThread(thread)} disabled={busy === `thread-${thread.id}`} className={`${btnDanger} ml-auto`}>
                    <Trash2 size={12} aria-hidden="true" /> Delete thread
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const ElearnLeaderboardPage = () => {
  const { data, loading, error, reload } = useElearnStaffList<any>('/leaderboard');
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((entry) => !q || `${entry.name} ${entry.className}`.toLowerCase().includes(q));
  }, [data, query]);

  return (
    <div>
      <PageHeader
        title="Leaderboard"
        description="XP is computed from saved CBT attempts and completed lessons — no manual editing, so rankings can't be gamed from the client."
        action={
          <button type="button" onClick={reload} className={btnGhost} disabled={loading}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
          </button>
        }
      />
      <ErrorBanner message={error} />
      <SearchField value={query} onChange={setQuery} placeholder="Search learners or classes…" className="mb-4 max-w-sm" />

      {loading ? (
        <LoadingBlock />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">
          <Trophy size={22} className="mx-auto mb-2 text-muted/60" aria-hidden="true" />
          No ranked learners yet. XP appears once students complete lessons or submit CBTs.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="hidden grid-cols-[60px_1.5fr_1fr_auto_auto_auto] items-center gap-3 border-b border-line bg-[#fbfdfc] px-4 py-2.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-muted md:grid">
            <span>Rank</span><span>Learner</span><span>Class</span><span>CBTs</span><span>Accuracy</span><span>XP</span>
          </div>
          <ol className="divide-y divide-line">
            {filtered.map((entry, index) => (
              <li key={entry.userId ?? entry.name} className="grid grid-cols-[44px_1fr_auto] items-center gap-3 px-4 py-3 md:grid-cols-[60px_1.5fr_1fr_auto_auto_auto]">
                <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold ${index < 3 ? 'bg-amber-100 text-amber-800' : 'bg-cream text-muted'}`}>{index + 1}</span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 truncate text-xs font-extrabold text-ink">{entry.name} <span aria-hidden="true">{entry.badge}</span></span>
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-muted md:hidden">
                    {entry.className} · {entry.cbtCount} CBTs · {entry.accuracy}% accuracy · streak {entry.streak}d
                  </span>
                </span>
                <span className="hidden truncate text-xs font-semibold text-muted md:block">{entry.className}</span>
                <span className="hidden text-xs font-semibold text-muted md:block">{entry.cbtCount}</span>
                <span className="hidden text-xs font-semibold text-muted md:block">{entry.accuracy}% · 🔥 {entry.streak}d</span>
                <span className="text-right text-sm font-extrabold text-emerald-800">{Number(entry.xp).toLocaleString()} <span className="text-[9px] font-extrabold uppercase text-muted">XP</span></span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
};
