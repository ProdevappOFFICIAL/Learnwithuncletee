import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';

export interface PollState {
  id: string;
  conversationId: string;
  question: string;
  options: Array<{ id: string; text: string; votes: number }>;
  allowMultiple: boolean;
  anonymous: boolean;
  closesAt: string | null;
  closed: boolean;
  totalVotes: number;
  totalSelections: number;
  myVotes: string[];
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
        <span className="text-[10px] font-semibold text-muted">
          {poll.totalVotes} voter{poll.totalVotes === 1 ? '' : 's'}
          {poll.anonymous ? ' · anonymous' : ''}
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
    </div>
  );
}
