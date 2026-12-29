import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  FileQuestion,
  GraduationCap,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { apiPost } from '@/lib/api';
import ReportCard, { type ReportSubject } from '@/components/ui/ReportCard';

export interface TagPreviewAnchor {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export type TagPreviewTarget =
  | { kind: 'saved'; tagId: string }
  | {
      kind: 'draft';
      action: string;
      targetUserId: string;
      studentId?: string | null;
      subjectId?: string | null;
      classId?: string | null;
      examId?: string | null;
      questionNo?: number | null;
    };

export const ACTION_LABELS: Record<string, string> = {
  RESULT_NOTIFICATION: 'Result notification',
  ASSIGN_COURSES: 'Assign courses',
  CLASS_TEACHER_REMARKS: 'Class teacher remark',
  PRINCIPAL_COMMENTS: 'Principal comment',
};

const actionLabel = (action?: string | null) => ACTION_LABELS[String(action ?? '')] ?? 'Action tag';

const targetKey = (target: TagPreviewTarget | null) => {
  if (!target) return 'none';
  if (target.kind === 'saved') return `saved:${target.tagId}`;
  return `draft:${target.action}:${target.targetUserId}:${target.studentId ?? ''}:${target.subjectId ?? ''}:${target.classId ?? ''}:${target.examId ?? ''}:${target.questionNo ?? ''}`;
};

const requestBody = (target: TagPreviewTarget, conversationId: string) => {
  if (target.kind === 'saved') return { conversationId, tagId: target.tagId };
  return {
    conversationId,
    action: target.action,
    targetUserId: target.targetUserId,
    studentId: target.studentId ?? undefined,
    subjectId: target.subjectId ?? undefined,
    classId: target.classId ?? undefined,
    examId: target.examId ?? undefined,
    questionNo: target.questionNo ?? undefined,
  };
};

const fmtScore = (value: number | null | undefined) =>
  value === null || value === undefined || Number.isNaN(Number(value))
    ? '—'
    : Number(value).toLocaleString(undefined, { maximumFractionDigits: 1 });

interface LookupStudent {
  id: string;
  name: string;
  img?: string | null;
  className?: string;
  admissionNumber?: string;
}

interface LookupReportCard {
  variant?: string;
  status?: string;
  session?: string;
  term?: string;
  present?: number | null;
  absent?: number | null;
  totalSchoolDays?: number | null;
  classTeacherRemark?: string;
  principalComment?: string;
  newsLetter?: string;
  nextTermBegins?: string;
  affective?: { puntuality?: string; respect?: string };
  psychomotor?: { handwriting?: string; recreation?: string };
  subjects?: Array<{
    lines?: string[] | string;
    cbt1?: number | null;
    cbt2?: number | null;
    exam?: number | null;
    lastCum?: number | null;
    overall?: number | null;
  }>;
}

interface LookupQuestion {
  id: string;
  type: string;
  question: string;
  questionHtml?: string;
  img?: string | null;
  questionFile?: string | null;
  correctAnswer: string;
  incorrectAnswers: string[];
  explanation?: string | null;
  author?: string | null;
  subjectName?: string | null;
  examName?: string | null;
  className?: string | null;
  session?: string | null;
  term?: string | null;
}

interface LookupResponse {
  kind: 'report-card' | 'question' | 'restricted';
  action: string;
  target?: { id: string; name: string; img?: string | null };
  reason?: string;
  message?: string;
  focus?: 'class-teacher-remarks' | 'principal-comments' | 'result-notification';
  session?: string;
  term?: string;
  grading?: { a: number; b: number; c: number; d: number; f: number };
  student?: LookupStudent | null;
  reportCard?: LookupReportCard | null;
  questionNo?: number | null;
  total?: number;
  subject?: { id: string; name: string } | null;
  examName?: string;
  className?: string;
  question?: LookupQuestion | null;
}

const toReportSubjects = (rows: LookupReportCard['subjects']): ReportSubject[] =>
  (rows ?? []).map((row) => ({
    lines: Array.isArray(row.lines)
      ? row.lines.map(String)
      : String(row.lines ?? '')
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean),
    cbt1: row.cbt1 ?? undefined,
    cbt2: row.cbt2 ?? undefined,
    exam: row.exam ?? undefined,
    lastCum: row.lastCum ?? undefined,
    overall: row.overall ?? undefined,
  }));

