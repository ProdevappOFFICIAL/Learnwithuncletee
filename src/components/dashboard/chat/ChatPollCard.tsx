import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList, Users, X } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';

export interface PollState {
  id: string;
  conversationId: string;
  question: string;
  options: Array<{
    id: string;
    text: string;
    votes: number;
    voters?: Array<{ userId: string; name: string; img?: string | null }>;
  }>;
  allowMultiple: boolean;
  anonymous: boolean;
  closesAt: string | null;
  closed: boolean;
  totalVotes: number;
  totalSelections: number;
  myVotes: string[];
  voters?: Array<{
    userId: string;
    name: string;
    img?: string | null;
    optionIds: string[];
  }>;
  canManage: boolean;
}

export function ChatPollCard({ pollId }: { pollId: string }) {
  const qc = useQueryClient();
  const pollQuery = useQuery({
    queryKey: ['chat-poll', pollId],
    queryFn: async () => (await apiGet<PollState>(`/chat/polls/${pollId}`)).data,
    enabled: Boolean(pollId),
    staleTime: 15_000,
    retry: false,
  });
  const poll = pollQuery.data;
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [votersOpen, setVotersOpen] = useState(false);

  const myVotesKey = useMemo(() => (poll?.myVotes ?? []).join(','), [poll?.myVotes]);
  useEffect(() => {
    setSelected(poll?.myVotes ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poll?.id, myVotesKey]);

  if (pollQuery.isPending) {
    return (
      <div className="mt-1 w-[260px] max-w-full rounded-xl border border-line bg-white p-3 text-xs text-muted sm:w-[320px]">
        Loading poll…
      </div>
    );
  }
  if (pollQuery.isError || !poll) {
    return (
      <div className="mt-1 w-[260px] max-w-full rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800 sm:w-[320px]">
        Could not load this poll.
      </div>
    );
  }

  const showResults = poll.totalVotes > 0 || poll.closed;
  const toggle = (optionId: string) => {
    if (poll.closed || busy) return;
    setError(null);
    setSelected((prev) => {
      if (poll.allowMultiple) {
        return prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId];
      }
      return [optionId];
    });
  };

  const vote = async () => {
    if (!selected.length) {
      setError('Choose an option first.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await apiPost<PollState>(`/chat/polls/${poll.id}/vote`, {
        optionIds: selected,
      });
      qc.setQueryData(['chat-poll', poll.id], response.data);
    } catch (err: any) {
      setError(err?.message ?? 'Could not record your vote');
    } finally {
      setBusy(false);
    }
  };

  const closePoll = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await apiPost<PollState>(`/chat/polls/${poll.id}/close`, {});
      qc.setQueryData(['chat-poll', poll.id], response.data);
    } catch (err: any) {
      setError(err?.message ?? 'Could not close the poll');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-1 w-[270px] max-w-full rounded-xl border border-line bg-white p-3 text-left text-ink shadow-sm sm:w-[380px]">
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-700">
          <ClipboardList size={12} aria-hidden="true" /> Poll
        </p>
        <span className="text-[10px] font-semibold text-muted">
          {poll.closed ? 'Closed' : poll.allowMultiple ? 'Multiple choice' : 'Single choice'}
        </span>
      </div>
      <p className="mt-1.5 text-sm font-extrabold leading-snug text-ink">{poll.question}</p>
      <div className="mt-2.5 space-y-1.5">
        {poll.options.map((option) => {
          const active = selected.includes(option.id);
          const pct = poll.totalSelections
            ? Math.round((option.votes / poll.totalSelections) * 100)
            : 0;
          const myVote = poll.myVotes.includes(option.id);
          return (
            <button
              key={option.id}
              type="button"
              disabled={poll.closed || busy}
              onClick={() => toggle(option.id)}
              className={`relative block w-full overflow-hidden rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                active ? 'border-brand-500 bg-brand-50' : 'border-line bg-cream hover:border-brand-300'
              } ${poll.closed ? 'cursor-default' : ''}`}
            >
              {showResults && (
                <span
                  className="absolute inset-y-0 left-0 bg-brand-100/80"
                  style={{ width: `${Math.max(0, pct)}%` }}
                  aria-hidden="true"
                />
              )}
              <span className="relative flex items-center gap-2">
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    active ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white'
                  }`}
                >
                  {active && <Check size={10} aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1 break-words font-semibold text-ink">{option.text}</span>
                {showResults && (
                  <span className="shrink-0 text-[10px] font-bold text-muted">
                    {option.votes} · {pct}%{myVote ? ' ✓' : ''}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[11px] font-semibold text-rose-700">
          {error}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex flex-wrap items-center gap-2 text-[10px] font-semibold text-muted">
          <span>
            {poll.totalVotes} voter{poll.totalVotes === 1 ? '' : 's'}
            {poll.anonymous ? ' · anonymous' : ''}
          </span>
          {!poll.anonymous && poll.totalVotes > 0 && (
            <button
              type="button"
              onClick={() => setVotersOpen(true)}
              className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-500"
            >
              <Users size={10} aria-hidden="true" /> View voters
            </button>
          )}
        </span>
        <div className="flex items-center gap-2">
          {poll.canManage && !poll.closed && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void closePoll()}
              className="rounded border border-line px-2 py-1 text-[10px] font-bold text-muted hover:border-rose-300 hover:text-rose-700 disabled:opacity-50"
            >
              Close poll
            </button>
          )}
          {!poll.closed && (
            <button
              type="button"
              disabled={busy || !selected.length}
              onClick={() => void vote()}
              className="rounded bg-brand-500 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {busy ? 'Saving…' : poll.myVotes.length ? 'Update vote' : 'Vote'}
            </button>
          )}
        </div>
      </div>

      {votersOpen && !poll.anonymous && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Poll voters"
        >
          <button
            type="button"
            aria-label="Close voters"
            onClick={() => setVotersOpen(false)}
            className="absolute inset-0 bg-brand-900/75"
          />
          <div className="relative z-10 flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
            <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700">Poll voters</p>
                <p className="truncate text-sm font-extrabold text-ink">{poll.question}</p>
              </div>
              <button
                type="button"
                onClick={() => setVotersOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              {poll.options.map((option) => {
                const voters =
                  option.voters ??
                  (poll.voters ?? [])
                    .filter((voter) => voter.optionIds.includes(option.id))
                    .map((voter) => ({ userId: voter.userId, name: voter.name, img: voter.img }));
                return (
                  <section key={option.id} className="rounded-lg border border-line">
                    <div className="flex items-center justify-between gap-2 border-b border-line bg-cream/70 px-3 py-2">
                      <p className="min-w-0 break-words text-xs font-bold text-ink">{option.text}</p>
                      <span className="shrink-0 text-[10px] font-extrabold text-brand-800">
                        {option.votes}
                      </span>
                    </div>
                    {voters.length ? (
                      <ul className="divide-y divide-line/70">
                        {voters.map((voter) => (
                          <li key={`${option.id}-${voter.userId}`} className="flex items-center gap-2 px-3 py-2">
                            {voter.img ? (
                              <img src={voter.img} alt="" className="h-6 w-6 rounded-full object-cover" />
                            ) : (
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-900 text-[9px] font-extrabold text-lime-accent">
                                {voter.name
                                  .split(' ')
                                  .map((part) => part.trim()[0])
                                  .filter(Boolean)
                                  .slice(0, 2)
                                  .join('')
                                  .toUpperCase() || '?'}
                              </span>
                            )}
                            <span className="text-xs font-semibold text-ink">{voter.name}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-3 py-2 text-[11px] text-muted">No votes for this option.</p>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
