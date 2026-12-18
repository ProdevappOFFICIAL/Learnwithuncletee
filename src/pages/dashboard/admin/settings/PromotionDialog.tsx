import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  ChevronLeft,
  GraduationCap,
  Loader2,
  Search,
  Square,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton, Modal, Pill } from '@/components/dashboard/DashboardUI';
import { apiGet, apiPost } from '@/lib/api';

export interface PromotionClass {
  id: string;
  name: string;
  studentCount: number;
  nextClassId: string | null;
  nextClassName: string | null;
  nextAction: 'class' | 'graduate' | 'none';
  nextNeedsTarget: boolean;
  prevClassId: string | null;
  prevClassName: string | null;
}

export interface PromotionOverview {
  session: string;
  term: string;
  isThirdTerm: boolean;
  alert: { id: string; title: string; message: string; status: string } | null;
  classes: PromotionClass[];
}

interface PromotionStudent {
  id: string;
  name: string;
  email: string;
  classId: string | null;
  className: string;
  admissionNumber: string;
  graduatedAt: string | null;
}

interface PreviewRow {
  studentId: string;
  name: string;
  admissionNumber: string;
  from: string;
  to: string;
  graduate: boolean;
  targetClassId?: string;
}

interface ApplyResult {
  updated: number;
  graduated: number;
  skipped: Array<{ studentId: string; reason: string }>;
  items: Array<{
    studentId: string;
    name: string;
    action: string;
    fromClassName: string;
    toClassName: string;
  }>;
}

type Direction = 'promote' | 'demote';

