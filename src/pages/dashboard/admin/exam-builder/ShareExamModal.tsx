import { useEffect, useState } from 'react';
import { CheckSquare, Loader2, Share2, Square } from 'lucide-react';
import { EmptyState, Modal } from '@/components/dashboard/DashboardUI';
import { apiPost } from '@/lib/api';
import type { ClassItem, CombinationItem } from '@/data/dashboard';

interface ShareExamModalProps {
  open: boolean;
  onClose: () => void;
  examId: string;
  examName: string;
  /** Classes the paper is already offered to. */
  existingClassIds: string[];
  classes: ClassItem[];
  combinations: CombinationItem[];
  onShared: (count: number) => void;
}

export const ShareExamModal = ({
  open,
  onClose,
  examId,
  examName,
  existingClassIds,
  classes,
  combinations,
  onShared,
}: ShareExamModalProps) => {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [combinationId, setCombinationId] = useState('');
  const [visible, setVisible] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPicked(new Set());
    setCombinationId('');
    setVisible(true);
    setBusy(false);
    setError(null);
  }, [open]);

  const existing = new Set(existingClassIds);
  const rows = classes.filter((cls) => !existing.has(cls.id));

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const save = async () => {
    if (!picked.size) {
      setError('Choose at least one class to share this paper with.');
      return;
    }
    setBusy(true);
    setError(null);
    let shared = 0;
    const failures: string[] = [];
    for (const classId of picked) {
      try {
        await apiPost(`/exams/${examId}/offerings`, {
          classId,
          combinationId: combinationId || null,
          visible,
        });
        shared += 1;
      } catch (err: any) {
        failures.push(err?.message ?? 'Could not create the class offering.');
      }
    }
    setBusy(false);
    if (shared > 0) {
      onShared(shared);
      if (failures.length === 0) {
        onClose();
        return;
      }
      setError(`${shared} class(es) linked. ${failures.length} failed: ${failures[0]}`);
      setPicked(new Set());
    } else {
      setError(failures[0] ?? 'Could not share this paper.');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Share "${examName}"`} size="lg">
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-muted">
          The paper, subjects and questions stay exactly the same. Each class you add here gets its own
          offering/sitting, so pupils in that class can be deployed against the same shared paper.
        </p>

        <label className="block text-sm font-semibold">
          Combination (optional)
          <select
            value={combinationId}
            onChange={(event) => setCombinationId(event.target.value)}
            className="mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500"
          >
            <option value="">All combinations / general</option>
            {combinations.map((combination) => (
              <option key={combination.id} value={combination.id}>
                {combination.name}
              </option>
            ))}
          </select>
        </label>

        <div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">
              Classes <span className="font-normal text-muted">({picked.size} selected)</span>
            </p>
            {rows.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setPicked(
                    picked.size === rows.length ? new Set() : new Set(rows.map((cls) => cls.id)),
                  )
                }
                className="text-xs font-bold text-brand-700 hover:text-brand-500"
              >
                {picked.size === rows.length ? 'Clear all' : 'Select all'}
              </button>
            )}
          </div>
          {classes.length === 0 ? (
            <div className="mt-2">
              <EmptyState message="No classes loaded yet." />
            </div>
          ) : rows.length === 0 ? (
            <div className="mt-2">
              <EmptyState message="This paper is already offered to every class." />
            </div>
          ) : (
            <ul className="mt-2 max-h-56 divide-y divide-line overflow-y-auto rounded border border-line">
              {rows.map((cls) => {
                const checked = picked.has(cls.id);
                return (
                  <li key={cls.id}>
                    <button
                      type="button"
                      onClick={() => toggle(cls.id)}
                      aria-pressed={checked}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors ${
                        checked ? 'bg-brand-50' : 'bg-white hover:bg-cream'
                      }`}
                    >
                      <span className={checked ? 'text-brand-700' : 'text-muted'}>
                        {checked ? <CheckSquare size={17} aria-hidden="true" /> : <Square size={17} aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-bold text-ink">{cls.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {existing.size > 0 && (
            <p className="mt-2 text-xs text-muted">
              Already offered: {existing.size} class(es) — shown disabled.
            </p>
          )}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={visible}
          onClick={() => setVisible((value) => !value)}
          className={`flex min-h-11 w-full items-center justify-between rounded border px-4 text-sm font-bold ${
            visible ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-muted'
          }`}
        >
          <span>Visible to pupils in the selected classes</span>
          <span>{visible ? 'Visible' : 'Hidden'}</span>
        </button>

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
            disabled={busy || picked.size === 0 || !examId}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? (
              <>
                <Loader2 size={15} className="animate-spin" aria-hidden="true" /> Sharing…
              </>
            ) : (
              <>
                <Share2 size={15} aria-hidden="true" /> Share with {picked.size || ''} class{picked.size === 1 ? '' : 'es'}
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
