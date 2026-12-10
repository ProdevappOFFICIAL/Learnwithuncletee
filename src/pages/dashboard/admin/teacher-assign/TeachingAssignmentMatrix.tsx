import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Check, GraduationCap, Loader2, Search, Users } from 'lucide-react';
import { Modal } from '@/components/dashboard/DashboardUI';
import { apiGet, apiPost } from '@/lib/api';
import type { ClassItem, ExamItem, StaffRow, SubjectItem } from '@/data/dashboard';

export interface InitialAssignTeacher {
  id: string;
  name: string;
}

interface ClassSubjectLink {
  classId: string;
}

interface SubjectWithClasses extends SubjectItem {
  classes?: Array<{ id: string; name: string }>;
  classSubjects?: ClassSubjectLink[];
}

interface ClassWithMeta extends ClassItem {
  _count?: { students?: number; subjects?: number };
}

interface PaperOffering {
  id: string;
  classId: string;
  subjects?: Array<{ subjectId: string }>;
}

interface PaperWithOfferings extends ExamItem {
  offerings?: PaperOffering[];
  classIds?: string[];
  exam_type?: string | null;
}

const subjectIdsForClass = (subject: SubjectWithClasses, classId: string) => {
  if (subject.classSubjects?.some((link) => link.classId === classId)) return true;
  return Boolean(subject.classes?.some((cls) => cls.id === classId));
};

/**
 * One bulk teacher-assignment matrix. It replaces the old class → exam → one
 * subject wizard so a teacher can be assigned across many classes at once.
 */
