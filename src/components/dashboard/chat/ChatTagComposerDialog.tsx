import { useEffect, useMemo, useState } from 'react';
import { AtSign, X } from 'lucide-react';

type TagAction = 'RESULT_NOTIFICATION' | 'ASSIGN_COURSES' | 'CLASS_TEACHER_REMARKS' | 'PRINCIPAL_COMMENTS';

const ACTIONS: Array<{ id: TagAction; label: string; needsStudent: boolean }> = [
  { id: 'RESULT_NOTIFICATION', label: 'Result notification', needsStudent: true },
  { id: 'ASSIGN_COURSES', label: 'Assign courses — question', needsStudent: false },
  { id: 'CLASS_TEACHER_REMARKS', label: 'Class teacher remarks', needsStudent: true },
  { id: 'PRINCIPAL_COMMENTS', label: 'Principal comments', needsStudent: true },
];

const ACTION_SYNTAX: Record<TagAction, string> = {
  RESULT_NOTIFICATION: 'result-notification',
  ASSIGN_COURSES: 'assign-courses',
  CLASS_TEACHER_REMARKS: 'class_teacher_remarks',
  PRINCIPAL_COMMENTS: 'principal_comments',
};

function formatActionLabel(action: TagAction) {
  return ACTIONS.find((item) => item.id === action)?.label ?? action;
}

export function ChatTagComposerDialog({
  open,
  teachers: teacherOptions,
  students: studentOptions,
  onClose,
  onInsert,
}: {
  open: boolean;
  /** Teachers who are members of this conversation (only they can open a tag). */
  teachers: Array<{ id: string; name: string; role: string }>;
  /** Workspace students who can be referenced by a tag. */
  students: Array<{ id: string; name: string; role: string }>;
  onClose: () => void;
  onInsert: (tagText: string) => void;
}) {
  const [action, setAction] = useState<TagAction>('RESULT_NOTIFICATION');
  const [teacherId, setTeacherId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [courseName, setCourseName] = useState('');
  const [questionNo, setQuestionNo] = useState('1');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setAction('RESULT_NOTIFICATION');
    setTeacherId('');
    setStudentId('');
    setCourseName('');
    setQuestionNo('1');
    setError(null);
  }, [open]);

  const teachers = useMemo(
    () => teacherOptions.filter((member) => String(member.role).toUpperCase() === 'TEACHER'),
    [teacherOptions],
  );
  const students = useMemo(
    () => studentOptions.filter((member) => String(member.role).toUpperCase() === 'STUDENT'),
    [studentOptions],
  );
  if (!open) return null;

  const selectedTeacher = teachers.find((teacher) => teacher.id === teacherId);
  const selectedStudent = students.find((student) => student.id === studentId);
  const needsStudent = ACTIONS.find((item) => item.id === action)?.needsStudent ?? true;

  const buildTag = () => {
    if (!selectedTeacher) return null;
    const syntax = ACTION_SYNTAX[action];
    if (needsStudent) {
      if (!selectedStudent) return null;
      return `@${selectedTeacher.name}@${syntax}@${selectedStudent.name}`;
    }
    const course = courseName.trim();
    const qNo = Number(questionNo);
    if (!course || !Number.isInteger(qNo) || qNo < 1) return null;
    return `@${selectedTeacher.name}@assign-courses@${course}@${qNo}`;
  };
  const preview = buildTag();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedTeacher) return setError('Choose the teacher this tag is for.');
    if (needsStudent && !selectedStudent) return setError('Choose the student.');
    if (!needsStudent) {
      if (!courseName.trim()) return setError('Enter the course name.');
      const qNo = Number(questionNo);
      if (!Number.isInteger(qNo) || qNo < 1) return setError('Enter a valid question number.');
    }
    if (!preview) return setError('Complete the tag details.');
    onInsert(preview);
    onClose();
  };

  const selectClass =
    'mt-1.5 min-h-10 w-full rounded border border-line bg-white px-3 text-sm outline-none focus:border-brand-500';

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close tag dialog" onClick={onClose} className="absolute inset-0 bg-brand-900/70" />
      <form
        onSubmit={submit}
        className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-800">
              <AtSign size={16} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700">Chat action tag</p>
              <h3 className="font-display text-base font-extrabold text-ink">Tag a teacher to an action</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded border border-line text-brand-800 hover:bg-brand-50"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <p className="text-xs leading-relaxed text-muted">
            Only the tagged teacher gets an <strong>Open</strong> button. Everyone in the group can see the tag;
            opening it takes the teacher straight to the right page for that student or question.
          </p>
          <label className="block text-sm font-semibold">
            Action
            <select value={action} onChange={(event) => setAction(event.target.value as TagAction)} className={selectClass}>
              {ACTIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Teacher (who gets the Open button)
            <select value={teacherId} onChange={(event) => setTeacherId(event.target.value)} className={selectClass} required>
              <option value="">
                {teachers.length ? 'Select a teacher…' : 'No teachers in this chat yet'}
              </option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </option>
              ))}
            </select>
            {!teachers.length && (
              <span className="mt-1 block text-[11px] font-normal text-muted">
                Add a teacher to this chat first so they can receive and open the tag.
              </span>
            )}
          </label>
          {needsStudent ? (
            <label className="block text-sm font-semibold">
              Student
              <select value={studentId} onChange={(event) => setStudentId(event.target.value)} className={selectClass} required>
                <option value="">Select a student…</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <label className="block text-sm font-semibold">
                Course / subject name
                <input
                  value={courseName}
                  onChange={(event) => setCourseName(event.target.value)}
                  placeholder="e.g. Mathematics"
                  className={selectClass}
                  required
                />
              </label>
              <label className="block text-sm font-semibold">
                Question no.
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={questionNo}
                  onChange={(event) => setQuestionNo(event.target.value)}
                  className={selectClass}
                  required
                />
              </label>
            </div>
          )}
          {preview && (
            <div className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs">
              <p className="font-bold text-brand-800">Tag preview</p>
              <p className="mt-1 break-all font-mono text-[11px] text-brand-900">{preview}</p>
              <p className="mt-1 text-[11px] text-brand-800/80">{formatActionLabel(action)}</p>
            </div>
          )}
          {error && (
            <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {error}
            </p>
          )}
        </div>
        <footer className="flex justify-end gap-2 border-t border-line px-4 py-3">
          <button type="button" onClick={onClose} className="min-h-10 rounded border border-line px-4 text-sm font-bold text-muted hover:text-ink">
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-10 rounded bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700"
          >
            Insert tag
          </button>
        </footer>
      </form>
    </div>
  );
}
