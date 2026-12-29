import {
  ArrowRight,
  BookOpenCheck,
  Check,
  ClipboardList,
  Eye,
  FileBarChart2,
  FileText,
  GraduationCap,
  HelpCircle,
  MessageSquareText,
} from 'lucide-react';

export interface ActionTag {
  id: string;
  raw: string;
  action: string;
  targetUserId: string;
  targetName: string;
  targetImg?: string | null;
  targetRole?: string | null;
  studentId?: string | null;
  studentName?: string | null;
  studentImg?: string | null;
  studentClass?: string | null;
  studentAdmissionNumber?: string | null;
  subjectId?: string | null;
  subjectName?: string | null;
  classId?: string | null;
  examId?: string | null;
  questionNo?: number | null;
  href: string;
  startIndex: number;
  endIndex: number;
  openedAt?: string | null;
  openedById?: string | null;
}

const ACTION_META: Record<
  string,
  {
    label: string;
    Icon: typeof FileText;
    thumbTitle: string;
    thumbSub: string;
    tone: string;
    thumbTone: string;
  }
> = {
  RESULT_NOTIFICATION: {
    label: 'Result notification',
    Icon: FileBarChart2,
    thumbTitle: 'RESULT SHEET',
    thumbSub: 'Report card & scores',
    tone: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    thumbTone: 'from-emerald-700 to-brand-900',
  },
  CLASS_TEACHER_REMARKS: {
    label: 'Class teacher remarks',
    Icon: MessageSquareText,
    thumbTitle: 'CLASS TEACHER',
    thumbSub: 'Remarks sheet',
    tone: 'bg-sky-50 text-sky-800 border-sky-200',
    thumbTone: 'from-sky-700 to-brand-900',
  },
  PRINCIPAL_COMMENTS: {
    label: 'Principal comments',
    Icon: GraduationCap,
    thumbTitle: 'PRINCIPAL',
    thumbSub: 'Comments sheet',
    tone: 'bg-violet-50 text-violet-800 border-violet-200',
    thumbTone: 'from-violet-700 to-brand-900',
  },
  ASSIGN_COURSES: {
    label: 'Assign courses',
    Icon: BookOpenCheck,
    thumbTitle: 'QUESTION',
    thumbSub: 'Course question paper',
    tone: 'bg-amber-50 text-amber-800 border-amber-200',
    thumbTone: 'from-amber-600 to-brand-900',
  },
};

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part.trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?';

const Avatar = ({ name, img }: { name: string; img?: string | null }) =>
  img ? (
    <img
      src={img}
      alt=""
      className="h-6 w-6 shrink-0 rounded-full border border-white object-cover"
    />
  ) : (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-900 text-[9px] font-extrabold text-lime-accent">
      {initials(name)}
    </span>
  );