export const TeachingAssignmentMatrix = ({
  open,
  onClose,
  initialTeacher,
  onAssigned,
}: {
  open: boolean;
  onClose: () => void;
  initialTeacher?: InitialAssignTeacher | null;
  onAssigned?: (message: string) => void;
}) => {
  const [teacherId, setTeacherId] = useState('');
  const [examId, setExamId] = useState('');
  const [classIds, setClassIds] = useState<Set<string>>(new Set());
  const [subjectsByClass, setSubjectsByClass] = useState<Record<string, string[]>>({});
  const [canManageQuestions, setCanManageQuestions] = useState(true);
  const [canEnterScores, setCanEnterScores] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const teachers = useQuery({
    queryKey: ['assign-teachers'],
    queryFn: async () => (await apiGet<StaffRow[]>('/staff', { limit: 200 })).data ?? [],
    enabled: open,
    staleTime: 60_000,
  });
  const classes = useQuery({
    queryKey: ['assign-classes'],
    queryFn: async () => (await apiGet<ClassWithMeta[]>('/classes', { limit: 200 })).data ?? [],
    enabled: open,
    staleTime: 60_000,
  });
  const papers = useQuery({
    queryKey: ['assign-papers'],
    queryFn: async () => (await apiGet<PaperWithOfferings[]>('/exams', { limit: 300 })).data ?? [],
    enabled: open,
    staleTime: 60_000,
  });
  const subjects = useQuery({
    queryKey: ['assign-subjects-all'],
    queryFn: async () => (await apiGet<SubjectWithClasses[]>('/subjects', { limit: 300 })).data ?? [],
    enabled: open,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!open) return;
    setTeacherId(initialTeacher?.id ?? '');
    setExamId('');
    setClassIds(new Set());
    setSubjectsByClass({});
    setCanManageQuestions(true);
    setCanEnterScores(false);
    setError(null);
    setSuccess(null);
  }, [open, initialTeacher?.id]);

  const teacherOptions = useMemo(
    () => (teachers.data ?? []).filter((row) => row.role === 'TEACHER'),
    [teachers.data],
  );
  const selectedTeacher = teacherOptions.find((row) => row.id === teacherId);
  const selectedPaper = (papers.data ?? []).find((row) => row.id === examId) ?? null;

  const classOptions = useMemo(() => {
    const all = classes.data ?? [];
    if (!examId || !selectedPaper) return all;
    const linked = new Set(
      (selectedPaper.offerings ?? []).map((row) => row.classId).concat(selectedPaper.classIds ?? []),
    );
    if (!linked.size) return all;
    return all.filter((cls) => linked.has(cls.id));
  }, [classes.data, examId, selectedPaper]);

  const subjectsForClass = (classId: string) => {
    const classSubjects = (subjects.data ?? []).filter((subject) =>
      subjectIdsForClass(subject, classId),
    );
    if (!selectedPaper) return classSubjects;
    const offering = (selectedPaper.offerings ?? []).find((row) => row.classId === classId);
    const offered = new Set((offering?.subjects ?? []).map((row) => row.subjectId));
    return offered.size
      ? classSubjects.filter((subject) => offered.has(subject.id))
      : classSubjects;
  };

  const toggleClass = (classId: string) => {
    const next = new Set(classIds);
    if (next.has(classId)) {
      next.delete(classId);
      setClassIds(next);
      const copy = { ...subjectsByClass };
      delete copy[classId];
      setSubjectsByClass(copy);
      return;
    }
    next.add(classId);
    setClassIds(next);
    setSubjectsByClass((current) => ({
      ...current,
      [classId]: current[classId] ?? subjectsForClass(classId).map((subject) => subject.id),
    }));
  };

  const toggleSubject = (classId: string, subjectId: string) => {
    setSubjectsByClass((previous) => {
      const current = previous[classId] ?? [];
      return {
        ...previous,
        [classId]: current.includes(subjectId)
          ? current.filter((id) => id !== subjectId)
          : [...current, subjectId],
      };
    });
  };

  const toggleAllSubjects = (classId: string, checked: boolean) => {
    setSubjectsByClass((previous) => ({
      ...previous,
      [classId]: checked ? subjectsForClass(classId).map((subject) => subject.id) : [],
    }));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!teacherId) {
      setError('Choose a teacher first.');
      return;
    }
    if (classIds.size === 0) {
      setError('Select at least one class.');
      return;
    }
    if (!canManageQuestions && !canEnterScores) {
      setError('Choose at least one right: manage questions or enter scores.');
      return;
    }
    if (canEnterScores && !examId) {
      setError('Choose a paper before granting EXAM score-entry rights.');
      return;
    }
    const payload = {
      teacherId,
      examId: examId || undefined,
      component: canEnterScores ? 'EXAM' : undefined,
      classIds: [...classIds],
      subjectIdsByClass: Object.fromEntries(
        [...classIds].map((classId) => [classId, subjectsByClass[classId] ?? []]),
      ),
      canManageQuestions,
      canEnterScores,
    };
    setBusy(true);
    setError(null);
    try {
      await apiPost('/teaching-assignments/bulk', payload);
      const message = `Assignments saved for ${selectedTeacher?.user_name ?? 'the teacher'} across ${classIds.size} class(es).`;
      setSuccess(message);
      onAssigned?.(message);
    } catch (err: any) {
      setError(err?.message ?? 'Could not save assignments.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title="Assign teacher" size="xl">
      {success ? (
        <div className="space-y-4">
          <div className="border-l-2 border-lime-accent bg-brand-50 px-4 py-4 text-sm text-brand-800">
            <p className="flex items-center gap-2 font-extrabold">
              <Check size={16} aria-hidden="true" /> Assignments saved
            </p>
            <p className="mt-1">{success}</p>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setSuccess(null)} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
              Assign more
            </button>
            <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700">
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={save} className="space-y-5">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-sm font-semibold">
              Teacher
              <select
                value={teacherId}
                onChange={(event) => setTeacherId(event.target.value)}
                className="mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-semibold"
              >
                <option value="">Choose a teacher…</option>
                {teacherOptions.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.user_name} · {teacher.user_email}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Paper
              <select
                value={examId}
                onChange={(event) => {
                  setExamId(event.target.value);
                  setClassIds(new Set());
                  setSubjectsByClass({});
                }}
                className="mt-2 min-h-11 w-full rounded border border-line bg-white px-3 text-sm font-semibold"
              >
                <option value="">All papers / general teaching</option>
                {(papers.data ?? []).map((paper) => (
                  <option key={paper.id} value={paper.id}>
                    {paper.exam_name}{paper.exam_type ? ` · ${paper.exam_type}` : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-4 rounded border border-line bg-cream px-4 py-3 text-sm">
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={canManageQuestions}
                onChange={(event) => setCanManageQuestions(event.target.checked)}
                className="h-4 w-4 accent-brand-700"
              />
              <BookOpen size={14} aria-hidden="true" /> Can manage questions
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={canEnterScores}
                onChange={(event) => setCanEnterScores(event.target.checked)}
                className="h-4 w-4 accent-brand-700"
              />
              <GraduationCap size={14} aria-hidden="true" /> Can enter EXAM scores
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-bold">
              <Users size={15} aria-hidden="true" /> Classes and subjects
              <span className="font-normal text-muted">({classIds.size} selected)</span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = new Set(classOptions.map((cls) => cls.id));
                  setClassIds(next);
                  setSubjectsByClass(
                    Object.fromEntries(classOptions.map((cls) => [cls.id, subjectsForClass(cls.id).map((s) => s.id)])),
                  );
                }}
                className="text-xs font-bold text-brand-700 hover:underline"
              >
                Select all
              </button>
              <button
                type="button"
                onClick={() => { setClassIds(new Set()); setSubjectsByClass({}); }}
                className="text-xs font-bold text-muted hover:text-ink"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="max-h-[48vh] space-y-2 overflow-y-auto rounded border border-line bg-white p-2">
            {classes.isPending ? (
              <p className="flex items-center gap-2 px-3 py-6 text-sm text-muted"><Loader2 size={14} className="animate-spin" /> Loading classes…</p>
            ) : classOptions.length === 0 ? (
              <p className="px-3 py-6 text-sm text-muted">No classes available for this paper.</p>
            ) : (
              classOptions.map((cls) => {
                const checked = classIds.has(cls.id);
                const classSubjects = subjectsForClass(cls.id);
                const picked = subjectsByClass[cls.id] ?? [];
                return (
                  <div key={cls.id} className={`rounded border ${checked ? 'border-brand-300 bg-brand-50/40' : 'border-line'}`}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleClass(cls.id)}
                        className="h-4 w-4 accent-brand-700"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-extrabold">{cls.name}</span>
                        <span className="text-xs text-muted">
                          {classSubjects.length} subject(s) offered
                          {typeof cls._count?.students === 'number' ? ` · ${cls._count.students} pupil(s)` : ''}
                        </span>
                      </span>
                    </label>
                    {checked && (
                      <div className="border-t border-line px-3 py-2.5">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-muted">
                            Subjects · {picked.length}/{classSubjects.length}
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleAllSubjects(cls.id, picked.length !== classSubjects.length)}
                            className="text-[11px] font-bold text-brand-700 hover:underline"
                          >
                            {picked.length === classSubjects.length ? 'Unselect all' : 'Select all'}
                          </button>
                        </div>
                        {classSubjects.length === 0 ? (
                          <p className="text-xs text-muted">No subjects linked to this class yet.</p>
                        ) : (
                          <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                            {classSubjects.map((subject) => (
                              <label key={subject.id} className={`flex cursor-pointer items-center gap-2 rounded border px-2.5 py-1.5 text-xs font-semibold ${picked.includes(subject.id) ? 'border-brand-400 bg-white text-brand-800' : 'border-line text-muted hover:border-brand-300'}`}>
                                <input
                                  type="checkbox"
                                  checked={picked.includes(subject.id)}
                                  onChange={() => toggleSubject(cls.id, subject.id)}
                                  className="h-3.5 w-3.5 accent-brand-700"
                                />
                                <span className="min-w-0 flex-1 truncate">{subject.name}</span>
                                {subject.code && <span className="text-[10px] text-muted">{subject.code}</span>}
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <p className="flex items-center gap-2 text-xs text-muted">
            <Search size={13} aria-hidden="true" />
            Selecting a class preloads all subjects offered by that class. Untick any subjects the teacher should not access.
          </p>

          {error && <p role="alert" className="border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}

          <div className="flex gap-3 border-t border-line pt-4">
            <button type="button" onClick={onClose} disabled={busy} className="min-h-11 flex-1 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50">
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
              {busy ? 'Saving…' : 'Save assignments'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