export const PromotionDialog = ({
  open,
  onClose,
  overview,
  onApplied,
}: {
  open: boolean;
  onClose: () => void;
  overview: PromotionOverview;
  onApplied: () => void;
}) => {
  const qc = useQueryClient();
  const [step, setStep] = useState<'classes' | 'students' | 'preview'>('classes');
  const [classSearch, setClassSearch] = useState('');
  const [selectedClassIds, setSelectedClassIds] = useState<Set<string>>(new Set());
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [targetOverrides, setTargetOverrides] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<{
    direction: Direction;
    studentIds: string[];
    overrides: Record<string, string>;
    rows: PreviewRow[];
    skipped: Array<{ name: string; reason: string }>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ApplyResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep('classes');
    setClassSearch('');
    setSelectedClassIds(new Set());
    setStudentSearch('');
    setSelectedStudentIds(new Set());
    setTargetOverrides({});
    setPreview(null);
    setError(null);
    setResult(null);
    setBusy(false);
  }, [open]);

  const classMap = useMemo(() => new Map(overview.classes.map((cls) => [cls.id, cls])), [overview.classes]);
  const classIds = useMemo(() => [...selectedClassIds].sort(), [selectedClassIds]);

  const studentsQuery = useQuery({
    queryKey: ['promotion-students', classIds],
    queryFn: async () =>
      (await apiGet<PromotionStudent[]>('/settings/promotion/students', { classIds: classIds.join(',') })).data,
    enabled: open && step !== 'classes' && classIds.length > 0,
  });
  const students = studentsQuery.data ?? [];

  const filteredClasses = useMemo(() => {
    const needle = classSearch.trim().toLowerCase();
    return overview.classes.filter((cls) => !needle || cls.name.toLowerCase().includes(needle));
  }, [overview.classes, classSearch]);

  const filteredStudents = useMemo(() => {
    const needle = studentSearch.trim().toLowerCase();
    return students.filter(
      (student) =>
        !needle ||
        student.name.toLowerCase().includes(needle) ||
        student.className.toLowerCase().includes(needle) ||
        (student.admissionNumber ?? '').toLowerCase().includes(needle),
    );
  }, [students, studentSearch]);

  const toggleClass = (id: string) => {
    setSelectedClassIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    const visibleIds = filteredStudents.map((student) => student.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedStudentIds.has(id));
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      visibleIds.forEach((id) => (allSelected ? next.delete(id) : next.add(id)));
      return next;
    });
  };

  const buildPreview = (direction: Direction, scope: 'selected' | 'all') => {
    const pool = scope === 'selected' ? students.filter((student) => selectedStudentIds.has(student.id)) : students;
    if (!pool.length) {
      setError(direction === 'promote' ? 'Select at least one student to promote.' : 'Select at least one student to demote.');
      return;
    }
    setError(null);
    const rows: PreviewRow[] = [];
    const skipped: Array<{ name: string; reason: string }> = [];
    const overrides: Record<string, string> = {};

    for (const student of pool) {
      if (!student.classId) {
        skipped.push({ name: student.name, reason: 'No current class' });
        continue;
      }
      const current = classMap.get(student.classId);
      if (!current) {
        skipped.push({ name: student.name, reason: 'Current class not recognised' });
        continue;
      }
      const overrideTargetId = targetOverrides[student.classId] || '';
      if (direction === 'promote') {
        if (overrideTargetId) {
          const target = classMap.get(overrideTargetId);
          if (!target) {
            skipped.push({ name: student.name, reason: 'Target class not found' });
            continue;
          }
          overrides[student.id] = target.id;
          rows.push({
            studentId: student.id,
            name: student.name,
            admissionNumber: student.admissionNumber,
            from: current.name,
            to: target.name,
            graduate: false,
            targetClassId: target.id,
          });
        } else if (current.nextAction === 'graduate') {
          rows.push({
            studentId: student.id,
            name: student.name,
            admissionNumber: student.admissionNumber,
            from: current.name,
            to: 'Graduated',
            graduate: true,
          });
        } else if (current.nextClassId) {
          rows.push({
            studentId: student.id,
            name: student.name,
            admissionNumber: student.admissionNumber,
            from: current.name,
            to: current.nextClassName ?? classMap.get(current.nextClassId)?.name ?? 'Next class',
            graduate: false,
            targetClassId: current.nextClassId,
          });
        } else {
          skipped.push({ name: student.name, reason: 'No higher class mapped — choose a target class' });
        }
      } else if (overrideTargetId) {
        const target = classMap.get(overrideTargetId);
        if (!target) {
          skipped.push({ name: student.name, reason: 'Target class not found' });
          continue;
        }
        overrides[student.id] = target.id;
        rows.push({
          studentId: student.id,
          name: student.name,
          admissionNumber: student.admissionNumber,
          from: current.name,
          to: target.name,
          graduate: false,
          targetClassId: target.id,
        });
      } else if (current.prevClassId) {
        rows.push({
          studentId: student.id,
          name: student.name,
          admissionNumber: student.admissionNumber,
          from: current.name,
          to: current.prevClassName ?? classMap.get(current.prevClassId)?.name ?? 'Previous class',
          graduate: false,
          targetClassId: current.prevClassId,
        });
      } else {
        skipped.push({ name: student.name, reason: 'No lower class mapped' });
      }
    }

    if (!rows.length) {
      setError('None of the selected students can be moved. Check the class mappings or select different students.');
      return;
    }
    setPreview({
      direction,
      studentIds: rows.map((row) => row.studentId),
      overrides,
      rows,
      skipped,
    });
    setResult(null);
    setStep('preview');
  };

  const apply = async () => {
    if (!preview) return;
    setBusy(true);
    setError(null);
    try {
      const response = await apiPost<ApplyResult>('/settings/promotion/apply', {
        direction: preview.direction,
        studentIds: preview.studentIds,
        overrides: preview.overrides,
      });
      setResult(response.data);
      setSelectedStudentIds(new Set());
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['promotion-students'] }),
        qc.invalidateQueries({ queryKey: ['promotion-overview'] }),
        qc.invalidateQueries({ queryKey: ['admin-overview'] }),
      ]);
      onApplied();
    } catch (err: any) {
      setError(err?.message ?? 'Could not apply the promotion.');
    } finally {
      setBusy(false);
    }
  };

  const loadedClassRows = overview.classes.filter((cls) => selectedClassIds.has(cls.id));
  const selectedStudentCount = selectedStudentIds.size;
  const allVisibleSelected = filteredStudents.length > 0 && filteredStudents.every((s) => selectedStudentIds.has(s.id));

  return (
    <Modal open={open} onClose={onClose} title="Promote or demote students" size="xl">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 rounded border border-line bg-cream px-3 py-2 text-xs text-muted">
          <Pill tone={overview.isThirdTerm ? 'emerald' : 'sky'}>{overview.session} · {overview.term}</Pill>
          <span>Promotions move students to the next class; final-year students are marked graduated. Demotions move them down one class.</span>
        </div>

        {error && (
          <p role="alert" className="border-l-2 border-rose-400 bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</p>
        )}

        {step === 'classes' && (
          <>
            <label className="relative block">
              <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={classSearch}
                onChange={(event) => setClassSearch(event.target.value)}
                placeholder="Search classes…"
                aria-label="Search classes"
                className="min-h-11 w-full rounded border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500"
              />
            </label>
            {filteredClasses.length === 0 ? (
              <EmptyState message="No classes match your search." />
            ) : (
              <ul className="max-h-[46vh] divide-y divide-line overflow-y-auto rounded border border-line">
                {filteredClasses.map((cls) => {
                  const checked = selectedClassIds.has(cls.id);
                  return (
                    <li key={cls.id}>
                      <button
                        type="button"
                        onClick={() => toggleClass(cls.id)}
                        aria-pressed={checked}
                        className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${checked ? 'bg-brand-50' : 'hover:bg-cream'}`}
                      >
                        <span className={checked ? 'text-brand-700' : 'text-muted'}>
                          {checked ? <CheckSquare size={18} aria-hidden="true" /> : <Square size={18} aria-hidden="true" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-ink">{cls.name}</span>
                          <span className="text-xs text-muted">
                            {cls.studentCount} active student{cls.studentCount === 1 ? '' : 's'}
                            {cls.nextAction === 'graduate'
                              ? ' · final class (promote = graduate)'
                              : cls.nextClassName
                                ? ` · promote → ${cls.nextClassName}`
                                : ''}
                            {cls.prevClassName ? ` · demote → ${cls.prevClassName}` : ''}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted"><strong className="text-ink">{selectedClassIds.size}</strong> class(es) selected</p>
              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={selectedClassIds.size === 0}
                  onClick={() => { setStep('students'); setError(null); setSelectedStudentIds(new Set()); }}
                  className="min-h-11 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  Open selected classes
                </button>
              </div>
            </div>
          </>
        )}

        {step === 'students' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => { setStep('classes'); setError(null); }}
                className="inline-flex min-h-10 items-center rounded border border-line px-3 text-xs font-bold text-muted hover:border-brand-500 hover:text-brand-700"
              >
                <ChevronLeft size={14} className="mr-1" /> Classes
              </button>
              <div className="flex flex-1 flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={busy || !students.length}
                  onClick={() => buildPreview('promote', 'all')}
                  className="inline-flex min-h-10 items-center rounded bg-brand-500 px-3 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  <ArrowUp size={13} className="mr-1" /> Promote all
                </button>
                <button
                  type="button"
                  disabled={busy || !students.length}
                  onClick={() => buildPreview('demote', 'all')}
                  className="inline-flex min-h-10 items-center rounded border border-line px-3 text-xs font-bold text-muted hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
                >
                  <ArrowDown size={13} className="mr-1" /> Demote all
                </button>
              </div>
            </div>

            <div className="space-y-2 rounded border border-line bg-cream p-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-brand-700">Class mappings</p>
              <div className="grid gap-2 md:grid-cols-2">
                {loadedClassRows.map((cls) => (
                  <div key={cls.id} className="rounded border border-line bg-white px-3 py-2 text-xs">
                    <p className="font-bold text-ink">{cls.name}</p>
                    <p className="mt-1 text-muted">
                      Promote →{' '}
                      {cls.nextAction === 'graduate' ? (
                        <span className="font-bold text-emerald-700">Graduated</span>
                      ) : cls.nextClassId ? (
                        <span className="font-semibold text-brand-700">{cls.nextClassName}</span>
                      ) : (
                        <select
                          value={targetOverrides[cls.id] ?? ''}
                          onChange={(event) => setTargetOverrides((prev) => ({ ...prev, [cls.id]: event.target.value }))}
                          aria-label={`Target class when promoting ${cls.name}`}
                          className="ml-1 min-h-8 rounded border border-line bg-white px-2 text-xs"
                        >
                          <option value="">Choose target class…</option>
                          {overview.classes.filter((option) => option.id !== cls.id).map((option) => (
                            <option key={option.id} value={option.id}>{option.name}</option>
                          ))}
                        </select>
                      )}
                    </p>
                    <p className="mt-0.5 text-muted">
                      Demote → {cls.prevClassName ? <span className="font-semibold">{cls.prevClassName}</span> : <span>No lower class</span>}
                    </p>
                    {!cls.nextClassId && cls.nextAction !== 'graduate' && targetOverrides[cls.id] && (
                      <p className="mt-1 text-[11px] font-semibold text-brand-700">
                        This target also applies when demoting {cls.name}.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="relative min-w-0 flex-1">
                <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={studentSearch}
                  onChange={(event) => setStudentSearch(event.target.value)}
                  placeholder="Search students…"
                  aria-label="Search students"
                  className="min-h-11 w-full rounded border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500"
                />
              </label>
              <button
                type="button"
                onClick={toggleAllVisible}
                disabled={filteredStudents.length === 0}
                className="min-h-11 rounded border border-line px-3 text-xs font-bold text-muted hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
              >
                {allVisibleSelected ? 'Clear all' : 'Select all'}
              </button>
            </div>

            {studentsQuery.isPending ? (
              <LoadingSkeleton rows={4} />
            ) : studentsQuery.isError ? (
              <ErrorState message="Could not load students for these classes" onRetry={() => studentsQuery.refetch()} />
            ) : filteredStudents.length === 0 ? (
              <EmptyState message={studentSearch ? 'No students match your search.' : 'These classes have no active students.'} />
            ) : (
              <div className="max-h-[36vh] overflow-auto rounded border border-line">
                <table className="w-full min-w-[620px] text-left text-xs">
                  <thead className="sticky top-0 bg-brand-50 text-[11px] uppercase tracking-wide text-brand-700">
                    <tr>
                      <th className="w-10 px-3 py-2"><span className="sr-only">Select</span></th>
                      <th className="px-3 py-2">Student</th>
                      <th className="px-3 py-2">Admission No.</th>
                      <th className="px-3 py-2">Current class</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredStudents.map((student) => {
                      const checked = selectedStudentIds.has(student.id);
                      return (
                        <tr key={student.id} className={checked ? 'bg-brand-50/60' : 'hover:bg-cream/60'}>
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() => toggleStudent(student.id)}
                              aria-label={`${checked ? 'Deselect' : 'Select'} ${student.name}`}
                              aria-pressed={checked}
                              className={checked ? 'text-brand-700' : 'text-muted'}
                            >
                              {checked ? <CheckSquare size={16} aria-hidden="true" /> : <Square size={16} aria-hidden="true" />}
                            </button>
                          </td>
                          <td className="px-3 py-2 font-semibold text-ink">{student.name}</td>
                          <td className="px-3 py-2 font-mono text-[11px] text-muted">{student.admissionNumber || '—'}</td>
                          <td className="px-3 py-2 text-muted">{student.className}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted"><strong className="text-ink">{selectedStudentCount}</strong> student(s) selected</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy || selectedStudentCount === 0}
                  onClick={() => buildPreview('demote', 'selected')}
                  className="inline-flex min-h-10 items-center rounded border border-line px-3 text-xs font-bold text-muted hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
                >
                  <ArrowDown size={13} className="mr-1" /> Demote selected
                </button>
                <button
                  type="button"
                  disabled={busy || selectedStudentCount === 0}
                  onClick={() => buildPreview('promote', 'selected')}
                  className="inline-flex min-h-10 items-center rounded bg-brand-500 px-3 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  <ArrowUp size={13} className="mr-1" /> Promote selected
                </button>
              </div>
            </div>
          </>
        )}

        {step === 'preview' && preview && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={preview.direction === 'promote' ? 'emerald' : 'amber'}>
                {preview.direction === 'promote' ? 'PROMOTION PREVIEW' : 'DEMOTION PREVIEW'}
              </Pill>
              <span className="text-xs text-muted">
                {preview.rows.length} change(s){preview.skipped.length ? ` · ${preview.skipped.length} skipped` : ''}
              </span>
            </div>

            {result ? (
              <div className="space-y-2 rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <p className="font-bold">
                  Done — {result.updated} student(s) updated{result.graduated ? `, ${result.graduated} graduated` : ''}.
                </p>
                {result.skipped.length > 0 && (
                  <p className="text-xs">Skipped {result.skipped.length} student(s).</p>
                )}
                <button type="button" onClick={onClose} className="min-h-10 rounded bg-brand-500 px-4 text-xs font-bold text-white hover:bg-brand-700">
                  Close
                </button>
              </div>
            ) : (
              <>
                <ul className="max-h-[42vh] divide-y divide-line overflow-y-auto rounded border border-line">
                  {preview.rows.map((row) => (
                    <li key={row.studentId} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs">
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-ink">{row.name}</span>
                        <span className="font-mono text-[11px] text-muted">{row.admissionNumber || '—'}</span>
                      </span>
                      <span className="flex items-center gap-1.5 text-muted">
                        <span>{row.from}</span>
                        <span>→</span>
                        <span className={`inline-flex items-center gap-1 font-bold ${row.graduate ? 'text-emerald-700' : 'text-brand-700'}`}>
                          {row.graduate && <GraduationCap size={13} aria-hidden="true" />} {row.to}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                {preview.skipped.length > 0 && (
                  <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <p className="font-bold">Skipped:</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {preview.skipped.slice(0, 12).map((row, index) => (
                        <li key={`${row.name}-${index}`}>{row.name} — {row.reason}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => { setPreview(null); setStep('students'); setError(null); }}
                    disabled={busy}
                    className="min-h-11 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => void apply()}
                    disabled={busy}
                    className="inline-flex min-h-11 items-center rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {busy ? <Loader2 size={14} className="mr-2 animate-spin" aria-hidden="true" /> : null}
                    {busy ? 'Applying…' : preview.direction === 'promote' ? 'Confirm promotion' : 'Confirm demotion'}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};
