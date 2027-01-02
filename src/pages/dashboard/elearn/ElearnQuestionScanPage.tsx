import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { ELEARN_API_BASE, elearnApi, elearnTokenStore } from '@/lib/elearnApi';
import { ROUTES } from '@/routes/paths';
import { compressImageFile } from '@/elearning/imageUtils';
import { renderPdfToImages } from '@/elearning/pdfToImages';
import { RichText } from '@/elearning/components/RichText';
import {
  FORMAT_OPTIONS,
  extractBlankIds,
  formatLabel,
  getQuestionFormat,
  parseAcceptedInput,
} from '@/elearning/questionUtils';
import type { QuestionFormat } from '@/elearning/types';
import {
  btnGhost,
  btnPrimary,
  ErrorBanner,
  PageHeader,
  useElearnStaffList,
} from '@/components/elearn-admin/ElearnAdminUI';
import {
  ScanQuestionChat,
  type ScanChatProposal,
} from '@/components/elearn-admin/ScanQuestionChat';

const RichEditor = lazy(() => import('@/lib/mdxEditor').then((m) => ({ default: m.RichEditor })));

const MAX_PAGES = 12;
const MAX_TOTAL_CHARS = 17_000_000;
const inputSm =
  'min-h-10 w-full rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500';

const makeId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `page-${Date.now()}-${Math.random().toString(36).slice(2)}`;

interface ScanPageItem {
  id: string;
  name: string;
  dataUrl: string;
}

interface ScanJobSummary {
  id: string;
  status: string;
  stage: string;
  progress: number;
  message: string;
  error?: string | null;
  examTypeId?: string;
  examYearId?: string;
  subjectId?: string;
  createdAt?: string;
  updatedAt?: string;
  draftCount?: number;
  pageCount?: number;
  sharedDraftCount?: number;
  queuePosition?: number | null;
}

interface ScanDraftItem {
  id: string;
  jobId: string;
  pageIndex: number;
  position: number;
  sourceQuestionNumber: number;
  stage: string;
  version: number;
  importedQuestionId?: string | null;
  data: any;
  updatedAt?: string;
}

const topicKey = (value: unknown) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Selects AI-suggested topics by default until the admin manually changes the
 * topic selection (topicsTouched=true). Existing subject topics are linked by
 * id; unmatched suggestions become pending "new topics" that can be removed
 * before import.
 */
const applyDefaultDraftTopics = (
  draft: any,
  subjectTopics: Array<{ id: string; name: string; slug?: string | null }>,
) => {
  if (!draft || typeof draft !== 'object') return draft;
  if (draft.topicsTouched === true) return draft;
  const currentIds: string[] = Array.isArray(draft.topicIds) ? draft.topicIds.map(String) : [];
  const currentNew: string[] = Array.isArray(draft.newTopics) ? draft.newTopics.map(String) : [];
  const hasExistingTopics = currentIds.length > 0 || currentNew.length > 0;
  if (draft.topicsTouched === undefined && hasExistingTopics) {
    return { ...draft, topicsTouched: true };
  }
  const suggestions = Array.from(
    new Set(
      (Array.isArray(draft.topicSuggestions) ? draft.topicSuggestions : [])
        .map((value: any) => String(value ?? '').trim())
        .filter(Boolean),
    ),
  ) as string[];
  if (suggestions.length === 0) return draft;
  const byName = new Map<string, string>();
  for (const topic of subjectTopics) {
    if (topic.id && topic.name) byName.set(topicKey(topic.name), topic.id);
    if (topic.id && topic.slug) byName.set(topicKey(topic.slug), topic.id);
  }
  const nextIds = new Set<string>(currentIds);
  const nextNew = new Set<string>(currentNew);
  const existingNewKeys = new Set(currentNew.map((name) => topicKey(name)));
  for (const suggestion of suggestions) {
    const key = topicKey(suggestion);
    const matchedId = byName.get(key);
    if (matchedId) {
      nextIds.add(matchedId);
      if (existingNewKeys.has(key)) {
        for (const entry of Array.from(nextNew)) {
          if (topicKey(entry) === key) nextNew.delete(entry);
        }
        existingNewKeys.delete(key);
      }
      continue;
    }
    if (!key || existingNewKeys.has(key)) continue;
    nextNew.add(suggestion);
    existingNewKeys.add(key);
  }
  const topicIds = Array.from(nextIds);
  const newTopics = Array.from(nextNew);
  const changed =
    topicIds.length !== currentIds.length ||
    topicIds.some((id) => !currentIds.includes(id)) ||
    newTopics.length !== currentNew.length ||
    newTopics.some((name) => !currentNew.includes(name));
  if (!changed) return draft;
  return { ...draft, topicIds, newTopics, topicsTouched: false };
};

const ensureDraftData = (data: any) => {
  const format = getQuestionFormat(data);
  return {
    questionNumber: String(data?.questionNumber ?? ''),
    questionFormat: format,
    question: String(data?.question ?? ''),
    options: Array.isArray(data?.options) ? data.options.map(String) : ['', '', '', ''],
    answerIndex: typeof data?.answerIndex === 'number' ? data.answerIndex : 0,
    answerConfig: data?.answerConfig && typeof data.answerConfig === 'object' ? data.answerConfig : null,
    modelAnswer: String(data?.modelAnswer ?? ''),
    explanation: String(data?.explanation ?? ''),
    topicSuggestions: Array.isArray(data?.topicSuggestions) ? data.topicSuggestions.map(String) : [],
    topicIds: Array.isArray(data?.topicIds) ? data.topicIds.map(String) : [],
    newTopics: Array.isArray(data?.newTopics) ? data.newTopics.map(String) : [],
    topicsTouched:
      data?.topicsTouched === true ? true : data?.topicsTouched === false ? false : undefined,
    sharedContentId: data?.sharedContentId ?? '',
    sharedDraftId: data?.sharedDraftId ?? '',
    sectionInstruction: String(data?.sectionInstruction ?? ''),
    questionBox: Array.isArray(data?.questionBox) ? data.questionBox : null,
    continuesPreviousQuestion: Boolean(data?.continuesPreviousQuestion),
    continuesOnNextPage: Boolean(data?.continuesOnNextPage),
    isIncomplete: Boolean(data?.isIncomplete),
    incompletePart: String(data?.incompletePart ?? ''),
    incompleteReason: String(data?.incompleteReason ?? ''),
    mergedFromPages: Array.isArray(data?.mergedFromPages) ? data.mergedFromPages.map(Number) : [],
    duplicateOf: data?.duplicateOf && typeof data.duplicateOf === 'object' ? data.duplicateOf : null,
    duplicateCandidates: Array.isArray(data?.duplicateCandidates) ? data.duplicateCandidates : [],
    difficulty: ['Easy', 'Medium', 'Hard'].includes(String(data?.difficulty)) ? data.difficulty : 'Medium',
    status: ['DRAFT', 'PUBLISHED', 'ARCHIVED'].includes(String(data?.status)) ? data.status : 'DRAFT',
    diagramUrl: data?.diagramUrl ?? null,
    diagramDescription: String(data?.diagramDescription ?? ''),
    confidence: Number.isFinite(Number(data?.confidence)) ? Number(data.confidence) : undefined,
    needsReview: Boolean(data?.needsReview),
    reviewNotes: Array.isArray(data?.reviewNotes) ? data.reviewNotes.map(String) : [],
    pageIndex: Number(data?.pageIndex) || 0,
    position: Number(data?.position) || 0,
    sourceQuestionNumber: Number(data?.sourceQuestionNumber) || 0,
  };
};

interface ScanSharedDraft {
  id: string;
  jobId: string;
  key: string;
  title: string;
  caption: string;
  body: string;
  diagramUrl?: string | null;
  diagramDescription?: string;
  pageIndex: number;
  sourceQuestionNumbers: string[];
  contentStatus: string;
  importedSharedContentId?: string | null;
  version: number;
  createdAt?: string;
  updatedAt?: string;
}

