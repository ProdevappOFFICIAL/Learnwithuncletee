import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, ExternalLink, Save, Sparkles } from 'lucide-react';
import { Card, ErrorState, LoadingSkeleton, Pill } from '@/components/dashboard/DashboardUI';
import { apiGet, apiPut } from '@/lib/api';
import { ROUTES } from '@/routes/paths';

interface AssistantContextResponse {
  context: string;
  updatedAt: string | null;
  maxLength: number;
}

const PLACEHOLDER = `Write everything the public AI assistant should know about the school. For example:

About the school
- Learnwithuncletee is a ... school located at ...
- Our mission is ...
- School hours are ...

Admissions
- How to apply: ...
- Required documents: ...
- Entrance assessment / interview details: ...

School fees
- Tuition per term by class: ...
- Other fees (uniform, books, transport, PTA): ...
- Payment methods and deadlines: ...
- Are instalments allowed? ...

Policies & FAQs
- Uniform policy, resumption dates, sick bay, transport routes, ...
- Who to contact for bursary, admissions or portal support ...

Use clear headings and bullet points. Write facts only — the assistant will use this as its source of truth.`;

export const AssistantContextCard = () => {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['assistant-context-settings'],
    queryFn: async () => (await apiGet<AssistantContextResponse>('/settings/assistant-context')).data,
    staleTime: 30_000,
  });
  const [draft, setDraft] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [maxLength, setMaxLength] = useState(20000);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!query.data) return;
    setDraft(query.data.context ?? '');
    setUpdatedAt(query.data.updatedAt);
    setMaxLength(query.data.maxLength ?? 20000);
    setDirty(false);
  }, [query.data]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setNotice(null);
    setError(null);
    if (draft.length > maxLength) {
      setError(`Keep the context under ${maxLength.toLocaleString()} characters.`);
      return;
    }
    setBusy(true);
    try {
      const response = await apiPut<AssistantContextResponse>('/settings/assistant-context', {
        context: draft,
      });
      setDraft(response.data.context);
      setUpdatedAt(response.data.updatedAt);
      setMaxLength(response.data.maxLength ?? maxLength);
      setDirty(false);
      setNotice('AI assistant context saved. The public assistant will use it immediately.');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['assistant-context-settings'] }),
        qc.invalidateQueries({ queryKey: ['admin-detailed'] }),
      ]);
    } catch (err: any) {
      setError(err?.message ?? 'Could not save the AI assistant context');
    } finally {
      setBusy(false);
    }
  };

  const configured = draft.trim().length > 0;
  const remaining = maxLength - draft.length;

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-700">
            <Bot size={14} aria-hidden="true" /> Public AI assistant
          </p>
          <h3 className="mt-2 font-display text-lg font-extrabold">AI assistant context</h3>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            This is the school&apos;s source of truth for the AI assistant on the landing page and
            Assistance page. Add details about the school, admissions, school fees, policies and
            contacts — anything visitors commonly ask about. Published website content is still
            included, but this context takes priority.
          </p>
        </div>
        <Pill tone={configured ? 'emerald' : 'amber'}>
          {configured ? 'Context configured' : 'Using website content only'}
        </Pill>
      </div>

      {query.isPending ? (
        <div className="mt-4">
          <LoadingSkeleton rows={4} />
        </div>
      ) : query.isError ? (
        <div className="mt-4">
          <ErrorState
            message="Could not load AI assistant context"
            onRetry={() => query.refetch()}
          />
        </div>
      ) : (
        <form onSubmit={save} className="mt-5 space-y-4">
          {notice && (
            <p role="status" className="border-l-2 border-lime-accent bg-brand-50 px-4 py-3 text-sm text-brand-800">
              {notice}
            </p>
          )}
          {error && (
            <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </p>
          )}

          <label className="block text-sm font-semibold">
            School context for the AI assistant
            <textarea
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setDirty(true);
                setNotice(null);
              }}
              rows={16}
              maxLength={maxLength}
              placeholder={PLACEHOLDER}
              className="mt-2 min-h-[320px] w-full resize-y rounded border border-line bg-white px-3 py-2.5 font-mono text-[13px] leading-relaxed text-ink outline-none placeholder:text-muted/60 focus:border-brand-500"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className={remaining < 0 ? 'font-bold text-rose-700' : 'text-muted'}>
              {draft.length.toLocaleString()} / {maxLength.toLocaleString()} characters
            </span>
            <span className="text-muted">
              {updatedAt
                ? `Last saved ${new Date(updatedAt).toLocaleString()}`
                : 'Not saved yet'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={busy || !dirty || remaining < 0}
              className="inline-flex min-h-11 items-center gap-2 rounded bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {busy ? (
                <Sparkles size={15} className="animate-pulse" aria-hidden="true" />
              ) : (
                <Save size={15} aria-hidden="true" />
              )}
              {busy ? 'Saving…' : 'Save AI context'}
            </button>
            {dirty && (
              <button
                type="button"
                onClick={() => {
                  setDraft(query.data?.context ?? '');
                  setDirty(false);
                  setError(null);
                  setNotice(null);
                }}
                className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink"
              >
                Discard changes
              </button>
            )}
            <Link
              to={ROUTES.assistance}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
            >
              Test the public assistant <ExternalLink size={14} aria-hidden="true" />
            </Link>
          </div>
        </form>
      )}
    </Card>
  );
};