const StudentHeader = ({ student }: { student?: LookupStudent | null }) => {
  if (!student) return null;
  return (
    <div className="flex items-center gap-2.5">
      {student.img ? (
        <img
          src={student.img}
          alt=""
          className="h-10 w-10 shrink-0 rounded-full border border-line object-cover"
        />
      ) : (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-900 text-[11px] font-extrabold text-lime-accent">
          {student.name
            .split(' ')
            .map((part) => part[0])
            .filter(Boolean)
            .slice(0, 2)
            .join('')
            .toUpperCase() || '?'}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-extrabold text-ink">{student.name}</p>
        <p className="truncate text-[11px] text-muted">
          {[student.className, student.admissionNumber ? `Adm. ${student.admissionNumber}` : '']
            .filter(Boolean)
            .join(' · ') || 'Student'}
        </p>
      </div>
    </div>
  );
};

const RemarkPreview = ({
  label,
  text,
  hint,
}: {
  label: string;
  text?: string;
  hint: string;
}) => (
  <div className="rounded-xl border border-line bg-cream/60 p-3">
    <p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-brand-700">{label}</p>
    {text && text.trim() ? (
      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">{text}</p>
    ) : (
      <p className="mt-1.5 text-xs italic leading-relaxed text-muted">{hint}</p>
    )}
  </div>
);

const ScoresPreview = ({ reportCard }: { reportCard: LookupReportCard }) => {
  const rows = reportCard.subjects ?? [];
  const overalls = rows
    .map((row) => row.overall)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
  const average = overalls.length
    ? Math.round((overalls.reduce((sum, value) => sum + value, 0) / overalls.length) * 100) / 100
    : null;
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <table className="w-full border-collapse text-left text-[11px]">
        <thead>
          <tr className="bg-cream text-[9px] font-extrabold uppercase tracking-wide text-muted">
            <th className="px-2.5 py-2">Subject</th>
            <th className="px-1.5 py-2 text-right">CBT1</th>
            <th className="px-1.5 py-2 text-right">CBT2</th>
            <th className="px-1.5 py-2 text-right">Exam</th>
            <th className="px-2.5 py-2 text-right">Overall</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-2.5 py-3 text-center text-xs italic text-muted">
                No subject scores have been entered on this report card yet.
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={index} className="bg-white">
                <td className="max-w-[150px] px-2.5 py-1.5 font-semibold text-ink">
                  <span className="line-clamp-2">
                    {(Array.isArray(row.lines) ? row.lines.join(' ') : String(row.lines ?? '')) ||
                      `Subject ${index + 1}`}
                  </span>
                </td>
                <td className="px-1.5 py-1.5 text-right tabular-nums text-ink">{fmtScore(row.cbt1)}</td>
                <td className="px-1.5 py-1.5 text-right tabular-nums text-ink">{fmtScore(row.cbt2)}</td>
                <td className="px-1.5 py-1.5 text-right tabular-nums text-ink">{fmtScore(row.exam)}</td>
                <td className="px-2.5 py-1.5 text-right font-extrabold tabular-nums text-brand-800">
                  {fmtScore(row.overall)}
                </td>
              </tr>
            ))
          )}
        </tbody>
        {average !== null && (
          <tfoot>
            <tr className="border-t border-line bg-cream/60">
              <td colSpan={4} className="px-2.5 py-2 text-[10px] font-bold uppercase tracking-wide text-muted">
                Average overall
              </td>
              <td className="px-2.5 py-2 text-right text-xs font-extrabold tabular-nums text-brand-800">
                {fmtScore(average)}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
};

const ReportCardPreview = ({ data }: { data: LookupResponse }) => {
  const [fullSheet, setFullSheet] = useState(false);
  const card = data.reportCard ?? null;
  const session = data.session || card?.session || '';
  const term = data.term || card?.term || '';
  const status = String(card?.status ?? '').toLowerCase();

  if (!card) {
    return (
      <div className="space-y-3">
        <StudentHeader student={data.student} />
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line bg-cream/50 px-4 py-6 text-center">
          <GraduationCap size={22} className="text-muted" aria-hidden="true" />
          <p className="text-xs font-bold text-ink">No report card generated yet</p>
          <p className="max-w-[280px] text-[11px] leading-relaxed text-muted">
            {data.message ||
              `There is no report card on file for ${data.student?.name ?? 'this student'} for ${session || 'the current session'}${term ? ` · ${term}` : ''}.`}
          </p>
        </div>
      </div>
    );
  }

  const subjects = toReportSubjects(card.subjects);
  const focus = data.focus ?? 'result-notification';

  return (
    <div className="space-y-3">
      <StudentHeader student={data.student} />
      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        <span className="rounded-full border border-line bg-cream px-2 py-0.5 font-bold text-brand-800">
          {[session, term].filter(Boolean).join(' · ') || 'Current period'}
        </span>
        {status && (
          <span
            className={`rounded-full border px-2 py-0.5 font-extrabold uppercase ${
              status === 'final'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {status}
          </span>
        )}
      </div>

      {focus === 'class-teacher-remarks' && (
        <RemarkPreview
          label="Class Teacher's Remark"
          text={card.classTeacherRemark}
          hint="Not filled yet — waiting for the class teacher to write this remark on the report card."
        />
      )}
      {focus === 'principal-comments' && (
        <RemarkPreview
          label="Principal's Comment"
          text={card.principalComment}
          hint="Not filled yet — waiting for the principal to add a comment on the report card."
        />
      )}
      {focus === 'result-notification' && <ScoresPreview reportCard={card} />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setFullSheet((value) => !value)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[11px] font-extrabold text-brand-800 hover:border-brand-400"
          aria-expanded={fullSheet}
        >
          <ChevronDown
            size={13}
            aria-hidden="true"
            className={`transition-transform ${fullSheet ? 'rotate-180' : ''}`}
          />
          {fullSheet ? 'Hide full sheet' : 'View full report card sheet'}
        </button>
        <span className="text-[10px] text-muted">Read-only preview</span>
      </div>

      {fullSheet && (
        <div className="max-h-[46vh] overflow-auto rounded-xl border border-line bg-white p-2">
          <div style={{ zoom: 0.46 } as React.CSSProperties} className="mx-auto w-[794px]">
            <ReportCard
              variant={(card.variant as any) || 'junior'}
              term={card.term || term}
              session={card.session || session}
              studentName={data.student?.name ?? ''}
              admissionNumber={data.student?.admissionNumber ?? ''}
              className={data.student?.className ?? ''}
              photoUrl={data.student?.img ?? undefined}
              subjects={subjects}
              present={card.present ?? undefined}
              absent={card.absent ?? undefined}
              totalSchoolDays={card.totalSchoolDays ?? undefined}
              affective={{
                puntuality: card.affective?.puntuality ?? '',
                respect: card.affective?.respect ?? '',
              }}
              psychomotor={{
                handwriting: card.psychomotor?.handwriting ?? '',
                recreation: card.psychomotor?.recreation ?? '',
              }}
              classTeacherRemark={card.classTeacherRemark ?? ''}
              principalComment={card.principalComment ?? ''}
              newsLetter={card.newsLetter ?? ''}
              nextTermBegins={card.nextTermBegins ?? ''}
              {...(data.grading ? { grading: data.grading } : {})}
            />
          </div>
        </div>
      )}
    </div>
  );
};

const QuestionPreview = ({ data }: { data: LookupResponse }) => {
  const q = data.question ?? null;
  const options = useMemo(() => {
    if (!q) return [];
    const list = [
      { text: q.correctAnswer, correct: true },
      ...(q.incorrectAnswers ?? []).map((text) => ({ text, correct: false })),
    ];
    return list;
  }, [q]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        {data.subject?.name && (
          <span className="rounded-full bg-brand-900 px-2 py-0.5 font-bold text-lime-accent">
            {data.subject.name}
          </span>
        )}
        {data.questionNo ? (
          <span className="rounded-full border border-line bg-cream px-2 py-0.5 font-bold text-brand-800">
            Question {data.questionNo}
            {data.total ? ` of ${data.total}` : ''}
          </span>
        ) : null}
        {data.examName && (
          <span className="rounded-full border border-line bg-white px-2 py-0.5 font-semibold text-muted">
            {data.examName}
          </span>
        )}
        {data.className && (
          <span className="rounded-full border border-line bg-white px-2 py-0.5 font-semibold text-muted">
            {data.className}
          </span>
        )}
        {[data.session, data.term].filter(Boolean).length > 0 && (
          <span className="rounded-full border border-line bg-white px-2 py-0.5 font-semibold text-muted">
            {[data.session, data.term].filter(Boolean).join(' · ')}
          </span>
        )}
      </div>

      {!q ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line bg-cream/50 px-4 py-6 text-center">
          <FileQuestion size={22} className="text-muted" aria-hidden="true" />
          <p className="text-xs font-bold text-ink">Question not found</p>
          <p className="max-w-[280px] text-[11px] leading-relaxed text-muted">
            {data.message ||
              `Question ${data.questionNo ?? ''} could not be found for this subject and period.`}
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-line bg-cream/40 p-3">
            {q.questionHtml ? (
              <div
                className="chat-question-html text-sm leading-relaxed text-ink [&_img]:my-2 [&_img]:max-w-full [&_img]:rounded-lg [&_li]:ml-4 [&_li]:list-disc [&_ol]:my-1 [&_ol]:pl-4 [&_p]:my-1.5 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-line [&_td]:px-1.5 [&_td]:py-1 [&_th]:border [&_th]:border-line [&_th]:px-1.5 [&_th]:py-1 [&_ul]:my-1 [&_ul]:pl-4"
                dangerouslySetInnerHTML={{ __html: q.questionHtml }}
              />
            ) : (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{q.question}</p>
            )}
            {q.img && (
              <img
                src={q.img}
                alt=""
                className="mt-2 max-h-56 w-auto max-w-full rounded-lg border border-line object-contain"
              />
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-brand-700">
              {q.type === 'MULTIPLE_CHOICE' ? 'Options' : 'Answer'}
            </p>
            {q.type === 'MULTIPLE_CHOICE'
              ? options.map((option, index) => (
                  <div
                    key={index}
                    className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                      option.correct
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : 'border-line bg-white text-ink'
                    }`}
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current/20 bg-white/60 text-[10px] font-extrabold">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="min-w-0 flex-1 whitespace-pre-wrap leading-relaxed">{option.text}</span>
                    {option.correct && (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[9px] font-extrabold uppercase tracking-wide text-emerald-700">
                        <CheckCircle2 size={12} aria-hidden="true" /> Correct
                      </span>
                    )}
                  </div>
                ))
              : (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
                  {q.correctAnswer}
                </div>
              )}
          </div>

          {q.explanation && (
            <div className="rounded-xl border border-line bg-cream/50 p-3">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-brand-700">
                Explanation
              </p>
              <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-muted">
                {q.explanation}
              </p>
            </div>
          )}
          <p className="text-[10px] text-muted">
            Staff preview only · {data.target?.name ? `Assigned to ${data.target.name}` : 'Question bank'}
          </p>
        </>
      )}
    </div>
  );
};

