import { useMemo, useState } from 'react';
import { CheckSquare, Link2, Loader2, Search, Square } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton, Modal, Pill } from '@/components/dashboard/DashboardUI';
import { useResource } from '@/context/AuthContext';
import { apiPost } from '@/lib/api';
import type { SubjectItem } from '@/data/dashboard';

interface AddSubjectsModalProps {
  open: boolean;
  onClose: () => void;
  classId: string;
  examId: string;
  /** Subjects already linked on the visible page (extra guard while the full list loads). */
  linkedIds?: string[];
  onAdded: (count: number) => void;
}

export const AddSubjectsModal = (props: AddSubjectsModalProps) => {
  if (!props.open) return null;
  return (
    <Modal open={props.open} onClose={props.onClose} title="Add existing subjects" size="lg">
      <AddSubjectsBody {...props} />
    </Modal>
  );
};

const AddSubjectsBody = ({ classId, examId, linkedIds = [], onClose, onAdded }: AddSubjectsModalProps) => {
  const availableQuery = useResource<SubjectItem[]>(classId ? '/subjects' : null, {
    classId,
    limit: 200,
  });
  const linkedQuery = useResource<SubjectItem[]>(examId ? '/subjects' : null, {
    examId,
    classId,
    limit: 200,
  });

  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const excluded = useMemo(() => {
    const ids = new Set(linkedIds);
    for (const subject of linkedQuery.data ?? []) ids.add(subject.id);
    return ids;
  }, [linkedIds, linkedQuery.data]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (availableQuery.data ?? [])
      .filter((subject) => !excluded.has(subject.id))
      .filter((subject) => {
        if (!term) return true;
        return (
          subject.name.toLowerCase().includes(term) ||
          (subject.code ?? '').toLowerCase().includes(term)
        );
      });
  }, [availableQuery.data, excluded, search]);

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleAll = () => {
    if (rows.length > 0 && rows.every((row) => picked.has(row.id))) {
      setPicked(new Set());
    } else {
      setPicked(new Set(rows.map((row) => row.id)));
    }
  };

  const save = async () => {
    if (!picked.size) {
      setError('Select at least one subject from the library.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/exams/${examId}/subjects`, { subjectIds: [...picked], classId });
      onAdded(picked.size);
      onClose();
    } catch (err: any) {
      setError(err?.message ?? 'Could not link the selected subjects to this exam.');
    } finally {
      setBusy(false);
    }
  };

  const loading = availableQuery.loading || linkedQuery.loading;
  const failure = availableQuery.error || linkedQuery.error;

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-muted">
        Pick subjects that already exist in the <b className="text-ink">Subject Library</b> and are
        offered by this class. They are linked to this paper — the subject itself is never duplicated.
      </p>

      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-0 flex-1">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search the library by name or code…"
            aria-label="Search subjects in the library"
            className="min-h-11 w-full rounded border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500"
          />
        </label>
        <button
          type="button"
          onClick={toggleAll}
          disabled={rows.length === 0}
          className="min-h-11 rounded border border-line px-4 text-xs font-bold text-muted hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
        >
          {rows.length > 0 && rows.every((row) => picked.has(row.id)) ? 'Clear all' : 'Select all'}
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : failure ? (
        <ErrorState message={failure} onRetry={() => { availableQuery.reload(); linkedQuery.reload(); }} />
      ) : rows.length === 0 ? (
        <EmptyState
          message={
            search.trim()
              ? 'No library subjects match this search.'
              : 'Every subject in this class is already linked to the exam — or the class library is empty. Create a subject first.'
          }
        />
      ) : (
        <ul className="max-h-[50vh] divide-y divide-line overflow-y-auto rounded border border-line">
          {rows.map((subject) => {
            const checked = picked.has(subject.id);
            return (
              <li key={subject.id}>
                <button
                  type="button"
                  onClick={() => toggle(subject.id)}
                  aria-pressed={checked}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                    checked ? 'bg-brand-50' : 'bg-white hover:bg-cream'
                  }`}
                >
                  <span className={`mt-0.5 shrink-0 ${checked ? 'text-brand-700' : 'text-muted'}`}>
                    {checked ? <CheckSquare size={18} aria-hidden="true" /> : <Square size={18} aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-ink">{subject.name}</span>
                      {subject.code && (
                        <span className="rounded border border-line bg-cream px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-800">
                          {subject.code}
                        </span>
                      )}
                      {subject.active === false && <Pill tone="amber">Inactive</Pill>}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                      <span>{subject._count?.questions ?? 0} question(s) in the shared bank</span>
                      {(subject.classes ?? []).length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Link2 size={11} aria-hidden="true" />
                            {(subject.classes ?? []).map((cls) => cls.name).join(', ')}
                          </span>
                        </>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-line bg-cream px-4 py-3 text-xs text-muted">
        <span>
          <strong className="text-ink">{picked.size}</strong> subject(s) selected
        </span>
        <span>{excluded.size} already linked</span>
      </div>

      {error && (
        <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          disabled={busy || picked.size === 0}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? (
            <>
              <Loader2 size={15} className="animate-spin" aria-hidden="true" /> Linking…
            </>
          ) : (
            <>
              <Link2 size={15} aria-hidden="true" /> Add {picked.size || ''} subject{picked.size === 1 ? '' : 's'}
            </>
          )}
        </button>
      </div>
    </div>
  );
};