const timeOf = (iso?: string | null) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const ChatActionTagCard = ({
  tag,
  currentUserId,
  onOpen,
  opening,
  onPreview,
  previewMode = false,
}: {
  tag: ActionTag;
  currentUserId?: string;
  onOpen: (tag: ActionTag) => void;
  opening?: boolean;
  /** Open the floating "what does this tag point to" preview popover. */
  onPreview?: (tag: ActionTag, anchor: HTMLElement) => void;
  /** Composer draft card: no Open/Waiting actions, just the visual preview. */
  previewMode?: boolean;
}) => {
  const meta = ACTION_META[tag.action] ?? {
    label: tag.action.replace(/_/g, ' ').toLowerCase(),
    Icon: ClipboardList,
    thumbTitle: 'ACTION',
    thumbSub: 'School task',
    tone: 'bg-brand-50 text-brand-800 border-brand-200',
    thumbTone: 'from-brand-700 to-brand-900',
  };
  const isTarget = tag.targetUserId === currentUserId;
  const opened = Boolean(tag.openedAt);
  const targetLabel =
    tag.action === 'ASSIGN_COURSES'
      ? `${tag.subjectName ?? 'Course'}${tag.questionNo ? ` · Q${tag.questionNo}` : ''}`
      : tag.studentName ?? 'Student';
  const summary = `${tag.targetName} → ${meta.label} → ${targetLabel}`;
  const ActionIcon = meta.Icon;

  return (
    <div className="w-[300px] max-w-full overflow-hidden rounded-xl border border-line bg-white text-left text-ink sm:w-[350px]">
      {/* Top visual: what is being done / target preview */}
      <div className="flex items-center gap-3 border-b border-line bg-cream/70 p-2.5">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onPreview?.(tag, event.currentTarget);
          }}
          disabled={!onPreview}
          aria-label={`Preview ${meta.label} ${summary}`}
          title={onPreview ? 'Preview what this tag opens' : undefined}
          className={`group/thumb relative flex h-12 w-14 shrink-0 flex-col justify-between overflow-hidden rounded-md bg-gradient-to-br ${meta.thumbTone} p-1.5 text-left text-white ${
            onPreview ? 'cursor-zoom-in' : 'cursor-default'
          }`}
        >
          <span className="text-[5px] font-extrabold uppercase tracking-wider opacity-80">
            {meta.thumbTitle}
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="h-[2px] w-full rounded bg-white/55" />
            <span className="h-[2px] w-4/5 rounded bg-white/45" />
            <span className="h-[2px] w-3/5 rounded bg-white/35" />
          </span>
          <span className="absolute bottom-1 right-1 rounded bg-white/20 px-1 text-[5px] font-extrabold">
            LWU
          </span>
          {onPreview && (
            <span className="absolute inset-0 flex items-center justify-center bg-brand-900/45 opacity-0 transition-opacity group-hover/thumb:opacity-100">
              <Eye size={14} aria-hidden="true" />
            </span>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-extrabold text-ink">{meta.thumbSub}</p>
          <p className="mt-0.5 truncate text-[10px] font-semibold text-muted">{summary}</p>
          {tag.action !== 'ASSIGN_COURSES' && tag.studentName && (
            <p className="mt-0.5 truncate text-[9px] text-muted">
              {[tag.studentClass, tag.studentAdmissionNumber].filter(Boolean).join(' · ') || 'Student record'}
            </p>
          )}
        </div>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase ${
            opened
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          {opened ? 'Opened' : 'Pending'}
        </span>
      </div>

      {/* Horizontal step flow */}
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-2.5">
        <span className="inline-flex min-w-0 max-w-[38%] items-center gap-1.5">
          <Avatar name={tag.targetName} img={tag.targetImg} />
          <span className="truncate text-[11px] font-extrabold text-ink">{tag.targetName}</span>
        </span>
        <ArrowRight size={11} className="shrink-0 text-muted" aria-hidden="true" />
        <span
          className={`inline-flex min-w-0 items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-extrabold ${meta.tone}`}
        >
          <ActionIcon size={11} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{meta.label}</span>
        </span>
        <ArrowRight size={11} className="shrink-0 text-muted" aria-hidden="true" />
        {tag.action === 'ASSIGN_COURSES' ? (
          <span className="inline-flex min-w-0 max-w-[40%] items-center gap-1.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
              <HelpCircle size={13} aria-hidden="true" />
            </span>
            <span className="truncate text-[11px] font-extrabold text-ink">{targetLabel}</span>
          </span>
        ) : (
          <span className="inline-flex min-w-0 max-w-[40%] items-center gap-1.5">
            <Avatar name={tag.studentName ?? 'Student'} img={tag.studentImg} />
            <span className="truncate text-[11px] font-extrabold text-ink">{tag.studentName ?? 'Student'}</span>
          </span>
        )}
      </div>

      {previewMode ? (
        <div className="flex items-center justify-between gap-2 border-t border-line bg-cream/40 px-3 py-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted">
            <Eye size={11} aria-hidden="true" /> Action tag preview · not sent yet
          </span>
          <span className="text-[9px] font-bold uppercase tracking-wide text-brand-700">
            Tap thumbnail to preview
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-cream/40 px-3 py-2">
          {opened ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
              <Check size={11} aria-hidden="true" /> Opened {timeOf(tag.openedAt)}
            </span>
          ) : (
            <span className="text-[10px] font-semibold text-muted">
              {isTarget ? 'Assigned to you' : `Waiting for ${tag.targetName}`}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            {onPreview && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onPreview(tag, event.currentTarget);
                }}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-brand-800 transition hover:border-brand-400"
              >
                <Eye size={12} aria-hidden="true" /> Preview
              </button>
            )}
            {isTarget && !opened && (
              <button
                type="button"
                disabled={opening}
                onClick={(event) => {
                  event.stopPropagation();
                  onOpen(tag);
                }}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-brand-700 disabled:opacity-60"
              >
                <Eye size={12} aria-hidden="true" /> {opening ? 'Opening…' : 'Open'}
              </button>
            )}
          </span>
        </div>
      )}
    </div>
  );
};