const PreviewSkeleton = () => (
  <div className="space-y-3" aria-label="Loading preview">
    <div className="flex items-center gap-2.5">
      <div className="lw-shimmer h-10 w-10 rounded-full" />
      <div className="flex-1 space-y-2">
        <div className="lw-shimmer h-3.5 w-2/5 rounded-full" />
        <div className="lw-shimmer h-3 w-3/5 rounded-full" />
      </div>
    </div>
    <div className="lw-shimmer h-9 w-2/3 rounded-xl" />
    <div className="lw-shimmer h-24 w-full rounded-xl" />
    <div className="lw-shimmer h-16 w-full rounded-xl" />
  </div>
);

/**
 * Floating preview popover (bottom sheet on phones) for complex action tags.
 * Fetches the real report-card section / question behind the tag.
 */
export const TagPreviewOverlay = ({
  target,
  anchor,
  conversationId,
  onClose,
}: {
  target: TagPreviewTarget | null;
  anchor?: TagPreviewAnchor | null;
  conversationId: string;
  onClose: () => void;
}) => {
  const open = Boolean(target && conversationId);
  const [viewport, setViewport] = useState<{ width: number; height: number }>(() => ({
    width: typeof window === 'undefined' ? 1280 : window.innerWidth,
    height: typeof window === 'undefined' ? 800 : window.innerHeight,
  }));
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    onResize();
    window.addEventListener('resize', onResize);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => closeRef.current?.focus(), 60);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  const query = useQuery<LookupResponse>({
    queryKey: ['chat-tag-lookup', conversationId, targetKey(target)],
    queryFn: async () => (await apiPost<LookupResponse>('/chat/tags/lookup', requestBody(target!, conversationId))).data,
    enabled: open,
    staleTime: 30_000,
    retry: false,
  });

  if (typeof document === 'undefined') return null;
  const data = query.data;
  const isMobile = viewport.width < 640;
  const title = data
    ? data.kind === 'restricted'
      ? 'Preview restricted'
      : data.kind === 'question'
        ? 'Question preview'
        : data.focus === 'class-teacher-remarks'
          ? 'Class teacher remark preview'
          : data.focus === 'principal-comments'
            ? 'Principal comment preview'
            : 'Report card preview'
    : 'Loading preview…';

  let desktopStyle: React.CSSProperties = {};
  if (!isMobile) {
    const width = Math.min(440, viewport.width - 24);
    const heightGuess = Math.min(540, viewport.height - 24);
    const anchorBottom = anchor?.bottom ?? viewport.height / 3;
    const anchorTop = anchor?.top ?? viewport.height / 3;
    const below = viewport.height - anchorBottom - 12 >= Math.min(320, heightGuess);
    const top = below
      ? anchorBottom + 8
      : Math.max(12, Math.min(anchorTop - heightGuess - 8, viewport.height - heightGuess - 12));
    const left = Math.max(
      12,
      Math.min((anchor?.right ?? viewport.width / 2) - width, viewport.width - width - 12),
    );
    desktopStyle = { left, top, width, maxHeight: Math.min(viewport.height - 24, 560) };
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <button
            type="button"
            aria-label="Close tag preview"
            onClick={onClose}
            className="absolute inset-0 bg-brand-900/35 sm:bg-brand-900/15"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={isMobile ? { y: 40, opacity: 0 } : { y: 8, opacity: 0, scale: 0.97 }}
            animate={isMobile ? { y: 0, opacity: 1 } : { y: 0, opacity: 1, scale: 1 }}
            exit={isMobile ? { y: 40, opacity: 0 } : { y: 6, opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            style={isMobile ? undefined : desktopStyle}
            className={
              isMobile
                ? 'fixed inset-x-0 bottom-0 z-[210] flex max-h-[84vh] flex-col overflow-hidden rounded-t-3xl border-t border-line bg-white'
                : 'fixed z-[210] flex flex-col overflow-hidden rounded-2xl border border-line bg-white'
            }
          >
            <header className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-3">
              <div className="min-w-0">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-brand-700">
                  {data ? actionLabel(data.action) : 'Action tag'}
                </p>
                <h3 className="truncate font-display text-sm font-extrabold text-ink">{title}</h3>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close preview"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:bg-cream hover:text-ink"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
              {query.isPending ? (
                <PreviewSkeleton />
              ) : query.isError ? (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-5 text-center">
                  <AlertCircle size={20} className="text-rose-600" aria-hidden="true" />
                  <p className="text-xs font-bold text-rose-800">Could not load the preview</p>
                  <p className="max-w-[280px] text-[11px] text-rose-700">
                    {(query.error as any)?.message ?? 'Please try again.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void query.refetch()}
                    className="mt-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 text-[11px] font-extrabold text-rose-800"
                  >
                    <RefreshCw size={12} aria-hidden="true" /> Retry
                  </button>
                </div>
              ) : data?.kind === 'restricted' ? (
                <div className="space-y-3">
                  <div className="flex flex-col items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-5 text-center">
                    <ShieldAlert size={22} className="text-amber-700" aria-hidden="true" />
                    <p className="text-xs font-bold text-amber-900">Preview available to staff only</p>
                    <p className="max-w-[300px] text-[11px] leading-relaxed text-amber-800">
                      {data.reason}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-cream/50 px-3 py-2.5 text-xs text-muted">
                    <span className="font-bold text-ink">{data.target?.name ?? 'Teacher'}</span> ·{' '}
                    {actionLabel(data.action)}
                    {data.reason?.toLowerCase().includes('question')
                      ? ' · Question preview'
                      : ' · Report card preview'}
                  </div>
                </div>
              ) : data?.kind === 'question' ? (
                <QuestionPreview key={targetKey(target)} data={data} />
              ) : data?.kind === 'report-card' ? (
                <ReportCardPreview key={targetKey(target)} data={data} />
              ) : (
                <p className="px-2 py-6 text-center text-xs text-muted">Nothing to preview.</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