const SharedScanMaterialCard = ({
  shared,
  linkedCount,
  onSave,
  onDelete,
}: {
  shared: ScanSharedDraft;
  linkedCount: number;
  onSave: (id: string, patch: Record<string, any>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) => {
  const imported = Boolean(shared.importedSharedContentId);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(shared.title);
  const [caption, setCaption] = useState(shared.caption);
  const [body, setBody] = useState(shared.body);
  const [contentStatus, setContentStatus] = useState(shared.contentStatus || 'DRAFT');
  const [diagramUrl, setDiagramUrl] = useState<string | null>(shared.diagramUrl ?? null);
  const [diagramDescription, setDiagramDescription] = useState(shared.diagramDescription ?? '');
  const [diagramBusy, setDiagramBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTitle(shared.title);
    setCaption(shared.caption);
    setBody(shared.body);
    setContentStatus(shared.contentStatus || 'DRAFT');
    setDiagramUrl(shared.diagramUrl ?? null);
    setDiagramDescription(shared.diagramDescription ?? '');
  }, [
    shared.id,
    shared.version,
    shared.title,
    shared.caption,
    shared.body,
    shared.contentStatus,
    shared.diagramUrl,
    shared.diagramDescription,
  ]);

  const onDiagramFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setDiagramBusy(true);
    try {
      const { dataUrl } = await compressImageFile(file, { maxDim: 1280, quality: 0.82 });
      if (dataUrl.length > 2_000_000) {
        throw new Error('Shared diagram image is too large. Choose a smaller or simpler image.');
      }
      setDiagramUrl(dataUrl);
    } catch (err: any) {
      setError(err?.message ?? 'Could not process that diagram image.');
    } finally {
      setDiagramBusy(false);
    }
  };

  const save = async () => {
    setError(null);
    if (!title.trim()) {
      setError('Shared material title is required.');
      return;
    }
    setSaving(true);
    try {
      await onSave(shared.id, {
        title: title.trim(),
        caption: caption.trim(),
        body,
        contentStatus,
        diagramUrl: diagramUrl || null,
        diagramDescription: diagramDescription.trim(),
      });
      setEditing(false);
    } catch (err: any) {
      setError(err?.message ?? 'Could not save the shared material.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (imported || deleting) return;
    if (!window.confirm(`Delete shared material “${shared.title || shared.key}”? Questions linked to it will be unlinked.`)) return;
    setError(null);
    setDeleting(true);
    try {
      await onDelete(shared.id);
    } catch (err: any) {
      setError(err?.message ?? 'Could not delete the shared material.');
    } finally {
      setDeleting(false);
    }
  };

  const statusTone =
    shared.contentStatus === 'PUBLISHED'
      ? 'bg-emerald-100 text-emerald-800'
      : shared.contentStatus === 'ARCHIVED'
        ? 'bg-cream text-muted'
        : 'bg-amber-100 text-amber-800';

  return (
    <article className="rounded border border-violet-200 bg-violet-50/30">
      <div className="flex flex-wrap items-start justify-between gap-2 px-3.5 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-violet-700 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
              Shared material
            </span>
            <span className={`rounded px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${statusTone}`}>
              When imported: {shared.contentStatus || 'DRAFT'}
            </span>
            {imported && (
              <span className="rounded bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-emerald-800">
                Imported
              </span>
            )}
            <span className="text-[10px] font-semibold text-muted">
              Page {shared.pageIndex + 1}
              {shared.sourceQuestionNumbers?.length
                ? ` · Q${shared.sourceQuestionNumbers.join(', Q')}`
                : ''}
              {linkedCount > 0 ? ` · ${linkedCount} linked draft${linkedCount === 1 ? '' : 's'}` : ''}
            </span>
          </div>
          <h3 className="mt-1.5 font-display text-sm font-extrabold text-ink">{shared.title || shared.key}</h3>
          {shared.caption && <p className="mt-0.5 text-[11px] text-muted">{shared.caption}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {!imported && (
            <button
              type="button"
              onClick={() => setEditing((value) => !value)}
              className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-400"
            >
              {editing ? 'Done editing' : 'Edit'}
            </button>
          )}
          {!imported && (
            <button
              type="button"
              onClick={() => void remove()}
              disabled={deleting}
              className="inline-flex min-h-8 items-center gap-1 rounded border border-rose-200 bg-white px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-300 disabled:opacity-50"
            >
              <Trash2 size={11} aria-hidden="true" /> {deleting ? 'Removing…' : 'Remove'}
            </button>
          )}
        </div>
      </div>

      {error && <div className="px-3.5 pb-2"><ErrorBanner message={error} /></div>}

      {editing && !imported ? (
        <div className="space-y-3 border-t border-violet-200 bg-white p-3.5">
          <label className="block text-xs font-bold text-ink">
            Title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value.slice(0, 200))}
              className={`${inputSm} mt-1.5`}
              placeholder="e.g. Passage for questions 1–5"
            />
          </label>
          <label className="block text-xs font-bold text-ink">
            Caption / source (optional)
            <input
              value={caption}
              onChange={(event) => setCaption(event.target.value.slice(0, 500))}
              className={`${inputSm} mt-1.5`}
              placeholder="e.g. Adapted from a 2020 WAEC comprehension passage"
            />
          </label>
          <div>
            <p className="text-xs font-bold text-ink">Passage / table / data content</p>
            <div className="mt-1.5">
              <Suspense fallback={<div className="rounded border border-line bg-cream/40 p-3 text-[11px] text-muted">Loading editor…</div>}>
                <RichEditor
                  key={`${shared.id}-${shared.version}`}
                  initialValue={shared.body}
                  onChange={(markdown) => setBody(markdown)}
                  placeholder="Write or edit the shared passage, table or description…"
                />
              </Suspense>
            </div>
          </div>
          <div className="rounded border border-line bg-cream/30 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-ink">Shared diagram</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-500 ${diagramBusy ? 'cursor-wait opacity-60' : ''}`}>
                  <ImagePlus size={12} aria-hidden="true" />
                  {diagramBusy ? 'Processing…' : diagramUrl ? 'Replace diagram' : 'Add diagram'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    disabled={diagramBusy || saving}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      void onDiagramFile(file);
                    }}
                  />
                </label>
                {diagramUrl && (
                  <button
                    type="button"
                    onClick={() => setDiagramUrl(null)}
                    disabled={diagramBusy || saving}
                    className="inline-flex min-h-8 items-center gap-1 rounded border border-rose-200 bg-white px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-300 disabled:opacity-50"
                  >
                    <X size={11} aria-hidden="true" /> Remove diagram
                  </button>
                )}
              </div>
            </div>
            {diagramUrl ? (
              <img
                src={diagramUrl}
                alt={`Shared diagram from page ${shared.pageIndex + 1}`}
                className="mt-2 max-h-56 w-auto max-w-full rounded border border-line bg-white object-contain p-1"
              />
            ) : (
              <p className="mt-2 rounded border border-dashed border-line bg-white px-3 py-2 text-[11px] text-muted">
                No shared diagram attached. Upload or replace the image used by every question linked to this material.
              </p>
            )}
            <label className="mt-2.5 block text-xs font-bold text-ink">
              Diagram description (optional)
              <textarea
                value={diagramDescription}
                onChange={(event) => setDiagramDescription(event.target.value.slice(0, 2000))}
                rows={2}
                placeholder="Briefly describe the diagram, map or figure for reviewers and AI verification…"
                className="mt-1.5 w-full rounded border border-line bg-white px-3 py-2 text-xs font-medium text-ink outline-none focus:border-brand-500"
              />
            </label>
            <p className="mt-1 text-[10px] font-semibold text-muted">
              Edits are saved with the shared material and used by later grading, Fix with AI checks and the imported SharedContent.
            </p>
          </div>
          <label className="block text-xs font-bold text-ink">
            Status when added to Question Bank
            <select
              value={contentStatus}
              onChange={(event) => setContentStatus(event.target.value)}
              className={`${inputSm} mt-1.5`}
            >
              <option value="DRAFT">Draft (recommended)</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} disabled={saving} className={btnGhost}>
              Cancel
            </button>
            <button type="button" onClick={() => void save()} disabled={saving} className={btnPrimary}>
              {saving ? 'Saving…' : 'Save shared material'}
            </button>
          </div>
        </div>
      ) : (
        <div className="border-t border-violet-200/70 px-3.5 py-3">
          {shared.body ? (
            <div className="max-h-64 overflow-y-auto rounded border border-line bg-white p-3 text-xs">
              <RichText content={shared.body} className="text-xs" />
            </div>
          ) : (
            <p className="text-[11px] text-muted">No passage/table content yet — click Edit to add it.</p>
          )}
          {shared.diagramUrl && !/!\[[^\]]*\]\([^)]*\)/.test(shared.body || '') && (
            <img
              src={shared.diagramUrl}
              alt={`Shared diagram from page ${shared.pageIndex + 1}`}
              className="mt-2 max-h-56 w-auto max-w-full rounded border border-line bg-white object-contain p-1"
            />
          )}
          {shared.diagramDescription && (
            <p className="mt-1.5 text-[11px] text-muted">
              <span className="font-bold text-ink">Diagram notes: </span>
              {shared.diagramDescription}
            </p>
          )}
        </div>
      )}
    </article>
  );
};

const confidenceTone = (value?: number) => {
  if (value === undefined || !Number.isFinite(value)) return 'text-muted';
  if (value >= 0.85) return 'text-emerald-700';
  if (value >= 0.65) return 'text-amber-700';
  return 'text-rose-700';
};

const stageLabel = (stage: string) => {
  if (stage === 'EXTRACTED') return 'Extracted — solving';
  if (stage === 'SOLVING') return 'AI solving & verifying';
  if (stage === 'WAITING') return 'Waiting for next page';
  if (stage === 'READY') return 'Ready to review';
  if (stage === 'IMPORTED') return 'Added to bank';
  if (stage === 'FAILED') return 'Failed';
  return stage;
};

export const ElearnQuestionScanPage = () => {
  const { examTypeId, yearId, subjectSlug } = useParams<{
    examTypeId: string;
    examYearId?: string;
    yearId: string;
    subjectSlug: string;
  }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const jobId = searchParams.get('jobId');
  const setJobIdParam = (id: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('jobId', id);
    else next.delete('jobId');
    setSearchParams(next, { replace: true });
  };

  const { data: examTypes = [] } = useElearnStaffList<any>('/exam-types');
  const examType = examTypes.find((type: any) => type.id === examTypeId);
  const { data: years = [] } = useElearnStaffList<any>(examTypeId ? `/exam-types/${examTypeId}/years` : null);
  const year = years.find((item: any) => item.id === yearId);
  const { data: subjects = [] } = useElearnStaffList<any>(
    examTypeId && yearId
      ? `/question-bank/subjects?examTypeId=${encodeURIComponent(examTypeId)}&yearId=${encodeURIComponent(yearId)}`
      : null,
  );
  const subject = subjects.find((item: any) => item.slug === subjectSlug);
  const { data: topics = [], reload: reloadTopics, loading: topicsLoading } = useElearnStaffList<any>(
    subjectSlug ? `/topics?subject=${encodeURIComponent(subjectSlug)}` : null,
  );
  const { data: sharedContents = [] } = useElearnStaffList<any>(
    subjectSlug ? `/shared-contents?subjectSlug=${encodeURIComponent(subjectSlug)}` : null,
  );
  const isWaec = examType?.slug === 'waec';
  const bankHref = `${ROUTES.elearnQuestions}/${examTypeId}/${yearId}/${subjectSlug}/questions`;

  // Upload state
  const [pages, setPages] = useState<ScanPageItem[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [prepMessage, setPrepMessage] = useState('');
  const [prepError, setPrepError] = useState<string | null>(null);
  const [prepWarnings, setPrepWarnings] = useState<string[]>([]);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  // Job + streaming state
  const [job, setJob] = useState<ScanJobSummary | null>(null);
  const [drafts, setDrafts] = useState<ScanDraftItem[]>([]);
  const [sharedDrafts, setSharedDrafts] = useState<ScanSharedDraft[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [taggedIds, setTaggedIds] = useState<Set<string>>(new Set());
  const [streamMode, setStreamMode] = useState<'connecting' | 'streaming' | 'polling' | 'closed'>('connecting');
  const [pollError, setPollError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [recent, setRecent] = useState<ScanJobSummary[]>([]);
  const [recentLoading, setRecentLoading] = useState(false);
  const [answerKey, setAnswerKey] = useState('');
  const [sharedError, setSharedError] = useState<string | null>(null);
  const [sourcePage, setSourcePage] = useState<{ pageIndex: number; name: string; dataUrl: string } | null>(null);
  const [sourceLoading, setSourceLoading] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const seenReadyRef = useRef<Set<string>>(new Set());
  const saveTimersRef = useRef<Record<string, number>>({});

  const normalizeDraftData = (raw: any) => {
    const base = ensureDraftData(raw);
    return topicsLoading ? base : applyDefaultDraftTopics(base, topics);
  };

  useEffect(() => {
    if (topicsLoading || !jobId) return;
    setDrafts((prev) => {
      let changed = false;
      const next = prev.map((draft) => {
        const current = ensureDraftData(draft.data);
        const normalized = applyDefaultDraftTopics(current, topics);
        if (JSON.stringify(normalized) === JSON.stringify(current)) return draft;
        changed = true;
        return { ...draft, data: normalized };
      });
      return changed ? next : prev;
    });
  }, [topics, topicsLoading, jobId]);

  const totalPageChars = useMemo(() => pages.reduce((sum, page) => sum + page.dataUrl.length, 0), [pages]);
  const readyDrafts = drafts.filter((draft) => draft.stage === 'READY' && !draft.importedQuestionId);
  const selectedDrafts = drafts.filter((draft) => selectedIds.has(draft.id) && draft.stage === 'READY' && !draft.importedQuestionId);
  const importedCount = drafts.filter((draft) => draft.stage === 'IMPORTED').length;
  const needsReviewCount = drafts.filter((draft) => draft.data?.needsReview && draft.stage === 'READY').length;
  const autoSelectable = (draft: ScanDraftItem) => {
    const data = ensureDraftData(draft.data);
    const confidence = Number(data.confidence);
    return (
      draft.stage === 'READY' &&
      !draft.importedQuestionId &&
      !data.needsReview &&
      !data.duplicateOf &&
      (!Number.isFinite(confidence) || confidence >= 0.7)
    );
  };

  const loadRecent = async () => {
    setRecentLoading(true);
    try {
      const res = await elearnApi.get<ScanJobSummary[]>('staff', '/question-scans', {
        subjectId: subject?.id || undefined,
        limit: 12,
      });
      setRecent(res.data ?? []);
    } catch {
      /* recent list is optional */
    } finally {
      setRecentLoading(false);
    }
  };

  useEffect(() => {
    if (!jobId) void loadRecent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, subject?.id]);

  useEffect(() => {
    return () => {
      Object.values(saveTimersRef.current).forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const jobMeta = (raw: any): ScanJobSummary => ({
    id: raw.id,
    status: raw.status,
    stage: raw.stage ?? '',
    progress: Number(raw.progress) || 0,
    message: raw.message ?? '',
    error: raw.error ?? null,
    examTypeId: raw.examTypeId,
    examYearId: raw.examYearId,
    subjectId: raw.subjectId,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    draftCount: raw.draftCount ?? raw.allDraftCount,
    pageCount: raw.pageCount,
    sharedDraftCount: raw.sharedDraftCount,
    queuePosition: raw.queuePosition ?? null,
  });

  const mergeIncomingDrafts = (incoming: ScanDraftItem[], replaceMissing = false) => {
    setDrafts((prev) => {
      const map = new Map(prev.map((draft) => [draft.id, draft]));
      if (replaceMissing) {
        const keep = new Set(incoming.map((draft) => draft.id));
        for (const id of [...map.keys()]) if (!keep.has(id)) map.delete(id);
      }
      for (const draft of incoming) {
        const existing = map.get(draft.id);
        if (!existing || draft.version >= existing.version) {
          map.set(draft.id, {
            ...draft,
            data: normalizeDraftData(draft.data),
          });
        }
      }
      return [...map.values()].sort(
        (a, b) => a.pageIndex - b.pageIndex || a.position - b.position || String(a.id).localeCompare(String(b.id)),
      );
    });
    const inactiveTagIds = incoming
      .filter((draft) => draft.stage === 'IMPORTED' || draft.stage === 'FAILED' || Boolean(draft.importedQuestionId))
      .map((draft) => draft.id);
    if (inactiveTagIds.length) {
      setTaggedIds((prev) => {
        if (!inactiveTagIds.some((id) => prev.has(id))) return prev;
        const next = new Set(prev);
        for (const id of inactiveTagIds) next.delete(id);
        return next;
      });
    }
    for (const draft of incoming) {
      if (
        draft.stage === 'READY' &&
        !draft.importedQuestionId &&
        !seenReadyRef.current.has(draft.id)
      ) {
        seenReadyRef.current.add(draft.id);
        const data = normalizeDraftData(draft.data);
        const confidence = Number(data.confidence);
        if (
          !data.needsReview &&
          !data.duplicateOf &&
          (!Number.isFinite(confidence) || confidence >= 0.7)
        ) {
          setSelectedIds((prev) => new Set(prev).add(draft.id));
        }
      }
    }
  };

  const mergeIncomingShared = (incoming: ScanSharedDraft[], replaceMissing = false) => {
    setSharedDrafts((prev) => {
      const map = new Map(prev.map((item) => [item.id, item]));
      if (replaceMissing) {
        const keep = new Set(incoming.map((item) => item.id));
        for (const id of [...map.keys()]) if (!keep.has(id)) map.delete(id);
      }
      for (const item of incoming) {
        if (!item?.id) continue;
        const existing = map.get(item.id);
        if (!existing || (item.version ?? 0) >= (existing.version ?? 0)) map.set(item.id, item);
      }
      return [...map.values()].sort(
        (a, b) => a.pageIndex - b.pageIndex || String(a.key).localeCompare(String(b.key)),
      );
    });
  };

  const applyJob = (raw: any) => {
    setJob((prev) => ({ ...(prev ?? ({} as ScanJobSummary)), ...jobMeta(raw) }));
  };

  // Live streaming via SSE (fetch ReadableStream with auth) + polling fallback.
  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;
    let pollTimer = 0;
    let fallbackTimer = 0;
    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
    let abort: AbortController | null = null;
    let polling = false;
    let connected = false;
    seenReadyRef.current = new Set();
    setDrafts([]);
    setSharedDrafts([]);
    setTaggedIds(new Set());
    setSelectedIds(new Set());
    setExpandedIds(new Set());
    setJob(null);
    setPollError(null);
    setImportError(null);
    setSharedError(null);
    setSourcePage(null);
    setSourceError(null);
    setNotice(null);
    setStreamMode('connecting');

    const startPolling = () => {
      if (polling || cancelled) return;
      polling = true;
      setStreamMode('polling');
      const tick = async () => {
        if (cancelled) return;
        try {
          const res = await elearnApi.get<any>('staff', `/question-scans/${jobId}`);
          if (cancelled) return;
          applyJob(res.data);
          if (Array.isArray(res.data?.drafts)) mergeIncomingDrafts(res.data.drafts);
          if (Array.isArray(res.data?.sharedDrafts)) mergeIncomingShared(res.data.sharedDrafts, true);
          setPollError(null);
        } catch (err: any) {
          if (!cancelled) setPollError(err?.message ?? 'Could not read scan progress.');
        }
        if (!cancelled) pollTimer = window.setTimeout(() => void tick(), 1800);
      };
      void tick();
    };

    const connectStream = async () => {
      const token = elearnTokenStore.access('staff');
      if (!token) throw new Error('Not signed in.');
      abort = new AbortController();
      const res = await fetch(`${ELEARN_API_BASE}/admin/elearn/question-scans/${jobId}/stream`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
        signal: abort.signal,
      });
      if (!res.ok || !res.body) throw new Error(`Stream failed (${res.status})`);
      reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const handleEvent = (eventName: string, rawData: string) => {
        let data: any = null;
        try {
          data = JSON.parse(rawData);
        } catch {
          return;
        }
        if (!connected) {
          connected = true;
          setStreamMode('streaming');
        }
        if (eventName === 'snapshot') {
          applyJob(data);
          if (Array.isArray(data.drafts)) mergeIncomingDrafts(data.drafts, true);
          if (Array.isArray(data.sharedDrafts)) mergeIncomingShared(data.sharedDrafts, true);
        } else if (eventName === 'draft') {
          mergeIncomingDrafts([data as ScanDraftItem]);
        } else if (eventName === 'shared') {
          if (data?.id) mergeIncomingShared([data as ScanSharedDraft]);
        } else if (eventName === 'shared-deleted') {
          if (data?.id) {
            setSharedDrafts((prev) => prev.filter((item) => item.id !== data.id));
          }
        } else if (eventName === 'job') {
          applyJob(data);
        } else if (eventName === 'deleted') {
          setJob((prev) => (prev ? { ...prev, status: 'DELETED', message: 'Scan removed.' } : prev));
        }
      };
      while (!cancelled) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundary = buffer.indexOf('\n\n');
        while (boundary >= 0) {
          const chunk = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          boundary = buffer.indexOf('\n\n');
          let eventName = 'message';
          const dataLines: string[] = [];
          for (const line of chunk.split('\n')) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          if (dataLines.length) handleEvent(eventName, dataLines.join('\n'));
        }
      }
      if (!cancelled) throw new Error('Stream closed.');
    };

    void connectStream().catch(() => {
      if (!cancelled) startPolling();
    });
    // If the stream hangs and never produces a snapshot, fall back to polling.
    fallbackTimer = window.setTimeout(() => {
      if (!cancelled && !polling && !connected) {
        try {
          abort?.abort();
        } catch {
          /* ignore */
        }
        startPolling();
      }
    }, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(pollTimer);
      try {
        abort?.abort();
      } catch {
        /* ignore */
      }
      try {
        void reader?.cancel();
      } catch {
        /* ignore */
      }
      setStreamMode('closed');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  const scheduleSave = (draftId: string, data: any) => {
    if (!jobId) return;
    const timers = saveTimersRef.current;
    if (timers[draftId]) window.clearTimeout(timers[draftId]);
    timers[draftId] = window.setTimeout(() => {
      void elearnApi.patch('staff', `/question-scans/${jobId}/drafts/${draftId}`, { data }).catch(() => {});
    }, 700);
  };

  const commitDraft = (draft: ScanDraftItem, nextData: any) => {
    const clean = normalizeDraftData(nextData);
    setDrafts((prev) => prev.map((item) => (item.id === draft.id ? { ...item, data: clean } : item)));
    scheduleSave(draft.id, clean);
  };

  const toggleExpanded = (id: string) =>
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleSelected = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // ── Upload helpers ─────────────────────────────────────────────────────────
  const onFiles = async (fileList: FileList | null) => {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return;
    setPrepError(null);
    setStartError(null);
    setPrepWarnings([]);
    setPreparing(true);
    try {
      const next = [...pages];
      const warnings: string[] = [];
      for (const file of files) {
        if (next.length >= MAX_PAGES) {
          warnings.push(`Only ${MAX_PAGES} pages are allowed per scan — extra pages were skipped.`);
          break;
        }
        const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
        if (isPdf) {
          setPrepMessage(`Rendering ${file.name}…`);
          const remaining = MAX_PAGES - next.length;
          const result = await renderPdfToImages(file, { maxPages: remaining });
          if (result.pages.length === 0) {
            warnings.push(`${file.name} did not contain any pages.`);
            continue;
          }
          if (result.truncated) {
            warnings.push(`${file.name} has ${result.totalPages} pages; only the first ${result.pages.length} were added (max ${MAX_PAGES} pages per scan).`);
          }
          const baseName = file.name.replace(/\.pdf$/i, '');
          result.pages.forEach((page, index) => {
            next.push({ id: makeId(), name: `${baseName} · page ${index + 1}`, dataUrl: page.dataUrl });
          });
        } else if (file.type.startsWith('image/')) {
          setPrepMessage(`Optimising ${file.name}…`);
          const { dataUrl } = await compressImageFile(file, { maxDim: 1700, quality: 0.82 });
          next.push({ id: makeId(), name: file.name, dataUrl });
        } else {
          warnings.push(`${file.name} is not an image or PDF and was skipped.`);
        }
      }
      let total = next.reduce((sum, page) => sum + page.dataUrl.length, 0);
      while (total > MAX_TOTAL_CHARS && next.length > 0) {
        const removed = next.pop();
        total -= removed?.dataUrl.length ?? 0;
        warnings.push('Some pages were skipped to keep the scan under the upload size limit.');
      }
      setPages(next);
      setPrepWarnings(Array.from(new Set(warnings)));
    } catch (err: any) {
      setPrepError(err?.message ?? 'Could not read those files. Try JPG/PNG images or a smaller PDF.');
    } finally {
      setPreparing(false);
      setPrepMessage('');
    }
  };

  const startScan = async () => {
    if (pages.length === 0) return;
    setStartError(null);
    setStarting(true);
    try {
      const res = await elearnApi.post<any>('staff', '/question-scans', {
        examTypeId,
        examYearId: yearId,
        subjectSlug,
        answerKey: answerKey.trim() || undefined,
        pages: pages.map((page) => ({ name: page.name, dataUrl: page.dataUrl })),
      });
      setJobIdParam(res.data.id);
    } catch (err: any) {
      setStartError(err?.message ?? 'Could not start the scan.');
    } finally {
      setStarting(false);
    }
  };

  const resetScan = (clearPages = true) => {
    Object.values(saveTimersRef.current).forEach((timer) => window.clearTimeout(timer));
    saveTimersRef.current = {};
    setJobIdParam(null);
    setJob(null);
    setDrafts([]);
    setSharedDrafts([]);
    setTaggedIds(new Set());
    setSelectedIds(new Set());
    setExpandedIds(new Set());
    setImportError(null);
    setSharedError(null);
    setSourcePage(null);
    setSourceError(null);
    setNotice(null);
    setPollError(null);
    setStreamMode('connecting');
    if (clearPages) {
      setPages([]);
      setPrepWarnings([]);
      setPrepError(null);
      setAnswerKey('');
    }
  };

  const saveSharedDraft = async (id: string, patch: Record<string, any>) => {
    if (!jobId) throw new Error('No active scan job.');
    setSharedError(null);
    const res = await elearnApi.patch<any>('staff', `/question-scans/${jobId}/shared-drafts/${id}`, patch);
    if (res.data?.id) mergeIncomingShared([res.data as ScanSharedDraft]);
  };

  const removeSharedDraft = async (id: string) => {
    if (!jobId) throw new Error('No active scan job.');
    setSharedError(null);
    await elearnApi.del('staff', `/question-scans/${jobId}/shared-drafts/${id}`);
    setSharedDrafts((prev) => prev.filter((item) => item.id !== id));
    setDrafts((prev) =>
      prev.map((draft) => {
        const data = ensureDraftData(draft.data);
        if (data.sharedDraftId !== id) return draft;
        return {
          ...draft,
          data: {
            ...data,
            sharedDraftId: '',
            reviewNotes: Array.from(new Set([...(data.reviewNotes ?? []), 'Linked shared material was removed from this scan.'])),
          },
        };
      }),
    );
  };

  const openSourcePage = async (pageIndex: number) => {
    if (!jobId) return;
    setSourceLoading(true);
    setSourceError(null);
    try {
      const res = await elearnApi.get<any>('staff', `/question-scans/${jobId}/pages/${pageIndex}/image`);
      setSourcePage({
        pageIndex: Number(res.data?.pageIndex ?? pageIndex),
        name: String(res.data?.name ?? `Page ${pageIndex + 1}`),
        dataUrl: String(res.data?.dataUrl ?? ''),
      });
    } catch (err: any) {
      setSourceError(err?.message ?? 'Could not load the source page image.');
    } finally {
      setSourceLoading(false);
    }
  };

  const toggleTag = (draftId: string) => {
    setTaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(draftId)) next.delete(draftId);
      else next.add(draftId);
      return next;
    });
  };

  const applyScanFix = async (proposal: ScanChatProposal) => {
    if (!jobId) throw new Error('No active scan job.');
    const current = drafts.find((draft) => draft.id === proposal.draftId);
    if (!current) throw new Error('The tagged draft is no longer available. Reload the scan.');
    const data = ensureDraftData(current.data);
    const nextData = normalizeDraftData({ ...data, ...proposal.patch });
    if (saveTimersRef.current[proposal.draftId]) {
      window.clearTimeout(saveTimersRef.current[proposal.draftId]);
      delete saveTimersRef.current[proposal.draftId];
    }
    const res = await elearnApi.patch<any>(
      'staff',
      `/question-scans/${jobId}/drafts/${proposal.draftId}`,
      { data: nextData, expectedVersion: proposal.draftVersion },
    );
    if (res.data?.id) {
      mergeIncomingDrafts([{ ...(res.data as ScanDraftItem), data: normalizeDraftData(res.data.data) }]);
      setExpandedIds((prev) => new Set(prev).add(proposal.draftId));
      setNotice(`Applied AI fix to Q${proposal.questionNumber} draft. Review it before adding to the Question Bank.`);
    }
  };

  const retryJob = async () => {
    if (!jobId) return;
    setStartError(null);
    try {
      await elearnApi.post('staff', `/question-scans/${jobId}/retry`, {});
      setNotice('Scan restarted — it will resume from the last incomplete step.');
      const next = new URLSearchParams(searchParams);
      next.set('jobId', jobId);
      // Force the stream effect to reconnect by cycling the job id param.
      setSearchParams(next, { replace: true });
      setJob((prev) => (prev ? { ...prev, status: 'QUEUED', stage: 'Queued', error: null, message: 'Retrying scan' } : prev));
    } catch (err: any) {
      setStartError(err?.message ?? 'Could not retry the scan.');
    }
  };

  const validateDraft = (draft: ScanDraftItem): string | null => {
    const data = ensureDraftData(draft.data);
    const format = data.questionFormat;
    if (!data.question.trim() || data.question.trim().length < 2) return 'Question text is required.';
    if ((format === 'THEORY' || format === 'PRACTICAL') && !isWaec) return 'Only WAEC allows Theory or Practical questions.';
    if (data.sharedDraftId) {
      const sharedDraft = sharedDrafts.find((item) => item.id === data.sharedDraftId);
      if (!sharedDraft) return 'Linked scan shared material was not found — pick another shared material or unlink it.';
      if (!sharedDraft.title.trim() && !sharedDraft.body.trim() && !sharedDraft.diagramUrl) {
        return 'Linked shared material needs a title and content before importing.';
      }
    }
    if (data.sharedContentId && !sharedContents.some((item: any) => item.id === data.sharedContentId)) {
      return 'Selected shared material does not exist for this subject — pick another or unlink it.';
    }
    if (format === 'MCQ_SINGLE' || format === 'MCQ_MULTIPLE') {
      const options = data.options.map((option: string) => String(option ?? '').trim());
      if (options.length < 2 || options.some((option: string) => !option)) return 'Fill in every option (2–6 options).';
      if (format === 'MCQ_SINGLE') {
        if (!Number.isInteger(data.answerIndex) || data.answerIndex < 0 || data.answerIndex >= options.length) return 'Mark the correct option.';
      } else {
        const indexes = (data.answerConfig?.correctIndexes ?? []).filter((index: number) => Number.isInteger(index) && index >= 0 && index < options.length);
        if (indexes.length < 2) return 'Mark at least two correct options.';
      }
    }
    if (format === 'FILL_BLANK') {
      const blankIds = extractBlankIds(data.question);
      if (blankIds.length === 0) return 'Add at least one [[blank:n]] token to the question.';
      const blanks = Array.isArray(data.answerConfig?.blanks) ? data.answerConfig.blanks : [];
      for (const id of blankIds) {
        const blank = blanks.find((entry: any) => String(entry.id) === String(id));
        const accepted = (Array.isArray(blank?.accepted) ? blank.accepted : []).map((value: any) => String(value ?? '').trim()).filter(Boolean);
        if (accepted.length === 0) return `Add an accepted answer for blank ${id}.`;
      }
    }
    return null;
  };

  const importSelected = async () => {
    if (!jobId) return;
    setImportError(null);
    setNotice(null);
    if (selectedDrafts.length === 0) {
      setImportError('Select at least one ready question to add to the Question Bank.');
      return;
    }
    const problems: Array<{ draft: ScanDraftItem; message: string }> = [];
    for (const draft of selectedDrafts) {
      const problem = validateDraft(draft);
      if (problem) problems.push({ draft, message: problem });
    }
    if (problems.length > 0) {
      setExpandedIds((prev) => new Set([...prev, ...problems.map((problem) => problem.draft.id)]));
      setImportError(`${problems.length} selected question${problems.length === 1 ? '' : 's'} need attention: ${problems[0].message}`);
      return;
    }
    setImporting(true);
    try {
      const payload = selectedDrafts.map((draft) => {
        const data = ensureDraftData(draft.data);
        if (data.questionFormat === 'FILL_BLANK') {
          const blankIds = extractBlankIds(data.question);
          const existingBlanks = Array.isArray(data.answerConfig?.blanks) ? data.answerConfig.blanks : [];
          data.answerConfig = {
            blanks: blankIds.map((id) => {
              const blank = existingBlanks.find((entry: any) => String(entry.id) === String(id)) ?? {};
              return {
                id,
                accepted: (Array.isArray(blank.accepted) ? blank.accepted : []).map((value: any) => String(value ?? '').trim()).filter(Boolean),
                ignoreCase: blank.ignoreCase !== false,
                numeric: Boolean(blank.numeric),
                tolerance: Number(blank.tolerance) || 0,
              };
            }),
          };
        }
        return {
          id: draft.id,
          data: {
            questionFormat: data.questionFormat,
            question: data.question.trim(),
            options: data.questionFormat === 'MCQ_SINGLE' || data.questionFormat === 'MCQ_MULTIPLE'
              ? data.options.map((option: string) => String(option ?? '').trim())
              : [],
            answerIndex: data.questionFormat === 'MCQ_SINGLE' ? data.answerIndex : null,
            answerConfig: data.questionFormat === 'MCQ_MULTIPLE' || data.questionFormat === 'FILL_BLANK' ? data.answerConfig : null,
            modelAnswer: data.questionFormat === 'THEORY' || data.questionFormat === 'PRACTICAL' ? data.modelAnswer : '',
            explanation: data.explanation,
            topicIds: data.topicIds,
            newTopics: data.newTopics,
            sharedContentId: data.sharedContentId || null,
            sharedDraftId: data.sharedDraftId || null,
            difficulty: data.difficulty,
            status: data.status,
            diagramUrl: data.diagramUrl || null,
          },
        };
      });
      const res = await elearnApi.post<any>('staff', `/question-scans/${jobId}/import`, { drafts: payload });
      const created: string[] = res.data?.created ?? [];
      const sharedCreated: string[] = res.data?.sharedContentIds ?? [];
      const failed: Array<{ index: number; id?: string; message: string }> = res.data?.failed ?? [];
      const failedIds = new Set(failed.map((item) => item.id).filter(Boolean) as string[]);
      if (failed.length > 0) {
        setSelectedIds((prev) => {
          const next = new Set(prev);
          for (const draft of selectedDrafts) {
            if (!failedIds.has(draft.id)) next.delete(draft.id);
          }
          return next;
        });
        setImportError(`${failed.length} question${failed.length === 1 ? '' : 's'} could not be added: ${failed[0].message}`);
      } else {
        setSelectedIds(new Set());
      }
      if (failed.length === 0) {
        setTaggedIds((prev) => {
          const next = new Set(prev);
          for (const draft of selectedDrafts) next.delete(draft.id);
          return next;
        });
      }
      setNotice(
        `${created.length} question${created.length === 1 ? '' : 's'} added to the Question Bank${
          sharedCreated.length ? ` · ${sharedCreated.length} new shared material${sharedCreated.length === 1 ? '' : 's'} created` : ''
        }${failed.length ? ` · ${failed.length} needs attention` : ''}.`,
      );
      await reloadTopics();
    } catch (err: any) {
      setImportError(err?.message ?? 'Could not add the selected questions.');
    } finally {
      setImporting(false);
    }
  };

  // ── Render: header + scope ─────────────────────────────────────────────────
  const scopeLine = `${subject?.name ?? subjectSlug ?? 'Subject'} · ${examType?.name ?? 'Exam'} ${year?.label ?? year?.year ?? ''}`;

  const applySuggestion = (draft: ScanDraftItem, suggestion: string) => {
    const data = ensureDraftData(draft.data);
    const name = suggestion.trim();
    if (!name) return;
    const existing = topics.find((topic: any) => String(topic.name).toLowerCase() === name.toLowerCase());
    if (existing) {
      if (!data.topicIds.includes(existing.id)) {
        commitDraft(draft, {
          ...data,
          topicsTouched: true,
          topicIds: [...data.topicIds, existing.id],
          newTopics: data.newTopics.filter((entry: string) => entry.toLowerCase() !== name.toLowerCase()),
        });
      }
    } else if (!data.newTopics.some((entry: string) => entry.toLowerCase() === name.toLowerCase())) {
      commitDraft(draft, { ...data, topicsTouched: true, newTopics: [...data.newTopics, name] });
    }
  };

  // ── Success screen when everything is imported ─────────────────────────────
  if (jobId && job?.status === 'IMPORTED') {
    return (
      <div>
        <PageHeader eyebrow="Question Bank · AI Scanner" title="Questions added" description={scopeLine} />
        <section className="mx-auto max-w-2xl rounded border border-line bg-white p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <CheckCircle2 size={28} aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-extrabold text-ink;">
            {importedCount > 0 ? `${importedCount} question${importedCount === 1 ? '' : 's'} added` : 'All questions added'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {job.message || 'The reviewed questions are now in the Question Bank. Questions are added with the status you chose — the scanner defaults to Draft and never auto-publishes.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to={bankHref} className={btnPrimary}>Back to Question Bank</Link>
            <button type="button" onClick={() => resetScan(true)} className={btnGhost}>
              <Sparkles size={14} aria-hidden="true" /> Scan more pages
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Question Bank · AI Scanner"
        title={jobId ? 'Scanning & reviewing questions' : 'Scan questions into the Question Bank'}
        description={
          jobId
            ? 'Questions stream in as the AI creates them. You can review and add ready questions immediately, even while later questions are still being processed. Everything is saved on the backend — reload or come back any time to resume.'
            : 'Upload photos or PDF scans of exam pages. The school AI extracts every question, solves and verifies answers, writes explanations and suggests topics in real time. You can add ready questions while the scan is still running. Questions default to Draft and never auto-publish.'
        }
        action={<Link to={bankHref} className={btnGhost}>Back to Question Bank</Link>}
      />

      {!jobId && (
        <div className="grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
          <section className="rounded border border-line bg-white p-5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Step 1</p>
            <h2 className="mt-1 font-display text-lg font-extrabold text-ink">Upload question pages</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Images (PNG, JPG, WebP, GIF) and PDFs up to {MAX_PAGES} pages per scan. PDFs are rendered page by page in your browser and images are optimised before upload.
            </p>
            <label
              className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded border border-dashed px-4 py-8 text-center transition ${
                preparing || starting ? 'cursor-not-allowed border-line bg-cream/40 opacity-70' : 'border-brand-300 bg-brand-50/50 hover:bg-brand-50'
              }`}
            >
              {preparing ? <Loader2 size={26} className="animate-spin text-brand-700" aria-hidden="true" /> : <Upload size={26} className="text-brand-700" aria-hidden="true" />}
              <span className="mt-2 text-sm font-extrabold text-brand-900">{preparing ? prepMessage || 'Preparing pages…' : 'Choose images or PDF files'}</span>
              <span className="mt-2 inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-brand-800 ring-1 ring-brand-200">
                <FileText size={11} aria-hidden="true" /> Images + PDF
              </span>
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.pdf"
                className="hidden"
                disabled={preparing || starting}
                onChange={(event) => {
                  void onFiles(event.target.files);
                  event.target.value = '';
                }}
              />
            </label>
            {prepError && <div className="mt-3"><ErrorBanner message={prepError} /></div>}
            {prepWarnings.length > 0 && (
              <ul className="mt-3 space-y-1 rounded border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] font-semibold text-amber-800">
                {prepWarnings.map((warning, index) => <li key={index}>• {warning}</li>)}
              </ul>
            )}
            {pages.length > 0 && (
              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-ink">
                    {pages.length} page{pages.length === 1 ? '' : 's'} ready
                    <span className="ml-2 font-normal text-muted">({(totalPageChars / 1_000_000).toFixed(1)} MB encoded)</span>
                  </p>
                  <button type="button" onClick={() => setPages([])} disabled={preparing || starting} className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-muted hover:border-rose-300 hover:text-rose-700 disabled:opacity-50">
                    <Trash2 size={11} aria-hidden="true" /> Clear all pages
                  </button>
                </div>
                <ol className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {pages.map((page, index) => (
                    <li key={page.id} className="relative overflow-hidden rounded border border-line bg-cream">
                      <img src={page.dataUrl} alt={`Page ${index + 1}: ${page.name}`} className="h-36 w-full object-cover object-top" />
                      <span className="absolute left-2 top-2 rounded bg-brand-900/90 px-1.5 py-0.5 text-[10px] font-extrabold text-white">{index + 1}</span>
                      <button type="button" onClick={() => setPages((prev) => prev.filter((item) => item.id !== page.id))} disabled={preparing || starting} aria-label={`Remove page ${index + 1}`} className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded bg-white/95 text-rose-700 shadow hover:bg-rose-50 disabled:opacity-50">
                        <X size={12} aria-hidden="true" />
                      </button>
                      <p className="truncate px-2 py-1.5 text-[10px] font-semibold text-muted" title={page.name}>{page.name}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>

          <section className="flex flex-col rounded border border-line bg-white p-5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Step 2</p>
            <h2 className="mt-1 font-display text-lg font-extrabold text-ink">Check scope & start scan</h2>
            <dl className="mt-3 space-y-2 rounded border border-line bg-cream/40 p-3.5 text-xs">
              <div className="flex justify-between gap-3"><dt className="font-bold text-muted">Exam type</dt><dd className="font-extrabold text-ink">{examType?.name ?? examTypeId ?? '—'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="font-bold text-muted">Exam year</dt><dd className="font-extrabold text-ink">{year?.label ?? year?.year ?? yearId ?? '—'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="font-bold text-muted">Subject</dt><dd className="font-extrabold text-ink">{subject?.name ?? subjectSlug ?? '—'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="font-bold text-muted">Formats detected</dt><dd className="text-right font-semibold text-ink">{isWaec ? 'Multiple choice, multi-answer, fill gaps, Theory, Practical' : 'Multiple choice, multi-answer, fill gaps'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="font-bold text-muted">Subject topics</dt><dd className="font-semibold text-ink">{topics.length} existing</dd></div>
            </dl>
            <label className="mt-4 block text-xs font-bold text-ink">
              Answer key / marking scheme <span className="font-semibold text-muted">(optional)</span>
              <textarea
                value={answerKey}
                onChange={(event) => setAnswerKey(event.target.value)}
                rows={4}
                maxLength={20000}
                placeholder={'Paste an answer key for extra verification, e.g.\n1. B\n2. A\n3. 25 cm\n51. C'}
                className="mt-1.5 w-full resize-y rounded border border-line bg-white px-3 py-2 text-xs font-medium leading-relaxed text-ink outline-none focus:border-brand-500"
              />
              <span className="mt-1 block text-[10px] font-semibold leading-relaxed text-muted">
                Matched by question number during solving/verification. Conflicts are flagged for review instead of silently overriding the scanned page.
              </span>
            </label>
            <div className="mt-4 space-y-2 rounded border border-brand-200 bg-brand-50/70 p-3.5 text-[11px] leading-relaxed text-brand-900">
              <p className="font-extrabold uppercase tracking-wide">Live, resumable multi-agent scan</p>
              <p>Questions stream onto the page as soon as each page is read, then update live as two independent solvers, an arbiter, a verifier, an explanation writer and a topic classifier finish each one. Shared passages/tables/diagrams are detected and grouped, and every question can be tagged in the “Fix with AI” chat for corrections. You can add ready questions immediately.</p>
              <p className="font-semibold">Uploaded pages, drafts and edits are saved to the backend. If the internet drops, you reload or leave and return, the scan resumes from where it stopped.</p>
              <p>Up to 2 scans run at the same time. Any additional scans are queued and start automatically when a slot is free.</p>
            </div>
            {startError && <div className="mt-3"><ErrorBanner message={startError} /></div>}
            <div className="mt-4 flex-1" />
            <button type="button" onClick={() => void startScan()} disabled={pages.length === 0 || preparing || starting} className={`${btnPrimary} mt-4 w-full`}>
              {starting ? (<><Loader2 size={15} className="animate-spin" aria-hidden="true" /> Starting scan…</>) : (<><Sparkles size={15} aria-hidden="true" /> Start AI scan ({pages.length} page{pages.length === 1 ? '' : 's'})</>)}
            </button>
            {pages.length === 0 && <p className="mt-2 text-center text-[11px] text-muted">Upload at least one page to enable scanning.</p>}
          </section>

          <section className="rounded border border-line bg-white p-5 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Resume</p>
                <h2 className="mt-1 font-display text-lg font-extrabold text-ink">Recent scans</h2>
                <p className="mt-0.5 text-xs text-muted">Scans are saved on the backend — reopen one to continue reviewing or adding questions.</p>
              </div>
              <button type="button" onClick={() => void loadRecent()} className={btnGhost} disabled={recentLoading}>
                <RefreshCw size={13} className={recentLoading ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
              </button>
            </div>
            {recent.length === 0 ? (
              <p className="mt-4 rounded border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
                {recentLoading ? 'Loading recent scans…' : 'No recent scans for this subject yet.'}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line rounded border border-line">
                {recent.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          item.status === 'FAILED' ? 'bg-rose-100 text-rose-800' : item.status === 'IMPORTED' ? 'bg-brand-100 text-brand-800' : item.status === 'REVIEW_READY' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'
                        }`}>
                          {item.status.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] font-semibold text-muted">
                          {item.status === 'QUEUED'
                            ? `Queued${item.queuePosition ? ` · position ${item.queuePosition}` : ''} · waiting for an AI slot`
                            : `${item.stage} · ${item.progress ?? 0}%`}
                        </span>
                        {item.createdAt && <span className="text-[10px] text-muted">{new Date(item.createdAt).toLocaleString()}</span>}
                      </div>
                      <p className="mt-1 truncate text-xs font-semibold text-ink">{item.message || item.error || 'Scan job'}</p>
                      {item.error && item.status === 'FAILED' && <p className="mt-0.5 line-clamp-2 text-[11px] text-rose-700">{item.error}</p>}
                    </div>
                    <button type="button" onClick={() => setJobIdParam(item.id)} className={item.status === 'IMPORTED' ? btnGhost : btnPrimary}>
                      {item.status === 'IMPORTED' ? 'View' : item.status === 'REVIEW_READY' ? 'Continue review' : item.status === 'FAILED' ? 'Open' : 'Resume scan'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {jobId && (
        <div className="space-y-4">
          <section className="rounded border border-line bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-brand-900 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                    {job?.status?.replace('_', ' ') ?? 'Connecting…'}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-brand-700">{scopeLine}</span>
                  <span className="text-[10px] font-semibold text-muted">
                    {streamMode === 'streaming' ? 'Live stream connected' : streamMode === 'polling' ? 'Live updates (polling fallback)' : streamMode === 'connecting' ? 'Connecting to live stream…' : 'Updates paused'}
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-lg font-extrabold text-ink">{job?.stage || 'Preparing scan'}</h2>
                <p className="mt-0.5 text-xs text-muted">
                  {job?.status === 'QUEUED'
                    ? `Waiting for a free AI scan slot${job.queuePosition ? ` · queue position ${job.queuePosition}` : ''}. Up to 2 scans run at a time; this one starts automatically.`
                    : job?.message || 'Waiting for the scan to start…'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void loadRecent()} className={btnGhost}><RefreshCw size={13} aria-hidden="true" /> Refresh</button>
                <button type="button" onClick={() => resetScan(true)} className={btnGhost}>Start over</button>
              </div>
            </div>
            <div className="mt-3">
              <div className="h-2 overflow-hidden rounded bg-cream">
                <div className="h-full rounded bg-brand-500 transition-[width] duration-500" style={{ width: `${Math.max(0, Math.min(100, Number(job?.progress) || 0))}%` }} />
              </div>
              {pollError && <div className="mt-3"><ErrorBanner message={pollError} /></div>}
              {job?.status === 'FAILED' && (
                <div className="mt-3 rounded border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800">
                  <p className="font-extrabold">The scanner could not finish this job</p>
                  <p className="mt-1 whitespace-pre-line">{job.error || 'An unexpected error stopped the scan.'}</p>
                  {startError && <p className="mt-2 font-semibold">{startError}</p>}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => void retryJob()} className={btnPrimary}>Retry scan</button>
                    <button type="button" onClick={() => resetScan(false)} className={btnGhost}>Start over with these pages</button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {notice && (
            <p role="status" className="rounded border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs font-semibold text-brand-800">{notice}</p>
          )}
          {importError && <ErrorBanner message={importError} />}
          {sharedError && <ErrorBanner message={sharedError} />}
          {sourceError && <ErrorBanner message={sourceError} />}

          {sharedDrafts.length > 0 && (
            <section className="space-y-2.5 rounded border border-violet-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-ink">
                    Shared materials detected · {sharedDrafts.length}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Passages, tables and shared diagrams reused by several questions. Edit them here before importing — a new Shared material is created in the Question Bank when you add a linked question (never auto-published; new shared materials default to Draft).
                  </p>
                </div>
              </div>
              <div className="space-y-2.5">
                {sharedDrafts.map((shared) => (
                  <SharedScanMaterialCard
                    key={shared.id}
                    shared={shared}
                    linkedCount={drafts.filter((draft) => ensureDraftData(draft.data).sharedDraftId === shared.id).length}
                    onSave={saveSharedDraft}
                    onDelete={removeSharedDraft}
                  />
                ))}
              </div>
            </section>
          )}

          {drafts.length === 0 && job?.status !== 'FAILED' ? (
            <section className="rounded border border-line bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-muted">
                <Loader2 size={16} className="animate-spin text-brand-700" aria-hidden="true" />
                {job?.status === 'QUEUED'
                  ? `Queued${job.queuePosition ? ` · position ${job.queuePosition}` : ''} — this scan will start automatically when an AI slot is free.`
                  : `${job?.stage || 'Reading your pages…'} — questions will appear here as soon as they are extracted.`}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {job?.status === 'QUEUED'
                  ? 'Up to two AI scans run at a time. Your uploaded pages are saved, so you can keep this page open or come back later from Recent scans.'
                  : 'Keep this tab open or come back later from Recent scans. Uploaded pages and extracted drafts are saved, so the scan continues even if you reload or lose connection.'}
              </p>
            </section>
          ) : drafts.length > 0 ? (
            <>
              <section className="rounded border border-line bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold text-ink">
                      {drafts.length} question{drafts.length === 1 ? '' : 's'} detected · {readyDrafts.length} ready · {importedCount} added
                      {needsReviewCount > 0 ? ` · ${needsReviewCount} flagged` : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {selectedDrafts.length} selected to add. Ready questions can be added now while the rest are still processing. Drafts default to Draft — nothing publishes automatically.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => setSelectedIds(new Set(readyDrafts.filter(autoSelectable).map((draft) => draft.id)))} className="rounded border border-line bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-brand-800 hover:border-brand-400">
                      Select ready
                    </button>
                    <button type="button" onClick={() => setSelectedIds(new Set())} className="rounded border border-line bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-brand-800 hover:border-brand-400">
                      Select none
                    </button>
                    <button type="button" onClick={() => setSelectedIds(new Set(readyDrafts.filter((draft) => draft.data?.needsReview).map((draft) => draft.id)))} className="rounded border border-line bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-brand-800 hover:border-brand-400">
                      Only flagged
                    </button>
                    <button type="button" onClick={() => void importSelected()} disabled={importing || selectedDrafts.length === 0} className={btnPrimary}>
                      {importing ? (<><Loader2 size={14} className="animate-spin" aria-hidden="true" /> Adding…</>) : (<><Plus size={14} aria-hidden="true" /> Add {selectedDrafts.length} selected</>)}
                    </button>
                  </div>
                </div>
              </section>

              <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
                <div className="min-w-0 space-y-4">
              <div className="space-y-3">
                {drafts.map((draft, index) => {
                  const data = ensureDraftData(draft.data);
                  const format = data.questionFormat;
                  const expanded = expandedIds.has(draft.id);
                  const ready = draft.stage === 'READY' || draft.stage === 'IMPORTED';
                  const imported = draft.stage === 'IMPORTED' || Boolean(draft.importedQuestionId);
                  const selectable = draft.stage === 'READY' && !imported;
                  const blankIds = extractBlankIds(data.question);
                  const isChoice = format === 'MCQ_SINGLE' || format === 'MCQ_MULTIPLE';
                  const currentBlanks: any[] = Array.isArray(data.answerConfig?.blanks) ? data.answerConfig.blanks : [];
                  const selected = selectedIds.has(draft.id);
                  const tagged = taggedIds.has(draft.id);
                  const sharedDraft = data.sharedDraftId
                    ? sharedDrafts.find((item) => item.id === data.sharedDraftId)
                    : null;
                  const sharedExisting = data.sharedContentId
                    ? sharedContents.find((item: any) => item.id === data.sharedContentId)
                    : null;
                  const sharedLabel = sharedDraft?.title || sharedExisting?.title || '';
                  const topicLabels = Array.from(
                    new Set([
                      ...data.topicIds
                        .map((id: string) => topics.find((topic: any) => String(topic.id) === String(id))?.name)
                        .filter(Boolean),
                      ...data.newTopics,
                    ]),
                  ) as string[];
                  const questionLabel = String(data.questionNumber || draft.sourceQuestionNumber || index + 1);
                  return (
                    <article
                      key={draft.id}
                      className={`rounded border bg-white ${
                        data.needsReview && ready ? 'border-amber-300' : 'border-line'
                      } ${imported ? 'opacity-80' : ''}`}
                    >
                      <div className="flex flex-wrap items-start gap-2.5 border-b border-line px-4 py-3">
                        {selectable ? (
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleSelected(draft.id)}
                            aria-label={`Include question ${index + 1}`}
                            className="mt-1 h-4 w-4 shrink-0 accent-brand-700"
                          />
                        ) : (
                          <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center">
                            {imported ? <CheckCircle2 size={15} className="text-brand-600" aria-hidden="true" /> : <Loader2 size={14} className="animate-spin text-brand-600" aria-hidden="true" />}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-brand-900 px-2 py-0.5 text-[10px] font-extrabold text-white">Q{questionLabel}</span>
                            <span className="text-[10px] font-bold text-muted">Page {draft.pageIndex + 1} · source #{draft.sourceQuestionNumber || draft.position + 1}</span>
                            <span className="rounded bg-cream px-2 py-0.5 text-[10px] font-extrabold text-brand-800">{formatLabel(format)}</span>
                            <span className={`rounded px-2 py-0.5 text-[10px] font-extrabold ${
                              imported ? 'bg-brand-100 text-brand-800' : draft.stage === 'READY' ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {stageLabel(draft.stage)}
                            </span>
                            {sharedLabel && (
                              <span className="inline-flex max-w-[220px] items-center gap-1 truncate rounded bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold text-violet-800">
                                Shared: {sharedLabel}
                              </span>
                            )}
                            {topicLabels.length > 0 && (
                              <span
                                className="inline-flex max-w-[240px] items-center gap-1 truncate rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800"
                                title={topicLabels.join(', ')}
                              >
                                Topics: {topicLabels.slice(0, 2).join(', ')}
                                {topicLabels.length > 2 ? ` +${topicLabels.length - 2}` : ''}
                              </span>
                            )}
                            {data.sectionInstruction && (
                              <span className="max-w-[260px] truncate rounded bg-cream px-2 py-0.5 text-[10px] font-semibold text-muted" title={data.sectionInstruction}>
                                Instruction: {data.sectionInstruction}
                              </span>
                            )}
                            {data.duplicateOf && (
                              <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800">
                                <AlertTriangle size={10} aria-hidden="true" /> Possible duplicate
                              </span>
                            )}
                            {Array.isArray(data.mergedFromPages) && data.mergedFromPages.length > 1 && (
                              <span className="rounded bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold text-violet-800">
                                Merged pages {data.mergedFromPages.map((p: number) => p + 1).join('–')}
                              </span>
                            )}
                            {data.isIncomplete && (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                                <AlertTriangle size={10} aria-hidden="true" /> Incomplete fragment
                              </span>
                            )}
                            {data.confidence !== undefined && <span className={`text-[10px] font-extrabold ${confidenceTone(data.confidence)}`}>{Math.round(data.confidence * 100)}% confidence</span>}
                            {data.needsReview && ready && (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                                <AlertTriangle size={10} aria-hidden="true" /> Needs review
                              </span>
                            )}
                          </div>
                          {!expanded && (
                            <div className="mt-1.5 line-clamp-2 text-xs font-semibold leading-relaxed text-ink">
                              <RichText content={data.question || 'Waiting for question text…'} className="text-xs" />
                            </div>
                          )}
                          {!ready && (
                            <p className="mt-1 text-[11px] text-muted">
                              {draft.stage === 'WAITING'
                                ? 'Waiting for the next page so the scanner can check whether this question continues across the page break…'
                                : draft.stage === 'EXTRACTED'
                                  ? 'Question extracted — AI solvers are starting…'
                                  : 'Two solvers, arbiter, verifier, explanation writer and classifier are working on this question…'}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                          {ready && !imported && (
                            <button
                              type="button"
                              onClick={() => toggleTag(draft.id)}
                              aria-pressed={tagged}
                              className={`inline-flex min-h-8 items-center gap-1 rounded border px-2.5 text-[10px] font-extrabold transition ${
                                tagged
                                  ? 'border-violet-500 bg-violet-600 text-white hover:bg-violet-700'
                                  : 'border-violet-200 bg-violet-50 text-violet-800 hover:border-violet-400'
                              }`}
                            >
                              <Wrench size={11} aria-hidden="true" /> {tagged ? 'Tagged for AI fix' : 'Tag for AI fix'}
                            </button>
                          )}
                          {ready && !imported && (
                            <button type="button" onClick={() => toggleExpanded(draft.id)} className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-400">
                              {expanded ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
                              {expanded ? 'Hide editor' : 'Edit details'}
                            </button>
                          )}
                          {!imported && ready && (
                            <button
                              type="button"
                              onClick={() => {
                                setDrafts((prev) => prev.filter((item) => item.id !== draft.id));
                                setTaggedIds((prev) => {
                                  if (!prev.has(draft.id)) return prev;
                                  const next = new Set(prev);
                                  next.delete(draft.id);
                                  return next;
                                });
                              }}
                              className="inline-flex min-h-8 items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-400"
                            >
                              <Trash2 size={11} aria-hidden="true" /> Omit
                            </button>
                          )}
                        </div>
                      </div>

                      {expanded && ready && !imported && (
                        <div className="space-y-4 p-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void openSourcePage(draft.pageIndex)}
                              disabled={sourceLoading}
                              className="inline-flex min-h-8 items-center gap-1.5 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50"
                            >
                              <FileText size={11} aria-hidden="true" /> {sourceLoading ? 'Loading page…' : `View source page ${draft.pageIndex + 1}`}
                            </button>
                            {data.needsReview && (
                              <button
                                type="button"
                                onClick={() =>
                                  commitDraft(draft, {
                                    ...data,
                                    needsReview: false,
                                    reviewNotes: Array.from(new Set([...(data.reviewNotes ?? []), 'Marked as reviewed by admin.'])),
                                  })
                                }
                                className="inline-flex min-h-8 items-center gap-1.5 rounded border border-emerald-200 bg-emerald-50 px-2.5 text-[10px] font-extrabold text-emerald-800 hover:border-emerald-400"
                              >
                                <CheckCircle2 size={11} aria-hidden="true" /> Mark reviewed
                              </button>
                            )}
                          </div>
                          {data.sectionInstruction && (
                            <p className="rounded border border-line bg-cream/50 px-3 py-2 text-[11px] font-semibold text-muted">
                              <span className="font-extrabold text-ink">Section instruction: </span>
                              {data.sectionInstruction}
                            </p>
                          )}
                          {data.duplicateOf && (
                            <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] leading-relaxed text-rose-800">
                              <p className="font-extrabold">
                                Possible duplicate ({Math.round(Number(data.duplicateOf.score || 0) * 100)}% match)
                              </p>
                              <p className="mt-0.5 font-semibold">{data.duplicateOf.label}</p>
                              {data.duplicateOf.excerpt && (
                                <p className="mt-1 text-[10px] text-rose-700/90">“{data.duplicateOf.excerpt}”</p>
                              )}
                            </div>
                          )}
                          {data.reviewNotes.length > 0 && (
                            <ul className="space-y-1 rounded border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] font-semibold leading-relaxed text-amber-800">
                              {data.reviewNotes.map((note: string, noteIndex: number) => <li key={noteIndex}>• {note}</li>)}
                            </ul>
                          )}

                          <div className="grid gap-3 sm:grid-cols-3">
                            <label className="block text-xs font-bold text-ink">
                              Question format
                              <select
                                value={format}
                                onChange={(event) => {
                                  const nextFormat = event.target.value as QuestionFormat;
                                  const next: any = { ...data, questionFormat: nextFormat };
                                  if ((nextFormat === 'MCQ_SINGLE' || nextFormat === 'MCQ_MULTIPLE') && next.options.length < 2) next.options = ['', '', '', ''];
                                  if (nextFormat === 'MCQ_MULTIPLE' && !next.answerConfig) next.answerConfig = { correctIndexes: [] };
                                  if (nextFormat === 'MCQ_SINGLE') next.answerConfig = null;
                                  commitDraft(draft, next);
                                }}
                                className={`${inputSm} mt-1.5`}
                              >
                                {FORMAT_OPTIONS.filter((option) => isWaec || (option.value !== 'THEORY' && option.value !== 'PRACTICAL')).map((option) => (
                                  <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                              </select>
                            </label>
                            <label className="block text-xs font-bold text-ink">
                              Difficulty
                              <select value={data.difficulty} onChange={(event) => commitDraft(draft, { ...data, difficulty: event.target.value })} className={`${inputSm} mt-1.5`}>
                                <option value="Easy">Easy</option>
                                <option value="Medium">Medium</option>
                                <option value="Hard">Hard</option>
                              </select>
                            </label>
                            <label className="block text-xs font-bold text-ink">
                              Status when added
                              <select value={data.status} onChange={(event) => commitDraft(draft, { ...data, status: event.target.value })} className={`${inputSm} mt-1.5`}>
                                <option value="DRAFT">Draft (recommended)</option>
                                <option value="PUBLISHED">Published</option>
                                <option value="ARCHIVED">Archived</option>
                              </select>
                            </label>
                          </div>

                          <div className="rounded border border-line bg-cream/30 p-3">
                            <p className="text-xs font-extrabold text-ink">Topics (multiple allowed)</p>
                            {data.topicSuggestions.length > 0 && (
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-extrabold uppercase tracking-wide text-muted">AI suggestions:</span>
                                {data.topicSuggestions.map((suggestion: string) => {
                                  const existing = topics.find((topic: any) => String(topic.name).toLowerCase() === suggestion.toLowerCase());
                                  const active = existing ? data.topicIds.includes(existing.id) : data.newTopics.some((entry: string) => entry.toLowerCase() === suggestion.toLowerCase());
                                  return (
                                    <button
                                      key={suggestion}
                                      type="button"
                                      disabled={active}
                                      onClick={() => applySuggestion(draft, suggestion)}
                                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-extrabold ${
                                        active ? 'border-brand-300 bg-brand-100 text-brand-800' : 'border-line bg-white text-brand-800 hover:border-brand-400'
                                      }`}
                                    >
                                      {active ? <CheckCircle2 size={10} aria-hidden="true" /> : <Plus size={10} aria-hidden="true" />}
                                      {suggestion}{!existing ? ' (new)' : ''}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                            {data.newTopics.length > 0 && (
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-extrabold uppercase tracking-wide text-amber-700">New topics to create:</span>
                                {data.newTopics.map((name: string) => (
                                  <span key={name} className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                                    {name}
                                    <button type="button" onClick={() => commitDraft(draft, { ...data, topicsTouched: true, newTopics: data.newTopics.filter((entry: string) => entry !== name) })} aria-label={`Remove new topic ${name}`} className="text-amber-700 hover:text-rose-700">
                                      <X size={10} aria-hidden="true" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                            <div className="mt-2 grid max-h-32 gap-1.5 overflow-y-auto rounded border border-line bg-white p-2 sm:grid-cols-2 lg:grid-cols-3">
                              {topics.length === 0 ? (
                                <p className="col-span-full px-1 py-1 text-[11px] text-muted">No existing topics for this subject yet — use an AI suggestion or add a new topic below.</p>
                              ) : (
                                topics.map((topic: any) => {
                                  const checked = data.topicIds.includes(topic.id);
                                  return (
                                    <label key={topic.id} className={`flex cursor-pointer items-center gap-2 rounded border px-2.5 py-1.5 text-[11px] font-semibold ${checked ? 'border-brand-300 bg-brand-50 text-brand-900' : 'border-line bg-white text-ink hover:border-brand-200'}`}>
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => commitDraft(draft, { ...data, topicsTouched: true, topicIds: checked ? data.topicIds.filter((id: string) => id !== topic.id) : [...data.topicIds, topic.id] })}
                                        className="h-3.5 w-3.5 accent-brand-700"
                                      />
                                      <span className="truncate">{topic.name}</span>
                                    </label>
                                  );
                                })
                              )}
                            </div>
                            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                              <input
                                placeholder="Add a new topic name…"
                                maxLength={120}
                                className="min-h-9 flex-1 rounded border border-line bg-white px-3 text-xs font-semibold text-ink outline-none focus:border-brand-500"
                                onKeyDown={(event) => {
                                  if (event.key !== 'Enter') return;
                                  event.preventDefault();
                                  const value = (event.currentTarget.value || '').trim();
                                  if (!value) return;
                                  applySuggestion(draft, value);
                                  event.currentTarget.value = '';
                                }}
                              />
                              <button
                                type="button"
                                onClick={(event) => {
                                  const input = event.currentTarget.previousElementSibling as HTMLInputElement | null;
                                  const value = (input?.value || '').trim();
                                  if (!value) return;
                                  applySuggestion(draft, value);
                                  if (input) input.value = '';
                                }}
                                className={btnGhost}
                              >
                                <Plus size={12} aria-hidden="true" /> Add new topic
                              </button>
                            </div>
                            <p className="mt-1 text-[10px] text-muted">New topic names are created only when you add them here, and only under {subject?.name ?? 'this subject'}.</p>
                          </div>

                          <label className="block text-xs font-bold text-ink">
                            Shared question / material (optional)
                            <select
                              value={data.sharedDraftId ? `draft:${data.sharedDraftId}` : data.sharedContentId || ''}
                              onChange={(event) => {
                                const value = event.target.value;
                                if (value.startsWith('draft:')) {
                                  commitDraft(draft, { ...data, sharedDraftId: value.slice(6), sharedContentId: '' });
                                } else {
                                  commitDraft(draft, { ...data, sharedDraftId: '', sharedContentId: value });
                                }
                              }}
                              className={`${inputSm} mt-1.5`}
                            >
                              <option value="">No shared material</option>
                              {sharedDrafts.length > 0 && (
                                <optgroup label="Detected in this scan (new shared material)">
                                  {sharedDrafts.map((shared) => (
                                    <option key={shared.id} value={`draft:${shared.id}`}>
                                      {shared.title || shared.key}
                                      {shared.importedSharedContentId ? ' (imported)' : ''}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                              {sharedContents.length > 0 && (
                                <optgroup label="Existing subject shared materials">
                                  {sharedContents.map((shared: any) => (
                                    <option key={shared.id} value={shared.id}>{shared.title}</option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                            <span className="mt-1 block text-[10px] font-semibold text-muted">
                              Link a passage/table/diagram from this scan (created once when you import any linked question) or an existing subject shared material. New shared materials default to Draft.
                            </span>
                          </label>

                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-bold text-ink">Question</p>
                              <span className="text-[10px] text-muted">
                                {format === 'FILL_BLANK' ? 'Use “Insert blank” for every gap.' : 'Formula button inserts KaTeX math.'}
                              </span>
                            </div>
                            <div className="mt-1.5">
                              <Suspense fallback={<div className="rounded border border-line bg-cream/40 p-4 text-xs text-muted">Loading editor…</div>}>
                                <RichEditor
                                  key={`${draft.id}-question`}
                                  initialValue={data.question}
                                  onChange={(markdown) => commitDraft(draft, { ...data, question: markdown })}
                                  placeholder="Question text…"
                                  showBlank={format === 'FILL_BLANK'}
                                />
                              </Suspense>
                            </div>
                          </div>

                          <div className="rounded border border-line bg-cream/40 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-bold text-ink">
                                Diagram {data.diagramUrl && <span className="font-semibold text-emerald-700">· cropped from page {draft.pageIndex + 1}</span>}
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <label className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-brand-800 hover:border-brand-500">
                                  <ImagePlus size={12} aria-hidden="true" /> {data.diagramUrl ? 'Replace image' : 'Add diagram'}
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    className="hidden"
                                    onChange={(event) => {
                                      const file = event.target.files?.[0];
                                      event.target.value = '';
                                      if (!file) return;
                                      void compressImageFile(file, { maxDim: 1280, quality: 0.82 })
                                        .then(({ dataUrl }) => {
                                          if (dataUrl.length > 1_900_000) throw new Error('Diagram image is too large.');
                                          commitDraft(draft, { ...data, diagramUrl: dataUrl });
                                        })
                                        .catch((err: any) => setImportError(err?.message ?? 'Could not process that image.'));
                                    }}
                                  />
                                </label>
                                {data.diagramUrl && (
                                  <button type="button" onClick={() => commitDraft(draft, { ...data, diagramUrl: null })} className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2.5 text-[10px] font-extrabold text-rose-700 hover:border-rose-300">
                                    <X size={11} aria-hidden="true" /> Remove
                                  </button>
                                )}
                              </div>
                            </div>
                            {data.diagramDescription && <p className="mt-1.5 text-[11px] text-muted"><span className="font-bold text-ink">Diagram notes: </span>{data.diagramDescription}</p>}
                            {data.diagramUrl ? (
                              <img src={data.diagramUrl} alt={`Diagram cropped from page ${draft.pageIndex + 1}`} className="mt-2.5 max-h-64 w-auto max-w-full rounded border border-line bg-white object-contain p-1" />
                            ) : (
                              <p className="mt-2 text-[11px] text-muted">No diagram attached. The scanner crops diagrams deterministically from the page; add one here if needed.</p>
                            )}
                          </div>

                          {isChoice && (
                            <div>
                              <p className="text-xs font-bold text-ink">
                                Options <span className="font-semibold text-muted">— click the letter to {format === 'MCQ_MULTIPLE' ? 'mark all correct answers' : 'mark the correct answer'}; supports $LaTeX$</span>
                              </p>
                              <div className="mt-2 space-y-2">
                                {data.options.map((option: string, optionIndex: number) => {
                                  const marked = format === 'MCQ_MULTIPLE'
                                    ? (data.answerConfig?.correctIndexes ?? []).map(Number).includes(optionIndex)
                                    : data.answerIndex === optionIndex;
                                  return (
                                    <div key={optionIndex} className="flex items-start gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (format === 'MCQ_MULTIPLE') {
                                            const current = (data.answerConfig?.correctIndexes ?? []).map(Number);
                                            const next = marked ? current.filter((value: number) => value !== optionIndex) : [...current, optionIndex].sort((a: number, b: number) => a - b);
                                            commitDraft(draft, { ...data, answerConfig: { ...(data.answerConfig ?? {}), correctIndexes: next } });
                                          } else {
                                            commitDraft(draft, { ...data, answerIndex: optionIndex });
                                          }
                                        }}
                                        aria-label={`Mark option ${String.fromCharCode(65 + optionIndex)} as correct`}
                                        aria-pressed={marked}
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded border text-xs font-extrabold transition ${marked ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-muted hover:border-brand-400'}`}
                                      >
                                        {marked ? <CheckCircle2 size={14} aria-hidden="true" /> : String.fromCharCode(65 + optionIndex)}
                                      </button>
                                      <textarea
                                        value={option}
                                        onChange={(event) => {
                                          const options = [...data.options];
                                          options[optionIndex] = event.target.value;
                                          commitDraft(draft, { ...data, options });
                                        }}
                                        rows={2}
                                        placeholder={`Option ${String.fromCharCode(65 + optionIndex)}`}
                                        className="min-h-10 flex-1 rounded border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                                      />
                                      {data.options.length > 2 && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const options = data.options.filter((_: any, idx: number) => idx !== optionIndex);
                                            const answerIndex = format === 'MCQ_SINGLE'
                                              ? (data.answerIndex >= options.length ? 0 : data.answerIndex > optionIndex ? data.answerIndex - 1 : data.answerIndex)
                                              : data.answerIndex;
                                            const current = (data.answerConfig?.correctIndexes ?? []).map(Number).filter((idx: number) => idx !== optionIndex).map((idx: number) => (idx > optionIndex ? idx - 1 : idx));
                                            commitDraft(draft, {
                                              ...data,
                                              options,
                                              answerIndex,
                                              ...(format === 'MCQ_MULTIPLE' ? { answerConfig: { ...(data.answerConfig ?? {}), correctIndexes: current } } : {}),
                                            });
                                          }}
                                          aria-label={`Remove option ${String.fromCharCode(65 + optionIndex)}`}
                                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line text-muted hover:border-rose-300 hover:text-rose-600"
                                        >
                                          <X size={13} aria-hidden="true" />
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                                {data.options.length < 6 && (
                                  <button
                                    type="button"
                                    onClick={() => commitDraft(draft, { ...data, options: [...data.options, ''] })}
                                    className="inline-flex min-h-8 items-center gap-1 rounded border border-dashed border-brand-300 px-3 text-[11px] font-extrabold text-brand-800 hover:bg-brand-50"
                                  >
                                    <Plus size={12} aria-hidden="true" /> Add option
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {format === 'FILL_BLANK' && (
                            <div className="rounded border border-line bg-cream/30 p-3">
                              <p className="text-xs font-extrabold text-ink">Blank answers</p>
                              {blankIds.length === 0 ? (
                                <p className="mt-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                                  No blanks found. Click “Insert blank” in the question editor above to add [[blank:1]] tokens.
                                </p>
                              ) : (
                                <div className="mt-2 space-y-2">
                                  {blankIds.map((id) => {
                                    const blank = currentBlanks.find((entry: any) => String(entry.id) === String(id)) ?? { id, accepted: [], ignoreCase: true, numeric: false, tolerance: 0 };
                                    const updateBlank = (patch: any) => {
                                      const nextBlank = { ...blank, ...patch };
                                      const others = currentBlanks.filter((entry: any) => String(entry.id) !== String(id));
                                      commitDraft(draft, { ...data, answerConfig: { ...(data.answerConfig ?? {}), blanks: [...others, nextBlank].sort((a: any, b: any) => Number(a.id) - Number(b.id)) } });
                                    };
                                    return (
                                      <div key={id} className="rounded border border-line bg-white p-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <span className="rounded bg-brand-900 px-2 py-0.5 text-[10px] font-extrabold text-white">Blank {id}</span>
                                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-ink">
                                            <label className="inline-flex items-center gap-1.5">
                                              <input type="checkbox" checked={blank.ignoreCase !== false} onChange={(event) => updateBlank({ ignoreCase: event.target.checked })} className="h-3.5 w-3.5 accent-brand-700" /> Ignore case
                                            </label>
                                            <label className="inline-flex items-center gap-1.5">
                                              <input type="checkbox" checked={Boolean(blank.numeric)} onChange={(event) => updateBlank({ numeric: event.target.checked })} className="h-3.5 w-3.5 accent-brand-700" /> Numeric
                                            </label>
                                            {blank.numeric && (
                                              <label className="inline-flex items-center gap-1">
                                                ± tolerance
                                                <input type="number" min={0} step="any" value={blank.tolerance ?? 0} onChange={(event) => updateBlank({ tolerance: Number(event.target.value) || 0 })} className="min-h-7 w-20 rounded border border-line px-2 text-[11px]" />
                                              </label>
                                            )}
                                          </div>
                                        </div>
                                        <textarea
                                          value={typeof blank.acceptedText === 'string' ? blank.acceptedText : (Array.isArray(blank.accepted) ? blank.accepted : []).join('\n')}
                                          onChange={(event) => {
                                            updateBlank({ acceptedText: event.target.value, accepted: parseAcceptedInput(event.target.value) });
                                          }}
                                          rows={2}
                                          placeholder="One accepted answer per line"
                                          className="mt-2 w-full rounded border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-500"
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                          {(format === 'THEORY' || format === 'PRACTICAL') && (
                            <label className="block text-xs font-bold text-ink">
                              Model answer / marking guide
                              <textarea
                                value={data.modelAnswer}
                                onChange={(event) => commitDraft(draft, { ...data, modelAnswer: event.target.value })}
                                rows={4}
                                className="mt-1.5 w-full rounded border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-500"
                                placeholder="Expected answer or marking points shown to students when they reveal the answer."
                              />
                            </label>
                          )}

                          <div>
                            <p className="text-xs font-bold text-ink">Explanation</p>
                            <div className="mt-1.5">
                              <Suspense fallback={<div className="rounded border border-line bg-cream/40 p-4 text-xs text-muted">Loading editor…</div>}>
                                <RichEditor
                                  key={`${draft.id}-explanation`}
                                  initialValue={data.explanation}
                                  onChange={(markdown) => commitDraft(draft, { ...data, explanation: markdown })}
                                  placeholder="Detailed explanation shown after submission / reveal…"
                                />
                              </Suspense>
                            </div>
                          </div>
                        </div>
                      )}

                      {!expanded && ready && !imported && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-2.5 text-[11px] text-muted">
                          <button type="button" onClick={() => toggleExpanded(draft.id)} className="font-extrabold text-brand-700 underline">Review & edit before adding</button>
                          <span>·</span>
                          <span>Question defaults to Draft</span>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-line bg-white p-4">
                <p className="text-xs text-muted">Unselected or omitted questions are not added. You can keep this page open while remaining questions finish.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => resetScan(true)} className={btnGhost}>Start over</button>
                  <button type="button" onClick={() => void importSelected()} disabled={importing || selectedDrafts.length === 0} className={btnPrimary}>
                    {importing ? 'Adding…' : `Add ${selectedDrafts.length} selected to Question Bank`}
                  </button>
                </div>
              </div>
                </div>
                <ScanQuestionChat
                  jobId={jobId}
                  drafts={drafts as any}
                  taggedIds={taggedIds}
                  onToggleTag={toggleTag}
                  onClearTags={() => setTaggedIds(new Set())}
                  onApplyProposal={applyScanFix}
                />
              </div>
            </>
          ) : null}
        </div>
      )}

      {sourcePage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Source page preview">
          <button
            type="button"
            aria-label="Close source page preview"
            onClick={() => setSourcePage(null)}
            className="absolute inset-0 bg-brand-950/60"
          />
          <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded border border-line bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
              <div>
                <h2 className="font-display text-sm font-extrabold text-ink">
                  Source page {sourcePage.pageIndex + 1}
                </h2>
                <p className="mt-0.5 text-[11px] font-semibold text-muted">{sourcePage.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setSourcePage(null)}
                aria-label="Close source page preview"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-line text-muted hover:border-brand-400 hover:text-ink"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-auto bg-cream/50 p-3">
              <img
                src={sourcePage.dataUrl}
                alt={`Scan source page ${sourcePage.pageIndex + 1}: ${sourcePage.name}`}
                className="mx-auto h-auto max-w-full rounded border border-line bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
